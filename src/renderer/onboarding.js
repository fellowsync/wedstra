// Wedstra onboarding: setup wizard, guided tour, license, settings, updates
/* global S, save, esc, ic, num, $, $$, THEMES, applyTheme, logoHtml, monogram, readImageFile, pickFile, seedFromTemplates, render, go, toast, openModal, closeModal, confirmBox, IS_APP, VOW_CONFIG, ACTIONS, CHANGES, openExternal, coupleNames, migrate, blankState, fmtDate, opt */
let LICENSE = { state: 'trial', trialDaysLeft: 5, trialDays: 5 };
let UPDATE = { status: 'idle' };
let APPINFO = { version: 'preview', platform: 'web' };

// ---------------- setup wizard ----------------
let WZ = { step: 0 };
const CURRENCIES = [['₱', '₱ Philippine Peso'], ['$', '$ US Dollar'], ['€', '€ Euro'], ['£', '£ Pound'], ['A$', 'A$ Australian Dollar'], ['C$', 'C$ Canadian Dollar'], ['S$', 'S$ Singapore Dollar'], ['AED ', 'AED UAE Dirham'], ['¥', '¥ Yen'], ['₹', '₹ Rupee']];
function showWizard() {
  WZ = { step: 0 };
  drawWizard();
}
function drawWizard() {
  const st = S.setup, s = WZ.step, N = 5;
  const steps = `<div class="steps">${Array.from({ length: N }, (_, i) => `<div class="${i <= s ? 'on' : ''}"></div>`).join('')}</div>`;
  let body = '';
  if (s === 0) body = `<img class="wordmark lg dark" src="assets/wedstra-wordmark.svg" alt="Wedstra"><img class="wordmark lg light" src="assets/wedstra-wordmark-light.svg" alt="Wedstra"><h1>Welcome! Let's plan your wedding, calmly.</h1><p class="lead">Congratulations! We'll set up your wedding hub in about 2 minutes. You can change everything later, so don't worry about getting it perfect.</p>
    <div class="grid" style="gap:10px;margin-bottom:24px">${[['check', 'An expert checklist timed to your date - with a person assigned to each to-do'], ['wallet', 'A budget that warns you before you overspend'], ['users', 'Guest list, RSVPs and a drag-and-drop seat planner'], ['printer', 'Printable day-of checklists so nothing gets missed']].map(([i, t]) => `<div class="feature"><div class="ico">${ic(i)}</div><div style="padding-top:10px">${t}</div></div>`).join('')}</div>`;
  if (s === 1) body = `<h1>Who's getting married?</h1><p class="lead">Your names appear on your dashboard and printouts.</p>
    <div class="grid g2"><label class="field">First partner's name<input type="text" id="wz_p1" value="${esc(st.partner1)}" placeholder="e.g., Ana"></label><label class="field">Second partner's name<input type="text" id="wz_p2" value="${esc(st.partner2)}" placeholder="e.g., Mark"></label>
    <label class="field">Wedding date <span class="hint">Leave empty if not decided yet</span><input type="date" id="wz_date" value="${esc(st.weddingDate)}"></label><label class="field">Ceremony time<input type="time" id="wz_time" value="${esc(st.ceremonyTime || '15:00')}"></label>
    <label class="field spanall">Your email <span class="hint">Use the same email you bought the app with - your activation code is linked to it. (Just starting the free trial? Any email you can access is fine.)</span><input type="email" id="wz_email" value="${esc(st.ownerEmail || '')}" placeholder="Email you used to buy Wedstra"></label>
    <label class="field spanall">Venue (if you have one)<input type="text" id="wz_venue" value="${esc(st.venue)}" placeholder="e.g., Hacienda Isabella, Indang Cavite"></label></div>`;
  if (s === 2) body = `<h1>Your budget & guests</h1><p class="lead">A rough number is fine. We'll split the budget into recommended categories and warn you if you go over.</p>
    <div class="grid g2"><label class="field">Currency<select id="wz_cur">${opt(CURRENCIES, st.currency)}</select></label><label class="field">Total wedding budget<input type="number" id="wz_budget" value="${st.budget || ''}" placeholder="e.g., 800000"></label>
    <label class="field">Expected number of guests<input type="number" id="wz_guests" value="${st.guestTarget || ''}" placeholder="e.g., 150"></label></div>`;
  if (s === 3) body = `<h1>Make it yours</h1><p class="lead">Pick colors you love and add your wedding logo or a photo of you two.</p>
    <div class="theme-grid" style="margin-bottom:16px">${Object.entries(THEMES).map(([k, t]) => `<button class="theme-opt ${st.theme.preset === k ? 'on' : ''}" data-wz-theme="${k}"><div class="sw"><span style="background:${t.accent}"></span><span style="background:${t.bg}"></span><span style="background:${t.ink}"></span></div><b style="font-size:13px">${t.name}</b></button>`).join('')}</div>
    ${paletteHtml('wzPalette', 'data-wz="usePalette"')}<div class="row" style="margin-bottom:16px"><label class="field" style="flex:1">Or pick your exact motif color<span class="hint">Used for buttons and highlights</span></label><input type="color" value="${st.theme.accent || currentPalette().accent}" data-chg="wzAccent" style="width:56px;height:38px;border:1px solid var(--line);border-radius:10px;background:var(--surface);padding:3px">${st.theme.accent ? '<button class="btn sm ghost" data-wz="noaccent">Reset</button>' : ''}</div>
    <div class="logo-drop"><div class="prev" id="wzLogo">${logoHtml()}</div><div style="flex:1"><b>Logo or couple photo</b><div class="small muted" style="margin:3px 0 8px">PNG or JPG. Shown in the sidebar, dashboard and printouts.</div><div class="row"><button class="btn sm" data-wz="logo">${ic('upload')} Upload</button>${st.logo ? '<button class="btn sm ghost" data-wz="nologo">Remove</button>' : ''}<input type="text" id="wz_mono" value="${esc(st.monogram)}" placeholder="Or monogram, e.g., A&M" style="width:170px"></div></div></div>`;
  if (s === 4) body = `<img src="assets/wedstra-icon.svg" alt="" style="width:64px;height:64px;margin-bottom:14px"><h1>You're all set, ${esc(st.partner1 || 'friend')}!</h1><p class="lead">We prepared a starter plan for you: ${st.weddingDate ? 'a checklist timed to ' + fmtDate(st.weddingDate) : 'a full wedding checklist'}, budget categories, a day-of timeline, entourage roles and packing lists.</p>
    <label class="check" style="margin-bottom:10px"><input type="checkbox" id="wz_tasks" checked> Add the expert wedding checklist (46 to-dos, you can delete any)</label>
    <div class="notice info">${ic('info')}<div>Next, a 30-second tour of Wedstra.</div></div>`;
  $('#overlay').innerHTML = `<div class="wizard-bg"><div class="wizard">${steps}${body}
    <div class="row" style="margin-top:26px;justify-content:space-between">${s > 0 ? '<button class="btn" data-wz="back">← Back</button>' : '<button class="btn ghost" data-wz="import">I have a Wedstra file</button>'}<button class="btn primary lg" data-wz="next">${s === 0 ? 'Let\'s begin' : s === N - 1 ? 'Open my wedding hub →' : 'Continue →'}</button></div></div></div>`;
  const root = $('#overlay');
  root.onclick = async (e) => {
    const th = e.target.closest('[data-wz-theme]');
    if (th) { st.theme.preset = th.dataset.wzTheme; st.theme.accent = ''; applyTheme(); drawWizard(); return; }
    const a = e.target.closest('[data-wz]'); if (!a) return;
    const k = a.dataset.wz;
    if (k === 'logo') { const f = await pickFile('image/*'); if (f) { st.logo = await readImageFile(f, 600); drawWizard(); } return; }
    if (k === 'nologo') { st.logo = ''; drawWizard(); return; }
    if (k === 'usePalette') { collectWizard(); st.theme.preset = 'custom'; st.theme.accent = ''; applyTheme(); drawWizard(); return; }
    if (k === 'noaccent') { collectWizard(); st.theme.accent = ''; applyTheme(); drawWizard(); return; }
    if (k === 'import') { root.onclick = null; ACTIONS.importFile(); return; }
    collectWizard();
    if (k === 'back') { WZ.step--; drawWizard(); return; }
    if (k === 'next') {
      if (s === 1 && !st.partner1 && !st.partner2) { toast('Please type at least one name'); return; }
      if (s === 1 && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(st.ownerEmail || '')) { toast('Please enter your email to continue'); const el = document.getElementById('wz_email'); el && el.focus(); return; }
      if (s < N - 1) { WZ.step++; drawWizard(); return; }
      st.done = true;
      seedFromTemplates({ withTasks: $('#wz_tasks') ? $('#wz_tasks').checked : true });
      save(); root.onclick = null; root.innerHTML = ''; render();
      if (IS_APP) { try { await window.vow.saveData(S); } catch (e) {} await refreshLicense(); render(); }
      setTimeout(startTour, 350);
    }
  };
}
function collectWizard() {
  const st = S.setup, v = (id) => { const el = $('#' + id); return el ? el.value.trim() : undefined; };
  if (v('wz_p1') !== undefined) { st.partner1 = v('wz_p1'); st.partner2 = v('wz_p2'); st.weddingDate = v('wz_date'); st.ceremonyTime = v('wz_time'); st.venue = v('wz_venue'); if (v('wz_email') !== undefined) st.ownerEmail = v('wz_email'); }
  if (v('wz_cur') !== undefined) { st.currency = v('wz_cur'); st.budget = num(v('wz_budget')); st.guestTarget = num(v('wz_guests')); }
  if (v('wz_mono') !== undefined) st.monogram = v('wz_mono');
}

CHANGES.wzPalette = (el) => { collectWizard(); setPalette(el.dataset.key, el.value); drawWizard(); };
CHANGES.palette = (el) => { setPalette(el.dataset.key, el.value); save(); render(); };
ACTIONS.usePalette = () => { S.setup.theme.preset = 'custom'; S.setup.theme.accent = ''; applyTheme(); save(); render(); };
CHANGES.wzAccent = (el) => { collectWizard(); S.setup.theme.accent = el.value; applyTheme(); drawWizard(); };

// ---------------- guided tour ----------------
const TOUR = [
  { sel: '[data-tour="hero"]', title: 'Your home base', text: 'Your countdown, progress and a calm tip every day. The “next calm step” card always tells you the one thing to do next.', page: 'dashboard' },
  { sel: '[data-nav="tasks"]', title: 'To-do list', text: 'Every to-do has a person assigned and a due date. Click a name to see only their tasks, or filter by overdue, this week, category…' },
  { sel: '[data-nav="budget"]', title: 'Budget', text: 'Set a budget per category. If anything goes over, it turns red and we warn you right away.' },
  { sel: '[data-nav="suppliers"]', title: 'Suppliers', text: 'Add suppliers with their price and payment schedule. Prices flow into your budget automatically.' },
  { sel: '[data-nav="guests"]', title: 'Guests & RSVPs', text: 'Track who is coming, RSVP codes, dietary needs. You can import your existing Excel list.' },
  { sel: '[data-nav="seating"]', title: 'Seat planner', text: 'Add tables and drag guests onto seats. Families can be auto-seated together in one click.' },
  { sel: '[data-nav="venues"]', title: 'Find places', text: 'Type an area and see venues and suppliers nearby on Google Maps, then save your shortlist.' },
  { sel: '[data-nav="print"]', title: 'Day-of printouts', text: 'When the day comes, print the run sheet, supplier payments, check-in list and more. Nothing gets missed.' },
  { sel: '[data-tour="export"]', title: 'Back up & share', text: 'Export a .wedstra file to back up your plan or share it with your partner. It only opens inside Wedstra.' },
  { sel: '[data-nav="settings"]', title: 'Make it yours', text: 'Change colors, logo, dates and budget anytime. You can replay this tour from Settings.' }
];
let TI = 0;
function startTour() { TI = 0; go('dashboard'); setTimeout(drawTour, 120); }
function drawTour() {
  endTour(true);
  const step = TOUR[TI]; if (!step) return endTour();
  if (step.page) { /* already on dashboard */ }
  const el = $(step.sel); if (!el) { TI++; return drawTour(); }
  el.scrollIntoView({ block: 'nearest' });
  const r = el.getBoundingClientRect(), pad = 6;
  const hole = document.createElement('div'); hole.className = 'tour-hole';
  Object.assign(hole.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
  const tip = document.createElement('div'); tip.className = 'tour-tip';
  tip.innerHTML = `<div class="tiny muted" style="font-weight:700;margin-bottom:4px">STEP ${TI + 1} OF ${TOUR.length}</div><h3>${step.title}</h3><p>${step.text}</p><div class="row"><button class="btn sm ghost" data-tour-act="skip">Skip tour</button><div class="row">${TI ? '<button class="btn sm" data-tour-act="back">Back</button>' : ''}<button class="btn sm primary" data-tour-act="next">${TI === TOUR.length - 1 ? 'Finish' : 'Next'}</button></div></div>`;
  document.body.append(hole, tip);
  let left = r.right + 18, top = r.top;
  if (left + 330 > innerWidth) { left = Math.max(12, r.left); top = r.bottom + 14; }
  if (top + tip.offsetHeight > innerHeight - 10) top = Math.max(10, innerHeight - tip.offsetHeight - 10);
  Object.assign(tip.style, { left: left + 'px', top: top + 'px' });
  tip.onclick = (e) => {
    const a = e.target.closest('[data-tour-act]'); if (!a) return;
    if (a.dataset.tourAct === 'next') { TI++; drawTour(); } else if (a.dataset.tourAct === 'back') { TI--; drawTour(); } else endTour();
  };
}
function endTour(silent) {
  $$('.tour-hole,.tour-tip').forEach(x => x.remove());
  if (!silent) { S.ui.tourDone = true; save(); toast('You\'re ready! Take it one step at a time 🌿'); }
}

// ---------------- license ----------------
async function refreshLicense() { if (IS_APP) LICENSE = await window.vow.licenseStatus(); }
function bannersHtml() {
  let h = '';
  if (UPDATE.status === 'available') h += `<div class="banner update">${ic('download')}<span>A new version (${esc(UPDATE.version)}) is ready to download. Your data stays safe.</span><span class="spacer"></span><button class="btn sm primary" data-act="updDownload">Download update</button><button class="icon-btn" data-act="updDismiss">${ic('x')}</button></div>`;
  if (UPDATE.status === 'downloading') h += `<div class="banner update">${ic('download')}<span>Downloading update… ${UPDATE.percent || 0}%</span></div>`;
  if (UPDATE.status === 'ready') h += `<div class="banner update">${ic('refresh')}<span>Update ${esc(UPDATE.version)} downloaded.</span><span class="spacer"></span><button class="btn sm primary" data-act="updInstall">Restart & update now</button><span class="small">or it installs next time you close Wedstra</span></div>`;
  if (LICENSE.state === 'trial') h += `<div class="banner trial">${ic('heart')}<span><b>Free trial:</b> ${LICENSE.trialDaysLeft} day${LICENSE.trialDaysLeft === 1 ? '' : 's'} left of your 5-day trial. After that you'll need the full version to keep using Wedstra.</span><span class="spacer"></span><button class="btn sm" data-act="openLink" data-url="${esc(VOW_CONFIG.purchaseUrl)}">Buy Wedstra</button><button class="btn sm primary" data-act="showActivate">Enter activation code</button></div>`;
  return h;
}
function tamperLock(detail) {
  // Shown when the app detects it is an unauthorised copy (running outside the real installer).
  $('#overlay').innerHTML = `<div style="position:fixed;inset:0;z-index:500;background:var(--bg);display:grid;place-items:center;padding:24px;text-align:center">
    <div style="max-width:440px">
      <div style="font-size:40px;margin-bottom:12px">${ic('lock')}</div>
      <h1 style="font-size:28px;margin-bottom:10px">This copy of Wedstra could not be verified</h1>
      <p style="color:var(--muted);line-height:1.6;margin:0 0 20px">It looks like Wedstra is running from copied files rather than the official installer. For your security it will not run this way. Please install Wedstra from the official installer.</p>
      <button class="btn primary lg" data-act="openLink" data-url="${esc(VOW_CONFIG.purchaseUrl)}" style="justify-content:center">Get the official version</button>
      <div class="tiny muted" style="margin-top:18px">If you believe this is a mistake, contact ${esc(VOW_CONFIG.supportEmail)}.</div>
    </div></div>`;
}
function lockoutScreen() {
  // Hard stop after the 5-day trial: the app no longer operates until a code is entered.
  $('#overlay').innerHTML = `<div style="position:fixed;inset:0;z-index:400;background:var(--bg);display:grid;place-items:center;padding:24px;overflow:auto">
    <div style="max-width:440px;text-align:center">
      <img src="assets/wedstra-icon.svg" alt="" style="width:66px;height:66px;margin-bottom:18px">
      <h1 style="font-size:30px;margin-bottom:10px">Your free trial has ended</h1>
      <p style="color:var(--muted);line-height:1.6;margin:0 0 22px">Your 5-day trial is over. All your wedding plans are safe on this computer. Enter your activation code to unlock the full version and pick up right where you left off.</p>
      <div class="grid" style="gap:10px;max-width:320px;margin:0 auto">
        <button class="btn primary lg" data-act="showActivateLocked" style="justify-content:center">${ic('lock')} Enter activation code</button>
        <button class="btn lg" data-act="openLink" data-url="${esc(VOW_CONFIG.purchaseUrl)}" style="justify-content:center">Buy the full version</button>
        <button class="btn ghost" data-act="exportFile" style="justify-content:center">${ic('download')} Back up my data first</button>
      </div>
      <div class="tiny muted" style="margin-top:20px">Need help? ${esc(VOW_CONFIG.supportEmail)}</div>
    </div></div>`;
}
function activateModal(blocking = false) {
  openModal(`<div class="modal-head"><div style="flex:1"><h2>${blocking ? 'Your free trial has ended' : 'Activate Wedstra'}</h2><p class="muted small" style="margin:6px 0 0;line-height:1.5">${blocking ? 'Don\'t worry - all your wedding plans are still here. Enter your activation code to keep going.' : 'Enter the email you bought with and the activation code from your receipt email.'}</p></div>${blocking ? '' : `<button class="icon-btn" data-act="closeModal">${ic('x')}</button>`}</div>
  <div class="modal-body grid"><label class="field">Email used to buy<input type="email" id="actEmail" placeholder="you@email.com"></label>
  <label class="field">Activation code<textarea id="actCode" placeholder="WS1-XXXXXX-XXXXXX-…" style="font-family:monospace;min-height:84px"></textarea><span class="hint">Copy and paste the whole code. Dashes and spaces don't matter.</span></label>
  <div id="actMsg"></div></div>
  <div class="modal-foot">${blocking ? `<button class="btn" data-act="exportFile">${ic('download')} Export my data</button>` : ''}<button class="btn" data-act="openLink" data-url="${esc(VOW_CONFIG.purchaseUrl)}">Buy a code</button><button class="btn primary" data-act="doActivate">Activate</button></div>`, { blocking });
}
Object.assign(ACTIONS, {
  showActivate: () => activateModal(false),
  showActivateLocked: () => activateModal(true),
  doActivate: async () => {
    const email = $('#actEmail').value.trim(), code = $('#actCode').value.trim();
    if (!email || !code) { $('#actMsg').innerHTML = `<div class="notice warn">${ic('alert')}<div>Please fill in both your email and your code.</div></div>`; return; }
    if (!IS_APP) { $('#actMsg').innerHTML = `<div class="notice info">${ic('info')}<div>Activation works in the installed desktop app.</div></div>`; return; }
    const r = await window.vow.activate(email, code);
    if (!r.ok) { $('#actMsg').innerHTML = `<div class="notice bad">${ic('alert')}<div>${esc(r.reason)}</div></div>`; return; }
    LICENSE = r; closeModal(); render(); toast(r.edition === 'owner' ? 'Owner license active - Owner Studio unlocked.' : r.edition === 'premium' ? 'Activated - Premium unlocked! 🎉' : 'Activated! Thank you for choosing Wedstra 💍', 3500);
  },
  deactivate: async () => {
    if (!(await confirmBox('Remove license from this computer?', 'Use this before moving Wedstra to a new computer. Your wedding data stays.', 'Remove license'))) return;
    LICENSE = await window.vow.deactivate(); render();
  },
  updDownload: () => { UPDATE.status = 'downloading'; UPDATE.percent = 0; window.vow.downloadUpdate(); render(); },
  updInstall: () => window.vow.installUpdate(),
  updDismiss: () => { UPDATE.status = 'idle'; render(); },
  checkUpdates: async () => {
    if (!IS_APP) return toast('Updates work in the installed app');
    const r = await window.vow.checkUpdates();
    if (r.status === 'dev') toast('Update checks run in the installed app (not in developer mode)');
    else if (r.status === 'error') toast('Could not check for updates. Are you online?');
    else toast('Checking for updates…');
  },
  replayTour: () => startTour(),
  rerunWizard: () => showWizard()
});

// ---------------- settings ----------------
function viewSettings() {
  const st = S.setup;
  const lic = LICENSE.state === 'active' ? `<span class="pill good">Activated · ${esc(LICENSE.edition)}</span><div class="small muted" style="margin-top:6px">${esc(LICENSE.email)} · License ${esc(LICENSE.licenseId)}</div>` : LICENSE.state === 'trial' ? `<span class="pill warn">Trial · ${LICENSE.trialDaysLeft} days left</span>` : '<span class="pill bad">Trial ended</span>';
  return `<div class="page-head"><div class="grow"><h1>Settings</h1><p>Your wedding details, look & feel, backups, license and updates.</p></div></div>
  <div class="grid g2" style="align-items:start">
    <div class="card"><h3>Wedding details</h3><div class="grid g2" id="setForm">
      <label class="field">First partner<input type="text" name="partner1" value="${esc(st.partner1)}"></label><label class="field">Second partner<input type="text" name="partner2" value="${esc(st.partner2)}"></label>
      <label class="field">Wedding date<input type="date" name="weddingDate" value="${esc(st.weddingDate)}"></label><label class="field">Ceremony time<input type="time" name="ceremonyTime" value="${esc(st.ceremonyTime)}"></label>
      <label class="field spanall">Venue<input type="text" name="venue" value="${esc(st.venue)}"></label>
      <label class="field">Currency<select name="currency">${opt(CURRENCIES, st.currency)}</select></label><label class="field">Total budget<input type="number" name="budget" value="${st.budget || ''}"></label>
      <label class="field">Guest target<input type="number" name="guestTarget" value="${st.guestTarget || ''}"></label><label class="field">RSVP / website link<input type="text" name="rsvpLink" value="${esc(st.rsvpLink)}" placeholder="e.g., anaandmark.com"></label>
    </div><div class="row end" style="margin-top:14px"><button class="btn primary" data-act="saveSettings">Save details</button></div>
    ${st.weddingDate ? '<div class="tiny muted" style="margin-top:8px">Changed your date? Use “Shift to-do dates” to move all open to-dos by the same number of days.</div><button class="btn sm" style="margin-top:8px" data-act="shiftDates">Shift to-do dates…</button>' : ''}</div>

    <div class="card"><h3>Look & feel</h3>
      <div class="theme-grid" style="margin-bottom:14px">${Object.entries(THEMES).map(([k, t]) => `<button class="theme-opt ${st.theme.preset === k ? 'on' : ''}" data-act="setTheme" data-theme="${k}"><div class="sw"><span style="background:${t.accent}"></span><span style="background:${t.bg}"></span><span style="background:${t.ink}"></span></div><b style="font-size:13px">${t.name}</b></button>`).join('')}</div>
      ${paletteHtml('palette', 'data-act="usePalette"')}<div class="row" style="margin-bottom:16px"><label class="field" style="flex:1">Custom accent color<span class="hint">Match your motif exactly</span></label><input type="color" value="${st.theme.accent || currentPalette().accent}" data-chg="accent" style="width:56px;height:38px;border:1px solid var(--line);border-radius:10px;background:var(--surface);padding:3px">${st.theme.accent ? '<button class="btn sm ghost" data-act="resetAccent">Reset</button>' : ''}</div>
      <div style="margin:2px 0 16px">
        <b style="font-size:14px">Fonts</b>
        <div class="row" style="gap:10px;flex-wrap:wrap;margin-top:8px">
          <label class="field" style="flex:1;min-width:150px">Headings<select data-chg="setFont" data-slot="heading">${fontChoices().map(([k, l]) => `<option value="${k}" ${(st.fonts && st.fonts.heading || 'ultra') === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
          <label class="field" style="flex:1;min-width:150px">Body text<select data-chg="setFont" data-slot="body">${fontChoices().map(([k, l]) => `<option value="${k}" ${(st.fonts && st.fonts.body || 'slabo') === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
        </div>
        <div class="row" style="gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap">
          <button class="btn sm" data-act="uploadFont">${ic('upload')} Upload your own font</button>
          <span class="tiny muted">.ttf, .otf, .woff or .woff2 (woff2 is smallest)</span>
        </div>
        ${(st.customFonts && st.customFonts.length) ? `<div class="chips" style="margin-top:8px">${st.customFonts.map(f => `<span class="pill" style="padding-right:4px">${esc(f.name)} <button class="icon-btn del" data-act="delCustomFont" data-id="${f.id}" title="Remove" style="width:16px;height:16px;padding:0">${ic('x')}</button></span>`).join('')}</div>` : ''}
        <div class="card" style="box-shadow:var(--press);padding:14px 16px;margin-top:10px"><div style="font-family:var(--serif);font-size:22px;color:var(--accent-strong)">${esc(coupleNames() || 'Your names')}</div><div style="font-family:var(--sans);font-size:14px;color:var(--muted);margin-top:3px">This is how your pages, invites and downloaded documents will read. Your colors and fonts travel into every file you export.</div></div>
      </div>
      <div class="logo-drop"><div class="prev">${logoHtml()}</div><div style="flex:1"><b>Couple logo / photo</b><div class="row" style="margin-top:8px"><button class="btn sm" data-act="uploadLogo">${ic('upload')} Upload</button>${st.logo ? '<button class="btn sm ghost" data-act="removeLogo">Remove</button>' : ''}<input type="text" value="${esc(st.monogram)}" placeholder="Monogram (A&M)" data-chg="monogram" style="width:150px"></div></div></div>
    </div>

    <div class="card"><h3>Backup & share</h3><p class="small muted" style="line-height:1.55;margin-top:0">Wedstra saves automatically on this computer and keeps 14 days of daily backups. Export a <b>.wedstra</b> file to move your plan to another computer or share it with your partner. These files are encrypted and only open inside Wedstra.</p>
      <div class="row"><button class="btn primary" data-act="exportFile">${ic('download')} Export wedding file</button><button class="btn" data-act="importFile">${ic('upload')} Import wedding file</button></div>
      <div class="row" style="margin-top:14px"><button class="btn sm danger" data-act="resetAll">Start over (erase everything)</button></div></div>

    <div class="card"><h3>Email</h3><p class="small muted" style="line-height:1.55;margin-top:0">How you send emails from Outreach. ${S.email.method === 'connected' && typeof EMAIL_ACCT !== 'undefined' && EMAIL_ACCT.connected ? 'Connected: <b>' + esc(EMAIL_ACCT.email) + '</b>. Wedstra only reads conversations you started with your Outreach contacts.' : S.email.method ? 'Currently: <b>' + esc(S.email.method) + '</b>.' : 'Not set up yet.'}</p><button class="btn" data-act="emailSettings">${ic('chat')} Email settings</button></div>

    <div class="card"><h3>License & updates</h3>${lic}
      <div class="row" style="margin-top:12px">${LICENSE.state === 'active' ? '<button class="btn sm" data-act="deactivate">Move to another computer</button>' : '<button class="btn sm primary" data-act="showActivate">Enter activation code</button>'}</div>
      <hr style="border:0;border-top:1px solid var(--line);margin:16px 0">
      <div class="small muted">Version ${esc(APPINFO.version)} - updates install without uninstalling, and your data is never touched.</div>
      <div class="row" style="margin-top:10px"><button class="btn sm" data-act="checkUpdates">${ic('refresh')} Check for updates</button><button class="btn sm" data-act="replayTour">Replay the tour</button><button class="btn sm" data-act="rerunWizard">Run setup again</button></div>
      <div class="tiny muted" style="margin-top:12px">Need help? ${esc(VOW_CONFIG.supportEmail)}</div></div>
  </div>`;
}
