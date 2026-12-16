// Wedstra - Electron main process
const { app, BrowserWindow, ipcMain, dialog, shell, Menu, safeStorage } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { verifyCode } = require('./license');
let emailEngine = null;
const mail = () => (emailEngine = emailEngine || require('./email'));

const SERVER = require('./server-config');
const backend = require('./backend').make(SERVER);
let autoUpdater = null;
try { autoUpdater = require('electron-updater').autoUpdater; } catch (e) { /* dev without deps */ }

const TRIAL_DAYS = 5;
const FILE_MAGIC = Buffer.from('WEDSTRA1');
// Secret used to seal .wedstra export files so they only open inside Wedstra.
// Change this to your own random string before your first public release (and never change it after,
// or older exports won't open).
const EXPORT_SECRET = 'fellowsync-wedstra-export-v1-change-me-before-release';

let win = null;
let pendingOpenFile = null;
let rendererReady = false;

const userDir = () => app.getPath('userData');
const dataPath = () => path.join(userDir(), 'wedstra-data.json');
const licensePath = () => path.join(userDir(), 'license.json');
const backupDir = () => path.join(userDir(), 'backups');
const emailPath = () => path.join(userDir(), 'email-account.json');

// ---------- storage ----------
function readJson(p, fallback) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return fallback; }
}
function writeJsonAtomic(p, obj) {
  const tmp = p + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(obj));
  fs.renameSync(tmp, p);
}
function dailyBackup() {
  try {
    if (!fs.existsSync(dataPath())) return;
    fs.mkdirSync(backupDir(), { recursive: true });
    const name = 'backup-' + new Date().toISOString().slice(0, 10) + '.json';
    const target = path.join(backupDir(), name);
    if (!fs.existsSync(target)) fs.copyFileSync(dataPath(), target);
    const files = fs.readdirSync(backupDir()).filter(f => f.startsWith('backup-')).sort();
    while (files.length > 14) fs.unlinkSync(path.join(backupDir(), files.shift()));
  } catch (e) { /* backups are best-effort */ }
}

// ---------- sealed export files ----------
function seal(obj) {
  const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12);
  const key = crypto.scryptSync(EXPORT_SECRET, salt, 32);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const body = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return Buffer.concat([FILE_MAGIC, salt, iv, c.getAuthTag(), body]);
}
function unseal(buf) {
  if (buf.length < 52 || !buf.subarray(0, 8).equals(FILE_MAGIC)) throw new Error('Not a Wedstra file');
  const salt = buf.subarray(8, 24), iv = buf.subarray(24, 36), tag = buf.subarray(36, 52);
  const key = crypto.scryptSync(EXPORT_SECRET, salt, 32);
  const d = crypto.createDecipheriv('aes-256-gcm', key, iv);
  d.setAuthTag(tag);
  return JSON.parse(Buffer.concat([d.update(buf.subarray(52)), d.final()]).toString('utf8'));
}

// ---------- license ----------
const machineIdPath = () => path.join(userDir(), 'machine-id.json');
function machineId() {
  const m = readJson(machineIdPath(), null);
  if (m && m.id) return m.id;
  let seed = '';
  try {
    const os = require('os');
    const nets = os.networkInterfaces();
    const mac = Object.values(nets).flat().filter(n => n && !n.internal && n.mac && n.mac !== '00:00:00:00:00:00').map(n => n.mac).sort()[0] || '';
    seed = os.hostname() + '|' + mac + '|' + (os.userInfo().username || '');
  } catch (e) { seed = String(Math.random()); }
  const id = crypto.createHash('sha256').update(seed + '|wedstra').digest('hex').slice(0, 24);
  writeJsonAtomic(machineIdPath(), { id });
  return id;
}

// Copy / tamper check: a genuine install is packaged by electron-builder. The owner's own source
// tree is recognised as dev (it still has scripts/ and .git). Anything else running the app's files
// outside a package is treated as an unauthorised copy: it is locked and reported to the backend.
function integrity() {
  const packaged = app.isPackaged;
  const root = path.join(__dirname, '..');
  const dev = !!process.env.WEDSTRA_DEV || fs.existsSync(path.join(root, 'scripts', 'keygen.js')) || fs.existsSync(path.join(root, '.git'));
  const tampered = !packaged && !dev;
  return { packaged, dev, tampered };
}

function appMeta() { const os = require('os'); return { machineId: machineId(), appVersion: app.getVersion(), platform: process.platform + ' ' + os.release() }; }

function localStatus() {
  const lic = readJson(licensePath(), {});
  if (!lic.firstRun) { lic.firstRun = new Date().toISOString(); writeJsonAtomic(licensePath(), lic); }
  if (lic.code && lic.email) {
    const v = verifyCode(lic.code, lic.email);
    if (v.ok) return { state: 'active', edition: v.edition, email: lic.email, licenseId: v.licenseId };
  }
  const used = Math.floor((Date.now() - new Date(lic.firstRun).getTime()) / 86400000);
  const left = Math.max(0, TRIAL_DAYS - used);
  return { state: left > 0 ? 'trial' : 'expired', trialDaysLeft: left, trialDays: TRIAL_DAYS };
}
async function licenseStatus() {
  const lic = readJson(licensePath(), {});
  const data = readJson(dataPath(), {});
  const email = (data.setup && data.setup.ownerEmail) || lic.email || '';
  const coupleNames = data.setup ? [data.setup.partner1, data.setup.partner2].filter(Boolean).join(' & ') : '';
  const local = localStatus();
  const codeActive = local.state === 'active';
  if (!backend.configured()) return local;
  const meta = appMeta();
  const r = await backend.heartbeat({ machineId: meta.machineId, email, coupleNames, appVersion: meta.appVersion, platform: meta.platform });
  if (r && r.ok && r.verdict) {
    lic.serverVerdict = r.verdict; lic.serverCheckedAt = new Date().toISOString(); writeJsonAtomic(licensePath(), lic);
    const v = r.verdict;
    if (codeActive) return v.status === 'blocked' ? { state: 'blocked', edition: local.edition } : local; // a valid paid code wins, except a central block
    if (v.status === 'blocked') return { state: 'blocked' };
    if (v.locked) return { state: 'expired', trialDaysLeft: 0, trialDays: TRIAL_DAYS };
    const left = v.trialEnds ? Math.max(0, Math.ceil((new Date(v.trialEnds) - Date.now()) / 86400000)) : local.trialDaysLeft;
    return { state: v.status === 'trial' ? 'trial' : 'trial', trialDaysLeft: left, trialDays: TRIAL_DAYS };
  }
  // offline: once the server has said locked, stay locked; otherwise fall back to the local trial
  if (lic.serverVerdict && lic.serverVerdict.locked) return { state: lic.serverVerdict.status === 'blocked' ? 'blocked' : 'expired', trialDaysLeft: 0, trialDays: TRIAL_DAYS, offline: true };
  return Object.assign({ offline: true }, local);
}

// ---------- window ----------
function createWindow() {
  win = new BrowserWindow({
    width: 1380, height: 880, minWidth: 1100, minHeight: 700,
    title: 'Wedstra',
    backgroundColor: '#fbf8f3',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true
    }
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  // external links open in the real browser, never inside the app
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) { e.preventDefault(); if (/^https:\/\//i.test(url)) shell.openExternal(url); }
  });

}

function readOpenFile(p) {
  try { return { ok: true, data: unseal(fs.readFileSync(p)).data, name: path.basename(p) }; }
  catch (e) { return { ok: false, error: 'That file could not be opened. It may be damaged or not a Wedstra file.' }; }
}
function sendOpenFile(p) { win && win.webContents.send('file:opened', readOpenFile(p)); }

const fileArg = (argv) => argv.find(a => a.toLowerCase().endsWith('.wedstra'));

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', (e, argv) => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
    const f = fileArg(argv); if (f) sendOpenFile(f);
  });
  app.on('open-file', (e, p) => { e.preventDefault(); if (win && rendererReady) sendOpenFile(p); else pendingOpenFile = p; });

  app.whenReady().then(() => {
    const f = fileArg(process.argv); if (f) pendingOpenFile = f;
    dailyBackup();
    buildMenu();
    createWindow();
    setupUpdater();
    // report an unauthorised copy once, in the background
    try { const ig = integrity(); if (ig.tampered && backend.configured()) { const m = appMeta(); backend.tamper({ machineId: m.machineId, detail: 'unpackaged copy run outside installer', appVersion: m.appVersion, platform: m.platform }); } } catch (e) { /* ignore */ }
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}

function buildMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac ? [{ role: 'appMenu' }] : []),
    { label: 'File', submenu: [
      { label: 'Export wedding file…', accelerator: 'CmdOrCtrl+E', click: () => win && win.webContents.send('menu', 'export') },
      { label: 'Import wedding file…', accelerator: 'CmdOrCtrl+O', click: () => win && win.webContents.send('menu', 'import') },
      { type: 'separator' },
      { label: 'Open backups folder', click: () => { fs.mkdirSync(backupDir(), { recursive: true }); shell.openPath(backupDir()); } },
      { type: 'separator' },
      isMac ? { role: 'close' } : { role: 'quit' }
    ] },
    { role: 'editMenu' },
    { label: 'View', submenu: [{ role: 'reload' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }] },
    { label: 'Help', submenu: [
      { label: 'Replay walkthrough', click: () => win && win.webContents.send('menu', 'tour') },
      { label: 'Check for updates…', click: () => win && win.webContents.send('menu', 'updates') }
    ] }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// ---------- updates (GitHub Releases) ----------
function setupUpdater() {
  if (!autoUpdater || !app.isPackaged) return;
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;
  const send = (status, extra = {}) => win && win.webContents.send('update:status', { status, ...extra });
  autoUpdater.on('checking-for-update', () => send('checking'));
  autoUpdater.on('update-available', (i) => send('available', { version: i.version, notes: i.releaseNotes }));
  autoUpdater.on('update-not-available', () => send('none'));
  autoUpdater.on('download-progress', (p) => send('downloading', { percent: Math.round(p.percent) }));
  autoUpdater.on('update-downloaded', (i) => send('ready', { version: i.version }));
  autoUpdater.on('error', (err) => send('error', { message: String(err && err.message || err) }));
  setTimeout(() => autoUpdater.checkForUpdates().catch(() => {}), 6000);
}

// ---------- IPC ----------
ipcMain.handle('data:load', () => readJson(dataPath(), null));
// renderer asks for a file the app was launched with (double-clicked .wedstra) once its listeners are ready
ipcMain.handle('file:pending', () => { rendererReady = true; if (!pendingOpenFile) return null; const r = readOpenFile(pendingOpenFile); pendingOpenFile = null; return r; });
ipcMain.handle('data:save', (e, data) => { writeJsonAtomic(dataPath(), data); return true; });
ipcMain.handle('app:info', () => ({ version: app.getVersion(), platform: process.platform, packaged: app.isPackaged, integrity: integrity(), machineId: machineId(), backend: backend.configured() }));

ipcMain.handle('file:export', async (e, data, suggested) => {
  const r = await dialog.showSaveDialog(win, {
    title: 'Export wedding file',
    defaultPath: path.join(app.getPath('documents'), (suggested || 'Our Wedding') + '.wedstra'),
    filters: [{ name: 'Wedstra Wedding File', extensions: ['wedstra'] }]
  });
  if (r.canceled || !r.filePath) return { ok: false, canceled: true };
  fs.writeFileSync(r.filePath, seal({ app: 'Wedstra', exportedAt: new Date().toISOString(), data }));
  return { ok: true, path: r.filePath };
});
ipcMain.handle('file:import', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Open wedding file', properties: ['openFile'], filters: [{ name: 'Wedstra Wedding File', extensions: ['wedstra'] }] });
  if (r.canceled || !r.filePaths[0]) return { ok: false, canceled: true };
  try { return { ok: true, data: unseal(fs.readFileSync(r.filePaths[0])).data, name: path.basename(r.filePaths[0]) }; }
  catch (err) { return { ok: false, error: 'That file could not be opened. It may be damaged or not a Wedstra file.' }; }
});
ipcMain.handle('file:savePdf', async (e, suggested) => {
  const r = await dialog.showSaveDialog(win, {
    title: 'Save as PDF',
    defaultPath: path.join(app.getPath('documents'), (suggested || 'Wedstra printout') + '.pdf'),
    filters: [{ name: 'PDF', extensions: ['pdf'] }]
  });
  if (r.canceled || !r.filePath) return { ok: false, canceled: true };
  const pdf = await win.webContents.printToPDF({ printBackground: true, pageSize: 'A4', margins: { marginType: 'default' } });
  fs.writeFileSync(r.filePath, pdf);
  shell.openPath(r.filePath);
  return { ok: true, path: r.filePath };
});
ipcMain.handle('file:saveText', async (e, { name, content, ext }) => {
  const r = await dialog.showSaveDialog(win, { title: 'Save file', defaultPath: path.join(app.getPath('documents'), name), filters: [{ name: (ext || 'html').toUpperCase(), extensions: [ext || 'html'] }] });
  if (r.canceled || !r.filePath) return { ok: false, canceled: true };
  fs.writeFileSync(r.filePath, content, 'utf8');
  shell.showItemInFolder(r.filePath);
  return { ok: true, path: r.filePath };
});
ipcMain.handle('asset:fonts', () => {
  const dir = path.join(__dirname, 'renderer', 'fonts'); const out = {};
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.woff2'))) out[f] = fs.readFileSync(path.join(dir, f)).toString('base64');
  return out;
});
ipcMain.handle('print', () => new Promise(res => win.webContents.print({ printBackground: true }, (ok) => res(ok))));

ipcMain.handle('license:status', () => licenseStatus());
ipcMain.handle('license:activate', async (e, { email, code }) => {
  const v = verifyCode(code, email);
  if (!v.ok) return v;
  const tier = v.edition === 'premium' ? 'pro' : v.edition === 'owner' ? 'owner' : 'paid';
  // Enforce the device limit server-side before granting the license on this device.
  // Owner codes are exempt. If offline, we allow activation and reconcile on next heartbeat.
  if (backend.configured()) {
    const meta = appMeta();
    try {
      const ar = await backend.activate({ machineId: meta.machineId, email: String(email).trim(), licenseId: v.licenseId, tier, appVersion: meta.appVersion, platform: meta.platform });
      if (ar && ar.ok === false && ar.error === 'device_limit') {
        const lim = ar.limit || 2;
        return { ok: false, reason: `This code is already active on ${lim} devices. Each code works on up to ${lim} devices (any mix of Mac and Windows). Open Wedstra on one of those devices and choose Settings → Move to another computer to free a slot, then try again.` };
      }
    } catch (err) { /* offline - allow; a later heartbeat keeps a valid code active */ }
  }
  const lic = readJson(licensePath(), {});
  Object.assign(lic, { email: String(email).trim(), code: String(code).trim(), licenseId: v.licenseId, activatedAt: new Date().toISOString() });
  writeJsonAtomic(licensePath(), lic);
  return { ok: true, ...(await licenseStatus()) };
});
ipcMain.handle('license:deactivate', async () => {
  if (backend.configured()) { try { const m = appMeta(); await backend.deactivate({ machineId: m.machineId }); } catch (e) { /* offline */ } }
  const lic = readJson(licensePath(), {});
  delete lic.code; delete lic.email;
  writeJsonAtomic(licensePath(), lic);
  return await licenseStatus();
});
// backend: owner tools + logging
// live sync (two devices on one code share one wedding file in the owner's Drive)
ipcMain.handle('sync:info', () => {
  const lic = readJson(licensePath(), {});
  if (!backend.configured() || !lic.code) return { enabled: false };
  let room = lic.licenseId || '';
  if (!room) { try { const v = verifyCode(lic.code, lic.email); if (v.ok) room = v.licenseId; } catch (e) { /* ignore */ } }
  return { enabled: !!room, room };
});
ipcMain.handle('sync:pull', (e, room) => backend.pullData({ room }));
ipcMain.handle('sync:push', (e, { room, rev, payload }) => backend.pushData({ room, rev, data: payload.data, cols: payload.cols }));
ipcMain.handle('backend:ownerList', (e, ownerKey) => backend.ownerList(ownerKey));
ipcMain.handle('backend:ownerSet', (e, { ownerKey, body }) => backend.ownerSet(ownerKey, body));
ipcMain.handle('backend:event', (e, body) => { const m = appMeta(); return backend.event(Object.assign({ machineId: m.machineId, appVersion: m.appVersion, platform: m.platform }, body)); });
ipcMain.handle('app:integrity', () => integrity());

ipcMain.handle('update:check', async () => {
  if (!autoUpdater || !app.isPackaged) return { status: 'dev' };
  try { await autoUpdater.checkForUpdates(); return { status: 'checking' }; }
  catch (err) { return { status: 'error', message: String(err.message || err) }; }
});
ipcMain.handle('update:download', () => autoUpdater && autoUpdater.downloadUpdate());
ipcMain.handle('update:install', () => autoUpdater && autoUpdater.quitAndInstall(false, true));

ipcMain.handle('open:external', (e, url) => { if (/^(https:\/\/|mailto:)/i.test(url)) shell.openExternal(url); });

// ---------- connected email (IMAP/SMTP with an app password) ----------
// The password is encrypted with the operating system's keychain (safeStorage) and never sent to the window.
function readAccount() {
  const a = readJson(emailPath(), null);
  if (!a || !a.secret) return null;
  try { a.password = a.enc ? safeStorage.decryptString(Buffer.from(a.secret, 'base64')) : Buffer.from(a.secret, 'base64').toString('utf8'); } catch (err) { return null; }
  return a;
}
const publicAccount = (a) => a ? { email: a.email, name: a.name || '', provider: a.provider, imapHost: a.imapHost, smtpHost: a.smtpHost, connected: true } : { connected: false };
const friendly = (err) => {
  const m = String(err && (err.responseText || err.message) || err);
  if (/auth|credential|password|LOGIN|535|534|Invalid/i.test(m)) return 'Sign-in failed. Check the email address and use an APP PASSWORD (not your normal password).';
  if (/ENOTFOUND|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN|getaddrinfo/i.test(m)) return 'Could not reach the mail server. Check your internet connection.';
  return m.slice(0, 300);
};
ipcMain.handle('email:status', () => publicAccount(readAccount()));
ipcMain.handle('email:connect', async (e, acc) => {
  try {
    const clean = { email: String(acc.email || '').trim(), name: String(acc.name || '').trim(), provider: acc.provider || 'gmail', imapHost: acc.imapHost, imapPort: acc.imapPort, smtpHost: acc.smtpHost, smtpPort: acc.smtpPort };
    const password = String(acc.password || '').replace(/\s+/g, '');
    await mail().testAccount(clean, password);
    const enc = safeStorage.isEncryptionAvailable();
    const secret = enc ? safeStorage.encryptString(password).toString('base64') : Buffer.from(password, 'utf8').toString('base64');
    writeJsonAtomic(emailPath(), { ...clean, enc, secret });
    return { ok: true, account: publicAccount(clean) };
  } catch (err) { return { ok: false, error: friendly(err) }; }
});
ipcMain.handle('email:disconnect', () => { try { fs.unlinkSync(emailPath()); } catch (err) { /* already gone */ } return { connected: false }; });
ipcMain.handle('email:send', async (e, m) => {
  const a = readAccount(); if (!a) return { ok: false, error: 'No email account connected.' };
  try { return { ok: true, ...(await mail().sendMail(a, a.password, m)) }; } catch (err) { return { ok: false, error: friendly(err) }; }
});
ipcMain.handle('email:sync', async (e, opts) => {
  const a = readAccount(); if (!a) return { ok: false, error: 'No email account connected.' };
  try { return { ok: true, ...(await mail().syncAccount(a, a.password, opts)) }; } catch (err) { return { ok: false, error: friendly(err) }; }
});
