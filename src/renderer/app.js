// Wedstra app shell: navigation, events, actions
/* global S, save, loadState, applyTheme, esc, ic, $, $$, uid, num, todayISO, addDays, daysUntil, openModal, closeModal, confirmBox, readForm, toast, ACTIONS, CHANGES, ENTERS, IS_APP, VOW_CONFIG, coupleNames, logoHtml, fmtDate, overdueTasks, migrate, blankState, readImageFile, pickFile, copyText, openExternal, seedFromTemplates, MASTER_TASKS, BUDGET_SPLIT, CHECKLIST_TEMPLATES, rsvpCode, inviteMessage, guestForm, taskForm, peopleModal, itemForm, supplierForm, payRow, questionForm, venueForm, viewDashboard, viewTasks, viewBudget, viewSuppliers, viewQuestions, viewGuests, viewEntourage, viewTimeline, viewChecklists, viewMusic, viewVenues, viewStudio, viewSeating, mountSeating, viewPrint, viewSettings, bannersHtml, showWizard, startTour, refreshLicense, activateModal, LICENSE, UPDATE, APPINFO, setFilter, supplierPaid, XLSX, SEAT, MUSIC_TYPES */

const NAV = [
  { group: 'Plan' },
  { id: 'dashboard', label: 'Home', icon: 'home', view: () => viewDashboard() },
  { id: 'tasks', label: 'To-do list', icon: 'check', view: () => viewTasks(), badge: () => overdueTasks().length },
  { id: 'budget', label: 'Budget', icon: 'wallet', view: () => viewBudget() },
  { id: 'gifts', label: 'Gifts & Souvenirs', icon: 'heart', view: () => viewGifts() },
  { id: 'suppliers', label: 'Supplier Search', icon: 'search', view: () => viewSuppliers() },
  { id: 'questions', label: 'Supplier questions', icon: 'chat', view: () => viewQuestions(), hidden: true },
  { id: 'outreach', label: 'Outreach & campaigns', icon: 'chat', view: () => viewComms(), badge: () => unreadCount() + followUpsDue().length },
  { id: 'boards', label: 'Moodboards', icon: 'image', view: () => viewBoards(), mount: () => mountBoards() },
  { id: 'venues', label: 'Find places', icon: 'pin', view: () => viewVenues() },
  { group: 'Suppliers' },
  { id: 'booked', label: 'Booked suppliers', icon: 'store', view: () => viewBooked() },
  { group: 'People' },
  { id: 'guests', label: 'Guest list', icon: 'users', view: () => viewGuests() },
  { id: 'seating', label: 'Seat planner', icon: 'seat', view: () => viewSeating(), mount: () => mountSeating() },
  { id: 'entourage', label: 'Entourage & roles', icon: 'crown', view: () => viewEntourage() },
  { group: 'The Big Day' },
  { id: 'details', label: 'Wedding day details', icon: 'info', view: () => viewDetails() },
  { id: 'timeline', label: 'Day-of timeline', icon: 'clock', view: () => viewTimeline() },
  { id: 'ceremony', label: 'Ceremony program', icon: 'crown', view: () => viewCeremony() },
  { id: 'checklists', label: 'Packing lists & kits', icon: 'list', view: () => viewChecklists() },
  { id: 'music', label: 'Music & program', icon: 'music', view: () => viewMusic() },
  { id: 'print', label: 'Print OTD packets', icon: 'printer', view: () => viewPrint() },
  { group: 'Extras' },
  { id: 'studio', label: 'Website & Invites', icon: 'sparkle', view: () => viewStudio(), lock: () => !(LICENSE.state === 'active' && (LICENSE.edition === 'premium' || LICENSE.edition === 'owner')) },
  { id: 'settings', label: 'Settings', icon: 'gear', view: () => viewSettings() },
  { id: 'owner', label: 'Owner Studio', icon: 'lock', view: () => viewOwner(), hidden: () => !isOwner() }
];
let PAGE = 'dashboard';

function go(page) { PAGE = page; $('#content').scrollTop = 0; render(); }
function renderSidebar() {
  const st = S.setup;
  const d = daysUntil(st.weddingDate);
  $('#sidebar').innerHTML = `
    <div class="brand"><div class="brand-logo">${logoHtml()}</div><div style="min-width:0"><div class="brand-names">${esc(coupleNames())}</div><div class="brand-date">${st.weddingDate ? fmtDate(st.weddingDate) + (d >= 0 ? ` · ${d} days` : '') : 'Date not set'}</div></div></div>
    <nav class="nav">${NAV.map(n => n.group ? `<div class="nav-group">${n.group}</div>` : (typeof n.hidden === 'function' ? n.hidden() : n.hidden) ? '' : `<button data-nav="${n.id}" class="${PAGE === n.id || (PAGE === 'questions' && n.id === 'suppliers') ? 'active' : ''}">${ic(n.icon)}<span>${n.label}</span>${n.badge && n.badge() ? `<span class="badge">${n.badge()}</span>` : ''}${n.lock && n.lock() ? '<span class="lock">PRO</span>' : ''}</button>`).join('')}</nav>
    <div class="side-foot"><button class="btn sm" data-act="exportFile" data-tour="export" style="justify-content:center">${ic('download')} Export wedding file</button><div class="side-brand"><img class="wordmark dark" src="assets/wedstra-wordmark.svg" alt="Wedstra"><img class="wordmark light" src="assets/wedstra-wordmark-light.svg" alt="Wedstra"><div class="tiny muted">by ${esc(VOW_CONFIG.maker)}</div></div></div>`;
}
function render() {
  if (!S) return;
  const active = document.activeElement;
  const keep = active && active.dataset && active.dataset.chg === 'filterText' ? { key: active.dataset.key, pos: active.selectionStart } : null;
  renderSidebar();
  $('#banners').innerHTML = bannersHtml();
  const page = NAV.find(n => n.id === PAGE) || NAV[1];
  $('#content').innerHTML = page.view();
  page.mount && page.mount();
  if (keep) { const el = $(`[data-chg="filterText"][data-key="${keep.key}"]`); if (el) { el.focus(); el.setSelectionRange(keep.pos, keep.pos); } }
}

// ---------------- event delegation ----------------
document.addEventListener('click', (e) => {
  const nav = e.target.closest('[data-nav]');
  if (nav) { go(nav.dataset.nav); return; }
  const a = e.target.closest('[data-act]');
  if (!a || a.disabled) return;
  const fn = ACTIONS[a.dataset.act];
  if (fn) { if (a.tagName === 'A') e.preventDefault(); fn(a, e); }
});
let textTimer = null;
document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset && el.dataset.chg === 'filterText') { clearTimeout(textTimer); textTimer = setTimeout(() => CHANGES.filterText(el), 220); }
});
document.addEventListener('change', (e) => {
  const el = e.target; if (!el.dataset || !el.dataset.chg || el.dataset.chg === 'filterText') return;
  const fn = CHANGES[el.dataset.chg]; fn && fn(el, e);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('#overlay .modal-bg:not([data-blocking])')) closeModal();
  const el = e.target;
  if (e.key === 'Enter' && el.dataset && el.dataset.enter) { e.preventDefault(); ENTERS[el.dataset.enter] && ENTERS[el.dataset.enter](el); }
  if (e.key === 'Enter' && el.id === 'newPerson') ACTIONS.addPerson();
  if (e.key === 'Enter' && (el.id === 'vLoc')) ACTIONS.venueSearch();
});

const byId = (arr, id) => arr.find(x => x.id === id);
const modalForm = () => $('#overlay .modal-body');

// ---------------- generic ----------------
Object.assign(ACTIONS, {
  go: (el) => go(el.dataset.page),
  closeModal: () => closeModal(),
  closeModalRender: () => { closeModal(); render(); },
  filter: (el) => setFilter(el.dataset.key, el.dataset.val),
  help: (el) => openModal(`<div class="modal-head"><h2>How this works</h2><button class="icon-btn" data-act="closeModal">${ic('x')}</button></div><div class="modal-body"><p style="line-height:1.6;margin:0">${esc(el.dataset.text)}</p></div><div class="modal-foot"><button class="btn primary" data-act="closeModal">Got it</button></div>`),
  openLink: (el) => openExternal(el.dataset.url)
});
Object.assign(CHANGES, {
  filterText: (el) => setFilter(el.dataset.key, el.value),
  filterSel: (el) => setFilter(el.dataset.key, el.value)
});

// ---------------- tasks ----------------
Object.assign(ACTIONS, {
  addTask: () => openModal(taskForm({ assignee: fvalSafe('t_who') })),
  editTask: (el) => openModal(taskForm(byId(S.tasks, el.dataset.id))),
  saveTask: (el) => {
    const f = readForm(modalForm());
    if (!f.title) return toast('Please describe the to-do');
    const t = el.dataset.id ? byId(S.tasks, el.dataset.id) : null;
    if (t) Object.assign(t, f); else S.tasks.push({ id: uid('t'), createdAt: todayISO(), ...f });
    if (f.status === 'Done' && t && !t.doneAt) t.doneAt = todayISO();
    save(); closeModal(); render(); toast(t ? 'To-do updated' : 'To-do added');
  },
  delTask: async (el) => { const t = byId(S.tasks, el.dataset.id); if (await confirmBox('Delete this to-do?', esc(t.title), 'Delete')) { S.tasks = S.tasks.filter(x => x !== t); save(); render(); } },
  clearTaskFilters: () => { ['t_q', 't_who', 't_cat', 't_when'].forEach(k => delete S.ui.filters[k]); S.ui.filters.t_status = 'open'; save(); render(); },
  catchUpGo: () => { S.ui.filters.t_when = 'nodate'; S.ui.filters.t_status = 'open'; delete S.ui.filters.t_who; go('tasks'); },
  catchUpHide: () => { S.ui.catchUp = 0; save(); render(); },
  loadMasterTasks: () => { seedFromTemplates(); save(); render(); toast('Expert checklist added'); },
  managePeople: () => peopleModal(),
  addPerson: () => { const i = $('#newPerson'); const n = i && i.value.trim(); if (!n) return; S.people.push({ id: uid('p'), name: n, role: '' }); save(); peopleModal(); },
  delPerson: async (el) => {
    const p = byId(S.people, el.dataset.id); const n = S.tasks.filter(t => t.assignee === p.id).length;
    closeModal();
    if (await confirmBox('Remove ' + p.name + '?', n ? `${n} to-do${n > 1 ? 's' : ''} assigned to them will become unassigned.` : 'They will be removed from the team list.', 'Remove')) {
      S.people = S.people.filter(x => x !== p); S.tasks.forEach(t => { if (t.assignee === p.id) t.assignee = ''; }); save();
    }
    peopleModal();
  }
});
const fvalSafe = (k) => { const v = S.ui.filters[k]; return v && v !== '__none' ? v : ''; };
Object.assign(CHANGES, {
  taskDone: (el) => { const t = byId(S.tasks, el.dataset.id); t.status = el.checked ? 'Done' : 'Not Started'; t.doneAt = el.checked ? todayISO() : ''; save(); if (el.checked) toast('Nice! One less thing to worry about ✓'); render(); },
  taskField: (el) => { const t = byId(S.tasks, el.dataset.id); t[el.dataset.field] = el.value; if (el.dataset.field === 'status' && el.value === 'Done') t.doneAt = todayISO(); save(); render(); },
  personField: (el) => { const p = byId(S.people, el.dataset.id); p[el.dataset.field] = el.value.trim(); save(); }
});

// ---------------- budget ----------------
Object.assign(ACTIONS, {
  addCategory: async () => {
    openModal(`<div class="modal-head"><h2>New budget category</h2></div><div class="modal-body grid g2"><label class="field">Name<input type="text" name="name" placeholder="e.g., Honeymoon"></label><label class="field">Budget<input type="number" name="expected"></label></div><div class="modal-foot"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="saveCategory">Add</button></div>`);
  },
  saveCategory: () => { const f = readForm(modalForm()); if (!f.name) return; S.budget.categories.push({ id: uid('c'), name: f.name, expected: num(f.expected) }); save(); closeModal(); render(); },
  renameCategory: (el) => {
    const c = byId(S.budget.categories, el.dataset.id);
    openModal(`<div class="modal-head"><h2>Rename category</h2></div><div class="modal-body"><label class="field">Name<input type="text" name="name" value="${esc(c.name)}"></label></div><div class="modal-foot"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="saveRename" data-id="${c.id}">Save</button></div>`);
  },
  saveRename: (el) => { const c = byId(S.budget.categories, el.dataset.id); const f = readForm(modalForm()); if (f.name) c.name = f.name; save(); closeModal(); render(); },
  delCategory: async (el) => {
    const c = byId(S.budget.categories, el.dataset.id); const n = S.budget.items.filter(i => i.catId === c.id).length;
    if (!(await confirmBox('Delete “' + c.name + '”?', n ? `This also deletes its ${n} expense${n > 1 ? 's' : ''}.` : 'This category has no expenses.', 'Delete'))) return;
    S.budget.categories = S.budget.categories.filter(x => x !== c); S.budget.items = S.budget.items.filter(i => i.catId !== c.id); save(); render();
  },
  addItem: (el) => { if (!S.budget.categories.length) return toast('Add a category first'); openModal(itemForm({}, el.dataset.cat || S.budget.categories[0].id)); },
  editItem: (el) => openModal(itemForm(byId(S.budget.items, el.dataset.id))),
  saveItem: (el) => {
    const f = readForm(modalForm()); if (!f.name) return toast('Please name the expense');
    if ((f.newCat || '').trim()) { let c = S.budget.categories.find(x => x.name.toLowerCase() === f.newCat.trim().toLowerCase()); if (!c) { c = { id: uid('c'), name: f.newCat.trim(), expected: 0 }; S.budget.categories.push(c); } f.catId = c.id; }
    delete f.newCat;
    const i = el.dataset.id ? byId(S.budget.items, el.dataset.id) : null;
    if (i) Object.assign(i, f); else S.budget.items.push({ id: uid('b'), ...f });
    save(); closeModal(); render();
  },
  delItem: async (el) => { const i = byId(S.budget.items, el.dataset.id); if (await confirmBox('Delete “' + i.name + '”?', 'This removes it from your budget.', 'Delete')) { S.budget.items = S.budget.items.filter(x => x !== i); save(); render(); } },
  loadBudgetSplit: () => { seedFromTemplates({ withTasks: false }); save(); render(); },
  addSaving: () => openModal(`<div class="modal-head"><h2>Add savings</h2></div><div class="modal-body grid g2"><label class="field">Date<input type="date" name="date" value="${todayISO()}"></label><label class="field">Amount<input type="number" name="amount"></label><label class="field">Where<input type="text" name="source" placeholder="e.g., BPI, GCash, cash"></label><label class="field">Note<input type="text" name="note"></label></div><div class="modal-foot"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="saveSaving">Add</button></div>`),
  saveSaving: () => { const f = readForm(modalForm()); if (!num(f.amount)) return toast('Enter an amount'); S.budget.savings.push({ id: uid('s'), ...f }); save(); closeModal(); render(); },
  delSaving: (el) => { S.budget.savings = S.budget.savings.filter(s => s.id !== el.dataset.id); save(); render(); },
  markItemPaid: (el) => { const i = byId(S.budget.items, el.dataset.id); i.fullyPaid = true; save(); render(); toast('Marked as paid'); }
});
Object.assign(CHANGES, { catBudget: (el) => { byId(S.budget.categories, el.dataset.id).expected = num(el.value); save(); render(); } });

// ---------------- suppliers ----------------
function guessCat(type) {
  const map = { 'Venue': 'Venue', 'Catering': 'Food', 'Cake': 'Food', 'Food': 'Food', 'Coffee': 'Food', 'Photo': 'Photo', 'Hair': 'Attire', 'Attire': 'Attire', 'Rings': 'Rings', 'Flowers': 'Decor', 'Lights': 'Music', 'Band': 'Music', 'Host': 'Music', 'Fireworks': 'Music', 'Photobooth': 'Booths', 'Video Guestbook': 'Booths', 'Live Painter': 'Booths', 'Invitations': 'Stationery', 'Souvenirs': 'Gifts', 'Transportation': 'Accommodation', 'Accommodation': 'Accommodation', 'Church': 'Legal', 'Coordinator': 'Venue' };
  const key = Object.keys(map).find(k => type.startsWith(k)); if (!key) return '';
  const c = S.budget.categories.find(c => c.name.toLowerCase().includes(map[key].toLowerCase())); return c ? c.id : '';
}
Object.assign(ACTIONS, {
  addSupplier: () => { const m = openModal(supplierForm({ _catGuess: guessCat('Venue') }), { wide: true }); hookSupplierForm(m); },
  editSupplier: (el) => { const m = openModal(supplierForm(byId(S.suppliers, el.dataset.id)), { wide: true }); hookSupplierForm(m); },
  addPayRow: () => { $('#payRows').insertAdjacentHTML('beforeend', payRow({ label: 'Payment', due: '', amount: '', paid: false })); },
  delPayRow: (el) => { el.closest('.pay-row').remove(); updatePayCheck(); },
  saveSupplier: (el) => {
    const root = $('#supForm'); const f = readForm(root);
    if (!f.name) return toast('Please enter the supplier name');
    const payments = $$('.pay-row', root).map(r => ({ label: $('.p-label', r).value.trim(), due: $('.p-due', r).value, amount: num($('.p-amt', r).value), paid: $('.p-paid', r).checked })).filter(p => p.label || p.amount);
    const catId = f.catId; delete f.catId;
    let s = el.dataset.id ? byId(S.suppliers, el.dataset.id) : null;
    if (s) Object.assign(s, f, { payments }); else { s = { id: uid('v'), ...f, payments }; S.suppliers.push(s); }
    const item = S.budget.items.find(i => i.supplierId === s.id);
    if (catId) { if (item) { item.catId = catId; item.name = s.name; } else S.budget.items.push({ id: uid('b'), catId, name: s.name, supplierId: s.id, estimate: num(s.price) }); }
    else if (item) S.budget.items = S.budget.items.filter(i => i !== item);
    save(); closeModal(); render(); toast('Supplier saved' + (catId ? ' and added to your budget' : ''));
  },
  delSupplier: async (el) => {
    const s = byId(S.suppliers, el.dataset.id);
    if (!(await confirmBox('Delete ' + (s.name || 'this supplier') + '?', 'Its linked budget line and payment schedule are removed too.', 'Delete'))) return;
    S.suppliers = S.suppliers.filter(x => x !== s); S.budget.items = S.budget.items.filter(i => i.supplierId !== s.id); save(); render();
  },
  markPaid: (el) => { const s = byId(S.suppliers, el.dataset.id); s.payments[+el.dataset.idx].paid = true; save(); render(); toast('Payment marked as paid ✓'); },
  addQuestion: () => openModal(questionForm()),
  editQuestion: (el) => openModal(questionForm(byId(S.questions, el.dataset.id))),
  saveQuestion: (el) => { const f = readForm(modalForm()); if (!f.question) return; const x = el.dataset.id ? byId(S.questions, el.dataset.id) : null; if (x) Object.assign(x, f); else S.questions.push({ id: uid('q'), ...f }); save(); closeModal(); render(); },
  delQuestion: (el) => { S.questions = S.questions.filter(x => x.id !== el.dataset.id); save(); render(); }
});
function updatePayCheck() {
  const price = num(($('#supPrice') || {}).value); const total = $$('.p-amt').reduce((t, i) => t + num(i.value), 0); const msg = $('#payCheck'); if (!msg) return;
  msg.innerHTML = price ? (Math.round(total) === Math.round(price) ? '<span style="color:var(--good)">✓ Payments add up to the total price</span>' : `Payments total ${(S.setup.currency || '')}${Math.round(total).toLocaleString()} - ${total < price ? 'short by' : 'over by'} ${(S.setup.currency || '')}${Math.abs(Math.round(price - total)).toLocaleString()}`) : '';
}
function hookSupplierForm(m) {
  m.addEventListener('input', (e) => { if (e.target.matches('.p-amt,#supPrice')) updatePayCheck(); });
  m.addEventListener('change', (e) => { if (e.target.name === 'type' && !$('[name=catId]', m).value) $('[name=catId]', m).value = guessCat(e.target.value); });
  updatePayCheck();
}
Object.assign(CHANGES, { supStatus: (el) => { byId(S.suppliers, el.dataset.id).status = el.value; save(); render(); } });
Object.assign(ACTIONS, {
  supView: (el) => setFilter('s_view', el.dataset.v),
  bkTab: (el) => setFilter('bkTab', el.dataset.v),
  bookSupplier: (el) => { byId(S.suppliers, el.dataset.id).status = 'Booked'; save(); render(); toast('Moved to your booked suppliers'); },
  addDish: () => { const i = $('#newDish'); const v = (i && i.value || '').trim(); if (!v) return; const meal = ($('#newDishMeal') || {}).value || 'L'; S.crewMenu.push({ id: uid('dish'), name: v, meal }); save(); render(); },
  delDish: (el) => { S.crewMenu = S.crewMenu.filter(d => d.id !== el.dataset.id); syncCrewBudget(); save(); render(); },
  shareCrewForm: async () => {
    const booked = S.suppliers.filter(s => s.status === 'Booked');
    if (!booked.length) { toast('Add a booked supplier first'); return; }
    await saveOrShow(await buildCrewFormHtml(S), slug(coupleNames()) + '-crew-meal-form.html', 'Crew meal form');
  }
});
ENTERS.addDish = () => ACTIONS.addDish();
// ---- Gifts & Souvenirs, registry, ceremony program ----
function syncGiftBudget() {
  const live = S.gifts.filter(g => g.status !== 'cancelled');
  const ids = new Set(live.map(g => g.id));
  S.budget.items = S.budget.items.filter(i => !i.giftId || ids.has(i.giftId));
  if (!live.length) return;
  let cat = S.budget.categories.find(c => /gift|souvenir|giveaway/i.test(c.name));
  if (!cat) { cat = { id: uid('c'), name: 'Gifts & Souvenirs', expected: 0 }; S.budget.categories.push(cat); }
  live.forEach(g => {
    const amt = num(g.price) * (num(g.qty) || 1);
    const nm = (g.name || 'Gift') + (g.recipient ? ' (' + g.recipient + ')' : '');
    let item = S.budget.items.find(i => i.giftId === g.id);
    if (!item) { item = { id: uid('b'), giftId: g.id }; S.budget.items.push(item); }
    item.catId = cat.id; item.name = nm; item.estimate = amt; item.actual = g.status === 'expense' ? amt : 0;
  });
}
Object.assign(ACTIONS, {
  giftTab: (el) => setFilter('giftTab', el.dataset.v),
  addGift: () => { S.gifts.push({ id: uid('g'), name: '', recipient: '', qty: 1, price: '', status: 'budget', notes: '' }); save(); render(); },
  delGift: (el) => { S.gifts = S.gifts.filter(g => g.id !== el.dataset.id); syncGiftBudget(); save(); render(); },
  addReg: () => { S.registry.push({ id: uid('rg'), name: '', price: '', link: '', note: '', reserved: false }); save(); render(); },
  delReg: (el) => { S.registry = S.registry.filter(r => r.id !== el.dataset.id); save(); render(); },
  saveRegistry: async () => { await saveOrShow(buildRegistryPage(coupleNames(), S.registry, S.setup.currency, { head: headingFont(), body: bodyFont(), accent: currentPalette().accent }), slug(coupleNames()) + '-gift-registry.html', 'Gift registry'); },
  loadCeremony: () => { const t = S.ceremony.type; if (!t) { toast('Choose a wedding type first'); return; } if (S.ceremony.steps.length && !confirm('Replace the current program with the suggested order?')) return; S.ceremony.steps = CEREMONY_FORMATS[t].map(x => ({ id: uid('cs'), text: x })); save(); render(); },
  addCeremonyStep: () => { S.ceremony.steps.push({ id: uid('cs'), text: '' }); save(); render(); },
  delCeremony: (el) => { S.ceremony.steps = S.ceremony.steps.filter(s => s.id !== el.dataset.id); save(); render(); },
  moveCeremony: (el) => { const a = S.ceremony.steps, i = a.findIndex(s => s.id === el.dataset.id), j = i + (+el.dataset.dir); if (j < 0 || j >= a.length) return; const t = a[i]; a[i] = a[j]; a[j] = t; save(); render(); },
  copyCeremony: () => { copyText((S.ceremony.type ? S.ceremony.type + '\n\n' : '') + S.ceremony.steps.map((s, i) => (i + 1) + '. ' + s.text).join('\n')); }
});
Object.assign(CHANGES, {
  giftField: (el) => { const g = byId(S.gifts, el.dataset.id); const f = el.dataset.field; g[f] = (f === 'qty' || f === 'price') ? (el.value === '' ? '' : num(el.value)) : el.value; syncGiftBudget(); save(); if (f === 'qty' || f === 'price' || f === 'status') render(); },
  regField: (el) => { byId(S.registry, el.dataset.id)[el.dataset.field] = el.value; save(); },
  regReserved: (el) => { byId(S.registry, el.dataset.id).reserved = el.checked; save(); render(); },
  ceremonyType: (el) => { S.ceremony.type = el.value; save(); },
  ceremonyField: (el) => { const s = byId(S.ceremony.steps, el.dataset.id); if (s) s.text = el.value; save(); }
});
ENTERS.addCeremonyStep = (el) => { const v = (el.value || '').trim(); if (!v) return; S.ceremony.steps.push({ id: uid('cs'), text: v }); el.value = ''; save(); render(); };
Object.assign(CHANGES, {
  supCrew: (el) => { byId(S.suppliers, el.dataset.id).crew = el.value === '' ? '' : num(el.value); save(); render(); },
  mealProvide: (el) => { const s = byId(S.suppliers, el.dataset.id); s[{ B: 'mealB', L: 'mealL', D: 'mealD' }[el.dataset.meal]] = el.checked; syncCrewBudget(); save(); render(); },
  mealQty: (el) => { const s = byId(S.suppliers, el.dataset.id); s.meals = s.meals || []; let m = s.meals.find(x => x.dishId === el.dataset.dish); const q = num(el.value); if (m) m.qty = q; else if (q) s.meals.push({ dishId: el.dataset.dish, qty: q }); s.meals = s.meals.filter(x => num(x.qty) > 0); syncCrewBudget(); save(); render(); },
  dishPrice: (el) => { const d = byId(S.crewMenu, el.dataset.id); if (d) d.price = el.value === '' ? '' : num(el.value); syncCrewBudget(); save(); render(); },
  crewBudgetToggle: (el) => { S.ui.filters.crewBudget = el.checked ? '1' : ''; syncCrewBudget(); save(); render(); }
});
function syncCrewBudget() {
  const on = (S.ui.filters.crewBudget || '') === '1';
  let item = S.budget.items.find(i => i.crewMeals);
  if (!on) { if (item) S.budget.items = S.budget.items.filter(i => i !== item); return; }
  const total = crewMealTotal();
  let cat = S.budget.categories.find(c => /food|catering/i.test(c.name));
  if (!cat) { cat = { id: uid('c'), name: 'Food', expected: 0 }; S.budget.categories.push(cat); }
  if (item) { item.estimate = total; item.catId = cat.id; }
  else S.budget.items.push({ id: uid('b'), catId: cat.id, name: 'Crew meals (auto)', estimate: total, crewMeals: true });
}

// ---------------- guests ----------------
Object.assign(ACTIONS, {
  addGuest: () => openModal(guestForm(), { wide: true }),
  editGuest: (el) => openModal(guestForm(byId(S.guests, el.dataset.id)), { wide: true }),
  saveGuest: (el) => {
    const f = readForm(modalForm()); if (!f.name) return toast('Please enter the guest\'s name');
    let g = el.dataset.id ? byId(S.guests, el.dataset.id) : null;
    if (g) Object.assign(g, f); else { g = { id: uid('g'), ...f }; S.guests.push(g); }
    if (!g.code) g.code = rsvpCode(g);
    save();
    if (el.dataset.again) { const keep = { household: g.household, side: g.side, category: g.category, rsvp: g.rsvp, manager: g.manager }; openModal(guestForm(keep), { wide: true }); toast(g.name + ' added'); }
    else { closeModal(); render(); }
    if (el.dataset.again) render();
  },
  delGuest: async (el) => {
    const g = byId(S.guests, el.dataset.id);
    if (!(await confirmBox('Remove ' + g.name + '?', 'They will also be removed from their seat.', 'Remove'))) return;
    S.guests = S.guests.filter(x => x !== g); S.seating.tables.forEach(t => { t.seats = t.seats.map(x => x === g.id ? null : x); }); save(); render();
  },
  copyInvite: (el) => copyText(inviteMessage(byId(S.guests, el.dataset.id))),
  inviteTemplate: () => openModal(`<div class="modal-head"><div style="flex:1"><h2>Invitation message</h2><p class="small muted" style="margin:6px 0 0">Click the copy icon on any guest to get this message with their details filled in. Use {name}, {code}, {date}, {link}, {couple}.</p></div><button class="icon-btn" data-act="closeModal">${ic('x')}</button></div>
    <div class="modal-body grid"><label class="field">RSVP / website link<input type="text" name="rsvpLink" value="${esc(S.setup.rsvpLink)}" placeholder="e.g., anaandmark.com/rsvp"></label><label class="field">Message<textarea name="inviteTemplate" style="min-height:200px">${esc(inviteMessage({ name: '{name}', code: '{code}' }).replace(S.setup.rsvpLink || '\u0000', '{link}').replace(coupleNames(), '{couple}'))}</textarea></label></div>
    <div class="modal-foot"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="saveTemplate">Save message</button></div>`, { wide: true }),
  saveTemplate: () => { const f = readForm(modalForm()); S.setup.rsvpLink = f.rsvpLink; S.setup.inviteTemplate = f.inviteTemplate; save(); closeModal(); toast('Message saved'); },
  importGuests: async () => {
    const file = await pickFile('.xlsx,.xls,.csv');
    if (!file) return;
    try {
      if (typeof XLSX === 'undefined') throw new Error('no xlsx');
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      openImportMapper(wb);
    } catch (e) { toast('Could not read that file. Save it as .xlsx or .csv and try again.'); }
  }
});
let IMPORT = null;
function openImportMapper(wb, sheetName) {
  const name = sheetName || wb.SheetNames.find(n => /guest/i.test(n)) || wb.SheetNames[0];
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: '', raw: false });
  // header row = first row with 2+ text cells that looks like headers
  let hi = rows.findIndex(r => r.filter(c => String(c).trim()).length >= 2 && r.some(c => /name|guest/i.test(c)));
  if (hi < 0) hi = 0;
  const headers = (rows[hi] || []).map(h => String(h).trim());
  const data = rows.slice(hi + 1).filter(r => r.some(c => String(c).trim()));
  const guess = (re) => { const i = headers.findIndex(h => re.test(h)); return i < 0 ? '' : String(i); };
  const fields = [['name', 'Guest name *', guess(/^(main guest|full name|guest name|name|guest)$/i) || guess(/name|guest/i)], ['household', 'Household / group', guess(/household|family|group|nickname|party/i)], ['side', 'Side', guess(/side/i)], ['category', 'Category', guess(/category|relation/i)], ['rsvp', 'RSVP / will attend', guess(/rsvp|attend|status|confirm/i)], ['email', 'Email', guess(/e-?mail/i)], ['phone', 'Phone', guess(/phone|mobile|contact/i)], ['address', 'Address', guess(/address/i)], ['dietary', 'Dietary', guess(/diet|allerg/i)], ['code', 'RSVP code', guess(/code/i)], ['notes', 'Notes', guess(/note|message/i)]];
  IMPORT = { wb, name, headers, data, fields };
  openModal(`<div class="modal-head"><div style="flex:1"><h2>Import guests</h2><p class="small muted" style="margin:6px 0 0">${data.length} rows found. Tell us which column is which - we guessed for you.</p></div><button class="icon-btn" data-act="closeModal">${ic('x')}</button></div>
    <div class="modal-body grid g2">${wb.SheetNames.length > 1 ? `<label class="field spanall">Sheet<select id="impSheet">${wb.SheetNames.map(n => `<option ${n === name ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : ''}
    ${fields.map(([k, label, g]) => `<label class="field">${label}<select data-imp="${k}"><option value=""> - skip - </option>${headers.map((h, i) => `<option value="${i}" ${String(i) === g ? 'selected' : ''}>${esc(h || 'Column ' + (i + 1))}</option>`).join('')}</select></label>`).join('')}
    <label class="field">Default RSVP for imported guests<select id="impRsvp">${['Not Yet Invited', 'Invited', 'Attending'].map(r => `<option>${r}</option>`).join('')}</select></label></div>
    <div class="modal-foot"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="doImport">Import ${data.length} guests</button></div>`, { wide: true, onMount: (m) => { const s = $('#impSheet', m); s && s.addEventListener('change', () => openImportMapper(IMPORT.wb, s.value)); } });
}
ACTIONS.doImport = () => {
  const map = {}; $$('[data-imp]').forEach(s => { if (s.value !== '') map[s.dataset.imp] = +s.value; });
  if (map.name === undefined) return toast('Choose which column has the guest name');
  const def = $('#impRsvp').value; let n = 0;
  const normRsvp = (v) => { v = String(v || '').toLowerCase(); if (/^(yes|y|attending|confirmed|responded|going)/.test(v)) return 'Attending'; if (/^(no|declin|not)/.test(v)) return 'Declined'; if (/sent|invited|uploaded|pending|dm/.test(v)) return 'Invited'; return def; };
  IMPORT.data.forEach(r => {
    const get = (k) => map[k] === undefined ? '' : String(r[map[k]] ?? '').trim();
    const name = get('name'); if (!name || /^(total|name)/i.test(name)) return;
    const side = /groom|\(p\)|\bg\b/i.test(get('side') + ' ' + get('category')) ? 'Groom' : /bride|\(b\)/i.test(get('side') + ' ' + get('category')) ? 'Bride' : 'Both';
    const g = { id: uid('g'), name, household: get('household'), side, category: get('category').replace(/\s*\(.*\)/, '') || 'Friends', rsvp: map.rsvp !== undefined ? normRsvp(get('rsvp')) : def, email: get('email'), phone: get('phone'), address: get('address'), dietary: get('dietary'), code: get('code'), notes: get('notes') };
    if (!g.code) g.code = rsvpCode(g);
    S.guests.push(g); n++;
  });
  save(); closeModal(); render(); toast(`Imported ${n} guests 🎉`);
};
Object.assign(CHANGES, { guestRsvp: (el) => { byId(S.guests, el.dataset.id).rsvp = el.value; save(); render(); } });

// ---------------- entourage / timeline / checklists / music / venues ----------------
Object.assign(ACTIONS, {
  addEntourage: () => { S.entourage.push({ id: uid('e'), group: '', male: '', female: '', proxy: '', notes: '', order: S.entourage.length + 1 }); save(); render(); },
  delEnt: (el) => { S.entourage = S.entourage.filter(x => x.id !== el.dataset.id); save(); render(); },
  moveEnt: (el) => {
    const list = S.entourage.slice().sort((a, b) => a.order - b.order); const i = list.findIndex(x => x.id === el.dataset.id); const j = i + +el.dataset.dir;
    if (j < 0 || j >= list.length) return; [list[i], list[j]] = [list[j], list[i]]; list.forEach((x, k) => { x.order = k + 1; }); save(); render();
  },
  addTimeline: () => { const last = S.timeline.slice().sort((a, b) => (b.time || '').localeCompare(a.time || ''))[0]; S.timeline.push({ id: uid('o'), time: last ? last.time : (S.setup.ceremonyTime || '15:00'), title: '', lane: S.ui.filters.o_lane || 'Program', lead: '', location: '' }); save(); render(); const inputs = $$('[data-chg="tlField"][data-field="title"]'); const empty = inputs.find(i => !i.value); empty && empty.focus(); },
  delTimeline: (el) => { S.timeline = S.timeline.filter(x => x.id !== el.dataset.id); save(); render(); },
  loadTimeline: () => { seedFromTemplates({ withTasks: false }); save(); render(); },
  addChecklist: () => openModal(`<div class="modal-head"><h2>New list</h2></div><div class="modal-body grid"><label class="field">List name<input type="text" name="name" placeholder="e.g., DIY projects, Sponsor gifts, Games & prizes"></label><div class="small muted">Or start from a template: ${CHECKLIST_TEMPLATES.map((t, i) => `<a href="#" data-act="ckTemplate" data-i="${i}">${esc(t.name)}</a>`).join(' · ')}</div></div><div class="modal-foot"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="saveChecklist">Create</button></div>`),
  saveChecklist: () => { const f = readForm(modalForm()); if (!f.name) return; S.checklists.push({ id: uid('k'), name: f.name, items: [] }); save(); closeModal(); render(); },
  ckTemplate: (el) => { const t = CHECKLIST_TEMPLATES[+el.dataset.i]; S.checklists.push({ id: uid('k'), name: t.name, items: t.items.map(x => ({ id: uid('i'), text: x, done: false, assignee: '' })) }); save(); closeModal(); render(); },
  loadChecklists: () => { seedFromTemplates({ withTasks: false }); save(); render(); },
  renameChecklist: (el) => { const c = byId(S.checklists, el.dataset.id); openModal(`<div class="modal-head"><h2>Rename list</h2></div><div class="modal-body"><label class="field">Name<input type="text" name="name" value="${esc(c.name)}"></label></div><div class="modal-foot"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="saveCkName" data-id="${c.id}">Save</button></div>`); },
  saveCkName: (el) => { const f = readForm(modalForm()); if (f.name) byId(S.checklists, el.dataset.id).name = f.name; save(); closeModal(); render(); },
  delChecklist: async (el) => { const c = byId(S.checklists, el.dataset.id); if (await confirmBox('Delete “' + c.name + '”?', 'All its items will be removed.', 'Delete')) { S.checklists = S.checklists.filter(x => x !== c); save(); render(); } },
  delCkItem: (el) => { const c = byId(S.checklists, el.dataset.list); c.items = c.items.filter(i => i.id !== el.dataset.id); save(); render(); },
  addSong: () => { S.music.push({ id: uid('m'), type: 'Party', title: '', artist: '', notes: '', link: '' }); save(); render(); },
  delSong: (el) => { S.music = S.music.filter(x => x.id !== el.dataset.id); save(); render(); },
  copySongs: () => { const by = {}; S.music.forEach(m => { (by[m.type] = by[m.type] || []).push(m); }); copyText(coupleNames() + ' - Song list\n\n' + MUSIC_TYPES.filter(t => by[t]).map(t => t.toUpperCase() + '\n' + by[t].map(m => `• ${m.title}${m.artist ? ' - ' + m.artist : ''}${m.notes ? ' (' + m.notes + ')' : ''}`).join('\n')).join('\n\n')); },
  venueSearch: () => { S.venues.location = $('#vLoc').value.trim(); S.venues.kind = $('#vKind').value; save(); render(); },
  addVenue: () => openModal(venueForm()),
  editVenue: (el) => openModal(venueForm(byId(S.venues.shortlist, el.dataset.id))),
  saveVenue: (el) => { const f = readForm(modalForm()); if (!f.name) return toast('Please enter a name'); const x = el.dataset.id ? byId(S.venues.shortlist, el.dataset.id) : null; if (x) Object.assign(x, f); else S.venues.shortlist.push({ id: uid('pl'), ...f }); save(); closeModal(); render(); },
  delVenue: (el) => { S.venues.shortlist = S.venues.shortlist.filter(x => x.id !== el.dataset.id); save(); render(); }
});
ENTERS.addCkItem = (el) => { const v = el.value.trim(); if (!v) return; byId(S.checklists, el.dataset.list).items.push({ id: uid('i'), text: v, done: false, assignee: '' }); save(); render(); const n = $(`[data-enter="addCkItem"][data-list="${el.dataset.list}"]`); n && n.focus(); };
Object.assign(CHANGES, {
  entField: (el) => { byId(S.entourage, el.dataset.id)[el.dataset.field] = el.value; save(); },
  tlField: (el) => { byId(S.timeline, el.dataset.id)[el.dataset.field] = el.value; save(); if (el.dataset.field === 'time' || el.dataset.field === 'lane') render(); },
  ckFor: (el) => { byId(S.checklists, el.dataset.id).for = el.value; save(); },
  ckDone: (el) => { const c = byId(S.checklists, el.dataset.list); byId(c.items, el.dataset.id).done = el.checked; save(); render(); },
  ckWho: (el) => { const c = byId(S.checklists, el.dataset.list); byId(c.items, el.dataset.id).assignee = el.value; save(); },
  songField: (el) => { byId(S.music, el.dataset.id)[el.dataset.field] = el.value; save(); if (el.dataset.field === 'type' || el.dataset.field === 'link') render(); },
  printSel: () => { S.ui.printSel = $$('[data-chg="printSel"]').filter(c => c.checked).map(c => c.value); save(); render(); }
});

// ---------------- settings / files ----------------
Object.assign(ACTIONS, {
  saveSettings: () => {
    const f = readForm($('#setForm'));
    Object.assign(S.setup, f, { budget: num(f.budget), guestTarget: num(f.guestTarget) });
    save(); render(); toast('Saved');
  },
  shiftDates: () => openModal(`<div class="modal-head"><h2>Shift to-do dates</h2></div><div class="modal-body"><p class="small muted" style="margin-top:0">Moves every open to-do's due date by the number of days you enter (use a negative number to move earlier).</p><label class="field">Days to shift<input type="number" name="days" value="0"></label></div><div class="modal-foot"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="doShift">Shift dates</button></div>`),
  doShift: () => { const d = num(readForm(modalForm()).days); if (d) S.tasks.forEach(t => { if (t.due && t.status !== 'Done' && t.status !== 'Cancelled') t.due = addDays(t.due, d); }); save(); closeModal(); render(); toast(`Moved open to-dos by ${d} days`); },
  setTheme: (el) => { S.setup.theme.preset = el.dataset.theme; S.setup.theme.accent = ''; applyTheme(); save(); render(); },
  resetAccent: () => { S.setup.theme.accent = ''; applyTheme(); save(); render(); },
  uploadLogo: async () => { const f = await pickFile('image/*'); if (!f) return; S.setup.logo = await readImageFile(f, 600); save(); render(); },
  removeLogo: () => { S.setup.logo = ''; save(); render(); },
  exportFile: async () => {
    if (IS_APP) { const r = await window.vow.exportFile(S, coupleNames()); if (r.ok) toast('Exported! Keep this file somewhere safe.'); }
    else { const blob = new Blob([JSON.stringify(S)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = coupleNames() + '.wedstra.json'; a.click(); toast('Preview mode: exported as plain JSON (the desktop app encrypts it)'); }
  },
  importFile: async () => {
    if (!IS_APP) return toast('Importing .wedstra files works in the desktop app');
    const r = await window.vow.importFile();
    if (r.canceled) { if (!S.setup.done) showWizard(); return; }
    if (!r.ok) { toast(r.error); return; }
    confirmImport(r.data, r.name);
  },
  resetAll: async () => {
    if (!(await confirmBox('Erase everything?', 'This deletes your whole wedding plan from this computer. Export a backup first if you might need it.', 'Erase everything'))) return;
    if (!(await confirmBox('Are you completely sure?', 'This cannot be undone.', 'Yes, erase'))) return;
    S = blankState(); save(); applyTheme(); showWizard();
  }
});
async function confirmImport(data, name) {
  const ok = !S.setup.done || await confirmBox('Replace your current plan?', `Opening <b>${esc(name || 'this file')}</b> replaces the wedding plan on this computer. Export your current plan first if you want to keep it.`, 'Open file');
  if (!ok) return;
  S = migrate(data); S.setup.done = true; if (!S.roles.length) seedDayOf(); save(); applyTheme(); closeModal(); go('dashboard'); toast('Wedding file opened 💍');
}
Object.assign(CHANGES, {
  accent: (el) => { S.setup.theme.accent = el.value; applyTheme(); save(); render(); },
  setFont: (el) => { S.setup.fonts = S.setup.fonts || { heading: 'ultra', body: 'slabo' }; S.setup.fonts[el.dataset.slot] = el.value; applyTheme(); save(); render(); },
  uploadFont: () => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.ttf,.otf,.woff,.woff2,font/*';
    i.onchange = () => {
      const f = i.files[0]; if (!f) return;
      if (f.size > 3 * 1024 * 1024) return toast('Please use a font under 3 MB - a .woff2 is smallest');
      const rd = new FileReader();
      rd.onload = () => { const id = uid('ft'); const name = f.name.replace(/\.(ttf|otf|woff2?|)$/i, '') || 'My font'; S.setup.customFonts = S.setup.customFonts || []; S.setup.customFonts.push({ id, name, dataUrl: rd.result }); applyTheme(); save(); render(); toast('Font added - choose it in Headings or Body'); };
      rd.onerror = () => toast('Could not read that font file'); rd.readAsDataURL(f);
    };
    i.click();
  },
  delCustomFont: (el) => { const id = el.dataset.id; S.setup.customFonts = (S.setup.customFonts || []).filter(f => f.id !== id); if (S.setup.fonts.heading === 'custom:' + id) S.setup.fonts.heading = 'ultra'; if (S.setup.fonts.body === 'custom:' + id) S.setup.fonts.body = 'slabo'; applyTheme(); save(); render(); },
  commsTab: (el) => setFilter('commsTab', el.dataset.v),
  monogram: (el) => { S.setup.monogram = el.value.trim(); save(); render(); }
});

// ---------------- init ----------------
window.addEventListener('hashchange', () => { if (location.hash === '#owner' && isOwner()) go('owner'); else render(); });
(async function init() {
  await loadState();
  applyTheme();
  if (IS_APP) {
    try { APPINFO = await window.vow.appInfo(); } catch (e) { /* ignore */ }
    await refreshLicense();
    try { const ig = await window.vow.integrity(); if (ig && ig.tampered) { tamperLock(); return; } } catch (e) { /* ignore */ }
    try { await refreshEmailStatus(); } catch (e) { /* ignore */ }
    window.vow.on('update:status', (u) => { if (u.status === 'none' || u.status === 'checking') { if (u.status === 'none' && UPDATE.manual) toast('You have the latest version'); return; } if (u.status === 'error') { UPDATE.status = 'idle'; return; } Object.assign(UPDATE, u); render(); });
    window.vow.on('file:opened', (r) => { if (r.ok) confirmImport(r.data, r.name); else toast(r.error); });
    window.vow.on('menu', (m) => { if (m === 'export') ACTIONS.exportFile(); if (m === 'import') ACTIONS.importFile(); if (m === 'tour') startTour(); if (m === 'updates') { UPDATE.manual = true; ACTIONS.checkUpdates(); } });
  }
  const launched = IS_APP ? await window.vow.pendingFile() : null;
  if (launched) { if (launched.ok) { if (S.setup.done) render(); await confirmImport(launched.data, launched.name); return; } toast(launched.error); }
  if (S.setup.done && !S.roles.length) { seedDayOf(); save(); }
  try { syncGiftBudget(); syncCrewBudget(); } catch (e) { /* ignore */ }
  if (!S.setup.done) { render(); showWizard(); return; }
  render();
  if (typeof startSync === 'function') startSync();
  if (S.email.method === 'connected' && EMAIL_ACCT.connected) { setTimeout(() => syncReplies(true), 4000); setInterval(() => syncReplies(true), 15 * 60000); }
  if (LICENSE.state === 'expired') { lockoutScreen(); return; }
  if (!S.ui.tourDone) setTimeout(startTour, 500);
})();
