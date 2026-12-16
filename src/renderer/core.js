// Wedstra core: state, storage, helpers, icons, themes
/* global VOW_CONFIG */
const IS_APP = !!window.vow;
const ACTIONS = {}, CHANGES = {}, ENTERS = {};
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const uid = (p = 'x') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v) => { const n = parseFloat(String(v ?? '').replace(/[^0-9.\-]/g, '')); return isFinite(n) ? n : 0; };
const todayISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const daysUntil = (iso) => { if (!iso) return null; const a = new Date(todayISO() + 'T00:00:00'), b = new Date(iso + 'T00:00:00'); return Math.round((b - a) / 86400000); };
const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const fmtDate = (iso, opts = { month: 'short', day: 'numeric', year: 'numeric' }) => iso ? new Date(iso + 'T00:00:00').toLocaleDateString(undefined, opts) : '';
const fmtTime = (t) => { if (!t) return ''; const [h, m] = t.split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; return ((h % 12) || 12) + ':' + String(m).padStart(2, '0') + ' ' + ap; };
const initials = (name) => String(name || '?').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
const money = (v) => (S.setup.currency || '₱') + Math.round(num(v)).toLocaleString();
const pct = (a, b) => b > 0 ? Math.round((a / b) * 100) : 0;
const sum = (arr, f) => arr.reduce((t, x) => t + num(f(x)), 0);

// ---------- icons (stroke, 24 grid) ----------
const ICONS = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  check: 'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
  wallet: 'M3 7a2 2 0 0 1 2-2h14v4M3 7v10a2 2 0 0 0 2 2h16V9H5a2 2 0 0 1-2-2zM17 14h.01',
  store: 'M3 9l1.5-5h15L21 9M3 9v11h18V9M3 9h18M9 20v-6h6v6',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  crown: 'M2 18h20M3 8l4.5 5L12 5l4.5 8L21 8l-2 10H5z',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
  seat: 'M12 15a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM4 20a3 3 0 1 0 0-.01M20 20a3 3 0 1 0 0-.01M12 22a2 2 0 1 0 0-.01',
  pin: 'M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  printer: 'M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  chat: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  music: 'M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  sparkle: 'M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  plus: 'M12 5v14M5 12h14',
  trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
  upload: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
  x: 'M18 6 6 18M6 6l12 12',
  alert: 'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01',
  heart: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z',
  copy: 'M20 9h-9a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2zM5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
  globe: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20',
  image: 'M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zM8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM21 15l-5-5L5 21',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15',
  coffee: 'M18 8h1a4 4 0 0 1 0 8h-1M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4zM6 1v3M10 1v3M14 1v3',
  wand: 'M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8 19 13M15 9h.01M17.8 6.2 19 5M3 21l9-9M12.2 6.2 11 5'
};
const ic = (name) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[name] || ICONS.info}"/></svg>`;

// ---------- themes ----------
const THEMES = {
  wedstra:     { name: 'Wedstra Coast',   bg: '#fcf7f0', surface: '#ffffff', s2: '#f6eada', ink: '#12343b', muted: '#66777a', line: '#eddfcb', accent: '#135f6e', pop: '#f2805a' },
  papaya:    { name: 'Papaya Sunset', bg: '#fdf7f3', surface: '#ffffff', s2: '#f9e8de', ink: '#3a2219', muted: '#82695f', line: '#f0dccf', accent: '#c9542e', pop: '#135f6e' },
  sage:      { name: 'Sage Garden',   bg: '#fbf8f3', surface: '#ffffff', s2: '#f4efe6', ink: '#2d2a26', muted: '#7a726a', line: '#e8e1d6', accent: '#7d9a7e' },
  blush:     { name: 'Blush Rose',    bg: '#fdf8f7', surface: '#ffffff', s2: '#f8eeec', ink: '#3a2a2c', muted: '#86716f', line: '#efdfdc', accent: '#c4848a' },
  navygold:  { name: 'Navy & Gold',   bg: '#fffdf5', surface: '#ffffff', s2: '#f6f1e2', ink: '#0c2338', muted: '#5f6b78', line: '#e7e1cf', accent: '#9c7a1e' },
  terracotta:{ name: 'Terracotta',    bg: '#fcf7f2', surface: '#ffffff', s2: '#f6ebe1', ink: '#3b2a20', muted: '#85705f', line: '#eddccd', accent: '#c06a45' },
  lavender:  { name: 'Lavender Mist', bg: '#faf9fd', surface: '#ffffff', s2: '#f1eef8', ink: '#2c2838', muted: '#767089', line: '#e4dfef', accent: '#8a76b8' },
  dustyblue: { name: 'Dusty Blue',    bg: '#f7f9fb', surface: '#ffffff', s2: '#eaf0f5', ink: '#24303b', muted: '#6c7a87', line: '#dde5ec', accent: '#6f8fae' },
  emerald:   { name: 'Emerald',       bg: '#f6faf7', surface: '#ffffff', s2: '#e8f1eb', ink: '#1f2e26', muted: '#66776d', line: '#d9e6dd', accent: '#2f7a57' },
  burgundy:  { name: 'Burgundy',      bg: '#fcf7f7', surface: '#ffffff', s2: '#f4e8e9', ink: '#33202a', muted: '#7f6870', line: '#ead8db', accent: '#8c2f45' },
  champagne: { name: 'Champagne',     bg: '#fdfaf4', surface: '#ffffff', s2: '#f5eee0', ink: '#352d22', muted: '#83776a', line: '#ebe1cf', accent: '#a8874e' },
  mocha:     { name: 'Mocha',         bg: '#faf6f2', surface: '#ffffff', s2: '#f0e7df', ink: '#32261f', muted: '#7d6d62', line: '#e5d9ce', accent: '#7a5a46' },
  midnight:  { name: 'Midnight',      bg: '#16171c', surface: '#1f2027', s2: '#272831', ink: '#ecebe8', muted: '#9a98a2', line: '#33343e', accent: '#d4b26a' },
  forest:    { name: 'Forest Night',  bg: '#141a17', surface: '#1b2420', s2: '#232e29', ink: '#e8ece9', muted: '#97a39d', line: '#2f3b35', accent: '#9cc49f' }
};
function hexToRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgbToHex(r, g, b) { return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
function mix(a, b, t) { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
function lum(h) { const [r, g, b] = hexToRgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; }
const PALETTE_KEYS = [['accent', 'Buttons'], ['pop', 'Highlights'], ['bg', 'Background'], ['ink', 'Text']];
function currentPalette() {
  const th = S.setup.theme || {};
  if (th.preset === 'custom' && th.custom) return { ...th.custom };
  const t = THEMES[th.preset] || THEMES.wedstra;
  return { accent: th.accent || t.accent, pop: t.pop || th.accent || t.accent, bg: t.bg, ink: t.ink };
}
function customTheme(c) {
  const p = { ...{ accent: THEMES.wedstra.accent, pop: THEMES.wedstra.pop, bg: THEMES.wedstra.bg, ink: THEMES.wedstra.ink }, ...(c || {}) };
  const dark = lum(p.bg) < .2;
  return { name: 'My palette', bg: p.bg, surface: dark ? mix(p.bg, '#ffffff', .06) : '#ffffff', s2: mix(p.bg, p.ink, dark ? .1 : .05), ink: p.ink, muted: mix(p.ink, p.bg, .42), line: mix(p.bg, p.ink, dark ? .18 : .11), accent: p.accent, pop: p.pop };
}
function setPalette(key, val) {
  const th = S.setup.theme, p = currentPalette();
  p[key] = val; th.custom = p; th.preset = 'custom'; th.accent = '';
  applyTheme();
}
function paletteHtml(chg, useAttr) {
  const th = S.setup.theme, p = currentPalette(), on = th.preset === 'custom';
  return `<div class="palette ${on ? 'on' : ''}"><div class="row" style="justify-content:space-between;margin-bottom:10px"><div><b>Create a custom palette</b><div class="small muted" style="margin-top:2px">Choose your own button, highlight, background and text colors.</div></div>${on ? '<span class="pill accent">In use</span>' : th.custom ? `<button class="btn sm" ${useAttr}>Use my palette</button>` : ''}</div><div class="palette-grid">${PALETTE_KEYS.map(([k, l]) => `<label class="palette-sw"><input type="color" value="${p[k]}" data-chg="${chg}" data-key="${k}"><span>${l}</span></label>`).join('')}</div></div>`;
}
function applyTheme() {
  const t = S.setup.theme?.preset === 'custom' ? customTheme(S.setup.theme.custom) : (THEMES[S.setup.theme?.preset] || THEMES.wedstra);
  const accent = S.setup.theme?.accent || t.accent;
  const dark = lum(t.bg) < .2;
  const r = document.documentElement.style;
  r.setProperty('--bg', t.bg); r.setProperty('--surface', t.surface); r.setProperty('--surface-2', t.s2);
  r.setProperty('--ink', t.ink); r.setProperty('--muted', t.muted); r.setProperty('--line', t.line);
  r.setProperty('--accent', accent);
  r.setProperty('--pop', t.pop || accent);
  document.documentElement.dataset.dark = dark ? '1' : '';
  r.setProperty('--accent-ink', lum(accent) > .45 ? '#1c1a17' : '#ffffff');
  r.setProperty('--accent-soft', dark ? mix(t.surface, accent, .22) : mix('#ffffff', accent, .16));
  r.setProperty('--accent-strong', dark ? mix(accent, '#ffffff', .2) : mix(accent, '#000000', .25));
  const darkVars = { '--good-soft': '#1f3a2a', '--warn-soft': '#3d3220', '--bad-soft': '#3f2421', '--good-ink': '#8fd3a6', '--warn-ink': '#f0c27a', '--bad-ink': '#f2a59c', '--good': '#6cc28a', '--warn': '#e0a84a', '--bad': '#ec7a6e' };
  Object.entries(darkVars).forEach(([k, v]) => dark ? r.setProperty(k, v) : r.removeProperty(k));
  applyCustomFonts();
  r.setProperty('--serif', headingFont());
  r.setProperty('--sans', bodyFont());
}
// ---------- fonts ----------
const FONT_OPTIONS = {
  ultra: { label: 'Ultra (brand display)', stack: "'Ultra','Rockwell Extra Bold',Rockwell,Georgia,serif" },
  slabo: { label: 'Slabo 27px (brand body)', stack: "'Slabo 27px',Rockwell,Georgia,serif" },
  georgia: { label: 'Georgia (classic serif)', stack: "Georgia,'Times New Roman',serif" },
  times: { label: 'Times (formal serif)', stack: "'Times New Roman',Times,serif" },
  garamond: { label: 'Garamond (elegant serif)', stack: "Garamond,'Palatino Linotype','Book Antiqua',Palatino,serif" },
  palatino: { label: 'Palatino (soft serif)', stack: "'Palatino Linotype',Palatino,'Book Antiqua',Georgia,serif" },
  helvetica: { label: 'Helvetica / Arial (clean sans)', stack: "'Helvetica Neue',Helvetica,Arial,sans-serif" },
  verdana: { label: 'Verdana (friendly sans)', stack: "Verdana,'Segoe UI',sans-serif" },
  trebuchet: { label: 'Trebuchet (rounded sans)', stack: "'Trebuchet MS',Verdana,sans-serif" }
};
const DEFAULT_FONTS = { heading: 'ultra', body: 'slabo' };
function fontStack(key) {
  if (key && key.indexOf('custom:') === 0) { const id = key.slice(7); const cf = (S.setup.customFonts || []).find(f => f.id === id); return cf ? `'wuf-${id}',Georgia,serif` : FONT_OPTIONS.ultra.stack; }
  return (FONT_OPTIONS[key] || FONT_OPTIONS.ultra).stack;
}
function headingFont() { return fontStack((S.setup.fonts || DEFAULT_FONTS).heading || 'ultra'); }
function bodyFont() { return fontStack((S.setup.fonts || DEFAULT_FONTS).body || 'slabo'); }
// built-in + uploaded fonts, for the Settings pickers
function fontChoices() { return Object.entries(FONT_OPTIONS).map(([k, f]) => [k, f.label]).concat((S.setup.customFonts || []).map(f => ['custom:' + f.id, f.name + ' (yours)'])); }
function applyCustomFonts() {
  const faces = (S.setup.customFonts || []).map(f => `@font-face{font-family:'wuf-${f.id}';src:url('${f.dataUrl}');font-display:swap}`).join('');
  let el = document.getElementById('wuf-faces');
  if (faces) { if (!el) { el = document.createElement('style'); el.id = 'wuf-faces'; document.head.appendChild(el); } el.textContent = faces; }
  else if (el) { el.textContent = ''; }
}

// ---------- state + storage ----------
let S = null;
const blankState = () => ({
  version: 1,
  setup: { done: false, ownerEmail: '', partner1: '', partner2: '', weddingDate: '', ceremonyTime: '', venue: '', city: '', budget: 0, guestTarget: 0, currency: '₱', logo: '', monogram: '', theme: { preset: 'wedstra', accent: '' }, fonts: { heading: 'ultra', body: 'slabo' }, customFonts: [], rsvpLink: '', inviteTemplate: '' },
  people: [], tasks: [],
  budget: { categories: [], items: [], savings: [] },
  suppliers: [], guests: [], entourage: [], timeline: [], questions: [], music: [], checklists: [],
  roles: [], duties: [], instructions: [], photos: [], flowers: [], hmua: [], boards: [], campaigns: [], crewMenu: [],
  gifts: [], registry: [],
  ceremony: { type: '', steps: [] },
  crm: { contacts: [], messages: [], templates: [], lastSync: '' },
  email: { method: 'connected', signature: '' },
  details: { locations: [], theme: '', motif: '', hashtag: '', prefs: [], rooms: [] },
  seating: { tables: [] },
  venues: { location: '', kind: 'wedding venue', shortlist: [] },
  ui: { tourDone: false, filters: {} },
  sync: { room: '', rev: 0, cols: {}, pushedCols: {}, joinedRoom: '' },
  meta: { created: new Date().toISOString(), updated: null }
});
// ---------- live sync (two devices on one code) ----------
// Each top-level section carries a "last changed" timestamp so two people editing
// different sections (e.g. budget vs guests) both keep their work. Same-section
// simultaneous edits resolve by newest.
const SYNC_KEYS = ['setup', 'people', 'tasks', 'budget', 'suppliers', 'guests', 'entourage', 'timeline', 'questions', 'music', 'checklists', 'roles', 'duties', 'instructions', 'photos', 'flowers', 'hmua', 'boards', 'campaigns', 'crewMenu', 'gifts', 'registry', 'ceremony', 'details', 'seating', 'venues', 'crm', 'email'];
function hashStr(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
let _lastColHash = {};
function stampCols() {
  if (!S || !S.sync) return;
  S.sync.cols = S.sync.cols || {};
  for (const k of SYNC_KEYS) {
    const h = hashStr(JSON.stringify(S[k] === undefined ? null : S[k]));
    if (_lastColHash[k] === undefined) { _lastColHash[k] = h; }            // first sight: baseline only, no timestamp
    else if (_lastColHash[k] !== h) { _lastColHash[k] = h; S.sync.cols[k] = Date.now(); } // real change: stamp it
  }
}
let saveTimer = null;
function save() {
  S.meta.updated = new Date().toISOString();
  stampCols();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try {
      if (IS_APP) await window.vow.saveData(S);
      else localStorage.setItem('wedstra-data', JSON.stringify(S));
    } catch (e) { toast('Could not save. Is your disk full?'); }
  }, 250);
}
async function loadState() {
  let d = null;
  try { d = IS_APP ? await window.vow.loadData() : JSON.parse(localStorage.getItem('wedstra-data') || localStorage.getItem('vowzy-data') || localStorage.getItem('vowsync-data') || 'null'); } catch (e) { d = null; }
  S = migrate(d);
}
function migrate(d) {
  const b = blankState();
  if (!d || typeof d !== 'object') return b;
  const out = { ...b, ...d };
  out.setup = { ...b.setup, ...(d.setup || {}), theme: { ...b.setup.theme, ...((d.setup || {}).theme || {}) }, fonts: { ...b.setup.fonts, ...((d.setup || {}).fonts || {}) } };
  if (!Array.isArray(out.setup.customFonts)) out.setup.customFonts = [];
  out.budget = { ...b.budget, ...(d.budget || {}) };
  out.seating = { ...b.seating, ...(d.seating || {}) };
  out.venues = { ...b.venues, ...(d.venues || {}) };
  out.ui = { ...b.ui, ...(d.ui || {}), filters: { ...((d.ui || {}).filters || {}) } };
  out.sync = { room: '', rev: 0, cols: {}, pushedCols: {}, joinedRoom: '', ...(d.sync || {}) }; out.sync.cols = out.sync.cols || {}; out.sync.pushedCols = out.sync.pushedCols || {};
  for (const k of ['people', 'tasks', 'suppliers', 'guests', 'entourage', 'timeline', 'questions', 'music', 'checklists', 'roles', 'duties', 'instructions', 'photos', 'flowers', 'hmua', 'boards', 'campaigns', 'crewMenu', 'gifts', 'registry']) if (!Array.isArray(out[k])) out[k] = [];
  out.ceremony = { type: '', steps: [], ...(d.ceremony || {}) }; if (!Array.isArray(out.ceremony.steps)) out.ceremony.steps = [];
  if (!out.crewMenu.length) out.crewMenu = [['Tapsilog', 'B'], ['Longsilog', 'B'], ['Pandesal & egg', 'B'], ['Chicken', 'L'], ['Pork', 'L'], ['Beef', 'L'], ['Vegetarian', 'L'], ['Chicken', 'D'], ['Pork', 'D'], ['Beef', 'D'], ['Vegetarian', 'D']].map((x, i) => ({ id: 'dish' + (i + 1), name: x[0], meal: x[1] }));
  out.crewMenu.forEach(d => { if (!d.meal) d.meal = 'L'; });
  out.details = { ...b.details, ...(d.details || {}) };
  out.crm = { ...b.crm, ...(d.crm || {}) }; for (const k of ['contacts', 'messages', 'templates']) if (!Array.isArray(out.crm[k])) out.crm[k] = [];
  out.email = { ...b.email, ...(d.email || {}) }; out.email.method = 'connected';
  if (!Array.isArray(out.boards)) out.boards = [];
  for (const k of ['locations', 'prefs', 'rooms']) if (!Array.isArray(out.details[k])) out.details[k] = [];
  // older entourage rows were pairs {group, male, female} -> one row per person
  if (out.entourage.some(e => 'group' in e)) {
    const rows = []; let n = 1;
    out.entourage.slice().sort((a, c) => (a.order || 0) - (c.order || 0)).forEach(e => {
      if (!('group' in e)) { rows.push({ ...e, order: n++ }); return; }
      const base = { role: e.group || '', proxy: e.proxy || '', notes: e.notes || '', duty: '', contact: '', mealB: false, mealL: false, mealD: false, room: '' };
      const names = [[e.male, 'Groom'], [e.female, 'Bride']].filter(x => x[0]);
      (names.length ? names : [['', '']]).forEach(([nm, side]) => String(nm).split(/\n|,/).map(x => x.trim()).filter((x, i, a) => x || a.length === 1).forEach(name => rows.push({ id: uid('e'), name, side, ...base, order: n++ })));
    });
    out.entourage = rows;
  }
  return out;
}

// ---------- small UI helpers ----------
function toast(msg, ms = 2600) {
  $$('.toast').forEach(x => x.remove());
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), ms);
}
function openModal(html, { wide = false, onMount, blocking = false } = {}) {
  const ov = $('#overlay');
  ov.innerHTML = `<div class="modal-bg" ${blocking ? 'data-blocking="1"' : ''}><div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${html}</div></div>`;
  const bg = ov.firstElementChild;
  if (!blocking) bg.addEventListener('mousedown', (e) => { if (e.target === bg) closeModal(); });
  const first = bg.querySelector('input:not([type=hidden]):not([type=checkbox]),select,textarea');
  if (first) setTimeout(() => first.focus(), 30);
  onMount && onMount(bg);
  return bg;
}
function closeModal() { $('#overlay').innerHTML = ''; }
function confirmBox(title, message, okLabel = 'Yes, continue', danger = true) {
  return new Promise(res => {
    const m = openModal(`<div class="modal-head"><h2>${esc(title)}</h2></div><div class="modal-body"><p style="margin:0;line-height:1.55">${message}</p></div>
      <div class="modal-foot"><button class="btn" data-no>Cancel</button><button class="btn ${danger ? 'danger' : 'primary'}" data-yes>${esc(okLabel)}</button></div>`);
    m.querySelector('[data-no]').onclick = () => { closeModal(); res(false); };
    m.querySelector('[data-yes]').onclick = () => { closeModal(); res(true); };
  });
}
// read a form built with name="" fields into an object
function readForm(root) {
  const o = {};
  $$('[name]', root).forEach(el => {
    if (el.type === 'checkbox') o[el.name] = el.checked;
    else if (el.type === 'number') o[el.name] = el.value === '' ? '' : num(el.value);
    else o[el.name] = el.value.trim();
  });
  return o;
}
const opt = (list, cur) => list.map(v => { const [val, lab] = Array.isArray(v) ? v : [v, v]; return `<option value="${esc(val)}" ${String(val) === String(cur ?? '') ? 'selected' : ''}>${esc(lab)}</option>`; }).join('');
const personName = (id) => (S.people.find(p => p.id === id) || {}).name || '';
const personOptions = (cur, blank = 'Unassigned') => `<option value="">${blank}</option>` + S.people.map(p => `<option value="${p.id}" ${p.id === cur ? 'selected' : ''}>${esc(p.name)}${p.role ? ' · ' + esc(p.role) : ''}</option>`).join('');
const coupleNames = () => [S.setup.partner1, S.setup.partner2].filter(Boolean).join(' & ') || 'Our Wedding';
const monogram = () => S.setup.monogram || ((S.setup.partner1 || 'A')[0] + '&' + (S.setup.partner2 || 'B')[0]).toUpperCase();
const logoHtml = () => S.setup.logo ? `<img src="${S.setup.logo}" alt="">` : esc(monogram());
function readImageFile(file, size = 512) {
  return new Promise((res, rej) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas'); const sc = Math.min(1, size / Math.max(img.width, img.height));
        c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
        const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', .9));
      };
      img.onerror = rej; img.src = reader.result;
    };
    reader.onerror = rej; reader.readAsDataURL(file);
  });
}
function pickFile(accept) {
  return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.onchange = () => res(i.files[0] || null); i.click(); });
}
function openExternal(url) { if (IS_APP) window.vow.openExternal(url); else window.open(url, '_blank', 'noopener'); }
async function copyText(t) { try { await navigator.clipboard.writeText(t); toast('Copied to clipboard'); } catch (e) { toast('Could not copy'); } }
