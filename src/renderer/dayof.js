// Wedstra: entourage roles & duties, wedding-day details, supplier import
/* global S, save, esc, ic, uid, opt, $, $$, render, toast, openModal, closeModal, confirmBox, readForm, ACTIONS, CHANGES, ENTERS, fval, setFilter, newMember, LEADS, leadName, MOH_ROLES, BM_ROLES, INSTRUCTION_SECTIONS, INSTRUCTION_SAMPLES, SUPPLIER_TYPES, num, pickFile, XLSX, help */

// ======================= ENTOURAGE =======================
const NEW = '__new';
const roleOptions = (cur) => `<option value=""> - choose role - </option>${opt(S.roles, cur)}${cur && !S.roles.includes(cur) ? `<option selected>${esc(cur)}</option>` : ''}<option value="${NEW}">+ Add a new role…</option>`;
const dutyOptions = (cur) => `<option value=""> - none - </option>${opt(S.duties, cur)}${cur && !S.duties.includes(cur) ? `<option selected>${esc(cur)}</option>` : ''}<option value="${NEW}">+ Add a new duty…</option>`;
const sortedEnt = () => S.entourage.slice().sort((a, b) => (a.order || 0) - (b.order || 0));
function entByRoles(roles) { return sortedEnt().filter(e => roles.includes(e.role) && e.name); }
const mohName = () => entByRoles(MOH_ROLES).map(e => e.name).join(' & ');
const bmName = () => entByRoles(BM_ROLES).map(e => e.name).join(' & ');

function viewEntourage() {
  const role = fval('e_role');
  const all = sortedEnt();
  const list = role ? all.filter(e => e.role === role) : all;
  const counts = {}; all.forEach(e => { counts[e.role || '(no role)'] = (counts[e.role || '(no role)'] || 0) + 1; });
  const order = [...S.roles.filter(r => counts[r]), ...Object.keys(counts).filter(r => !S.roles.includes(r))];
  return `<div class="page-head"><div class="grow"><h1>Entourage & roles ${help('One row per person. Pick their entourage role (Best Man, Bridesmaid…) and their job on the day (usher, keeps the rings…). Not in the list? Choose “+ Add a new role”. The row order is the processional order.')}</h1>
    <p>Who's in your entourage, what each person does on the day, their meals and room. The Maid of Honor and Best Man get their own day-of packet from this.</p></div>
    <button class="btn" data-act="manageRoles">${ic('gear')} Roles & duties</button>
    <button class="btn" data-act="addSeveral">${ic('users')} Add several</button>
    <button class="btn primary" data-act="addMember">${ic('plus')} Add person</button></div>
  <div class="row" style="margin-bottom:10px;gap:6px"><span class="small muted" style="font-weight:600">Quick add:</span>${['Bridesmaid', 'Groomsman', 'Principal Sponsor', 'Flower Girl'].map(r => `<button class="chip" data-act="quickMember" data-role="${esc(r)}">+ ${esc(r)}</button>`).join('')}</div>
  <div class="chips" style="margin-bottom:14px"><button class="chip ${!role ? 'on' : ''}" data-act="filter" data-key="e_role" data-val="">Everyone<span class="n">${all.length}</span></button>${order.map(r => `<button class="chip ${role === r ? 'on' : ''}" data-act="filter" data-key="e_role" data-val="${esc(r === '(no role)' ? '' : r)}">${esc(r)}<span class="n">${counts[r]}</span></button>`).join('')}</div>
  ${list.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th style="width:84px">Order</th><th>Name</th><th>Role</th><th>Side</th><th>Job on the day</th><th>Contact</th><th>Stand-in</th><th>Meals</th><th>Room</th><th></th></tr></thead><tbody>
  ${list.map((e) => { const i = all.indexOf(e); return `<tr>
    <td><div class="row" style="gap:2px;flex-wrap:nowrap"><b style="width:22px">${i + 1}</b><button class="icon-btn" data-act="moveEnt" data-id="${e.id}" data-dir="-1" ${i === 0 ? 'disabled' : ''} title="Move up">▲</button><button class="icon-btn" data-act="moveEnt" data-id="${e.id}" data-dir="1" ${i === all.length - 1 ? 'disabled' : ''} title="Move down">▼</button></div></td>
    <td><input type="text" value="${esc(e.name)}" data-chg="entField" data-field="name" data-id="${e.id}" placeholder="Full name" style="min-width:150px"></td>
    <td><select class="inline" data-chg="entRole" data-id="${e.id}" style="max-width:190px">${roleOptions(e.role)}</select></td>
    <td><select class="inline" data-chg="entField" data-field="side" data-id="${e.id}">${opt([['', ' - '], ['Bride', 'Bride'], ['Groom', 'Groom']], e.side)}</select></td>
    <td><select class="inline" data-chg="entDuty" data-id="${e.id}" style="max-width:210px">${dutyOptions(e.duty)}</select></td>
    <td><input type="text" value="${esc(e.contact)}" data-chg="entField" data-field="contact" data-id="${e.id}" placeholder="Phone" style="min-width:110px"></td>
    <td><input type="text" value="${esc(e.proxy)}" data-chg="entField" data-field="proxy" data-id="${e.id}" style="min-width:100px"></td>
    <td style="white-space:nowrap">${['B', 'L', 'D'].map(m => `<label class="check tiny" style="margin-right:4px" title="${{ B: 'Breakfast', L: 'Lunch', D: 'Dinner' }[m]}"><input type="checkbox" ${e['meal' + m] ? 'checked' : ''} data-chg="entMeal" data-meal="meal${m}" data-id="${e.id}" style="width:15px;height:15px">${m}</label>`).join('')}</td>
    <td><input type="text" value="${esc(e.room)}" data-chg="entField" data-field="room" data-id="${e.id}" placeholder="Room" style="width:80px"></td>
    <td class="actions"><button class="icon-btn del" data-act="delEnt" data-id="${e.id}">${ic('trash')}</button></td></tr>`; }).join('')}
  </tbody></table></div>
  <div class="small muted" style="margin-top:8px">Meals: B = breakfast, L = lunch, D = dinner. Morning wedding → breakfast only; afternoon → breakfast and lunch.</div>`
    : '<div class="card empty"><div class="big">No one here yet</div><p>Add your best man, maid of honor, sponsors, bridesmaids and groomsmen.</p><button class="btn primary" data-act="addMember">Add person</button></div>'}`;
}
function askNew(kind, onDone) {
  openModal(`<div class="modal-head"><h2>Add a new ${kind}</h2></div><div class="modal-body"><label class="field">${kind === 'role' ? 'Role name' : 'Job on the day'}<input type="text" name="v" placeholder="${kind === 'role' ? 'e.g., Man of Honor, Arras Bearer' : 'e.g., In charge of the bubble machine'}"></label></div>
  <div class="modal-foot"><button class="btn" data-act="closeModalRender">Cancel</button><button class="btn primary" id="askOk">Add</button></div>`, {
    onMount: (m) => {
      const ok = () => { const v = $('[name=v]', m).value.trim(); if (!v) return; const list = kind === 'role' ? S.roles : S.duties; if (!list.includes(v)) list.push(v); closeModal(); onDone(v); };
      $('#askOk', m).onclick = ok; $('[name=v]', m).addEventListener('keydown', (e) => { if (e.key === 'Enter') ok(); });
    }
  });
}
Object.assign(CHANGES, {
  entField: (el) => { S.entourage.find(x => x.id === el.dataset.id)[el.dataset.field] = el.value; save(); },
  entMeal: (el) => { S.entourage.find(x => x.id === el.dataset.id)[el.dataset.meal] = el.checked; save(); },
  entRole: (el) => {
    const e = S.entourage.find(x => x.id === el.dataset.id);
    if (el.value === NEW) return askNew('role', (v) => { e.role = v; save(); render(); });
    e.role = el.value;
    if (!e.side) e.side = /groom|best man|ring|coin|bible|little groom/i.test(e.role) ? 'Groom' : /bride|maid|matron|flower|little bride/i.test(e.role) ? 'Bride' : '';
    save(); render();
  },
  entDuty: (el) => { const e = S.entourage.find(x => x.id === el.dataset.id); if (el.value === NEW) return askNew('duty', (v) => { e.duty = v; save(); render(); }); e.duty = el.value; save(); }
});
Object.assign(ACTIONS, {
  addMember: () => { S.entourage.push(newMember({ role: fval('e_role') })); save(); render(); const inputs = $$('[data-field="name"]'); inputs[inputs.length - 1]?.focus(); },
  quickMember: (el) => { const role = el.dataset.role; const side = role === 'Groomsman' ? 'Groom' : role === 'Bridesmaid' || role === 'Flower Girl' ? 'Bride' : ''; const last = sortedEnt().filter(e => e.role === role).pop(); const m = newMember({ role, side }); if (last) { S.entourage.forEach(e => { if (e.order > last.order) e.order++; }); m.order = last.order + 1; } S.entourage.push(m); save(); render(); toast(role + ' added - type their name'); },
  addSeveral: () => openModal(`<div class="modal-head"><h2>Add several people</h2><button class="icon-btn" data-act="closeModal">${ic('x')}</button></div><div class="modal-body grid g2"><label class="field">Role<select name="role">${opt(S.roles, 'Bridesmaid')}</select></label><label class="field">How many?<input type="number" name="count" value="6" min="1" max="50"></label><label class="field">Side<select name="side">${opt([['', ' - '], ['Bride', 'Bride'], ['Groom', 'Groom']], 'Bride')}</select></label><label class="field spanall">Names (optional, one per line)<textarea name="names" placeholder="Paste names here, one per line"></textarea><span class="hint">If you paste names, we use them instead of the count.</span></label></div><div class="modal-foot"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="doAddSeveral">Add</button></div>`),
  doAddSeveral: () => {
    const f = readForm($('#overlay .modal-body'));
    const names = f.names.split('\n').map(x => x.trim()).filter(Boolean);
    const n = names.length || Math.max(1, Math.min(50, num(f.count)));
    let order = S.entourage.length;
    for (let i = 0; i < n; i++) S.entourage.push(newMember({ role: f.role, side: f.side, name: names[i] || '', order: ++order }));
    save(); closeModal(); render(); toast(`Added ${n} × ${f.role}`);
  },
  manageRoles: () => {
    const list = (arr, key) => arr.map((r, i) => `<div class="row" style="margin-bottom:6px;flex-wrap:nowrap"><input type="text" value="${esc(r)}" data-chg="renameRole" data-list="${key}" data-i="${i}"><button class="icon-btn del" data-act="delRole" data-list="${key}" data-i="${i}">${ic('trash')}</button></div>`).join('');
    openModal(`<div class="modal-head"><div style="flex:1"><h2>Roles & duties</h2><p class="small muted" style="margin:6px 0 0">Rename or remove anything. Renaming updates everyone who has that role.</p></div><button class="icon-btn" data-act="closeModalRender">${ic('x')}</button></div>
    <div class="modal-body grid g2"><div><h3 style="margin-bottom:10px">Entourage roles</h3>${list(S.roles, 'roles')}<div class="row" style="flex-wrap:nowrap"><input type="text" placeholder="+ New role" data-enter="addRole" data-list="roles"></div></div>
    <div><h3 style="margin-bottom:10px">Jobs on the day</h3>${list(S.duties, 'duties')}<div class="row" style="flex-wrap:nowrap"><input type="text" placeholder="+ New duty" data-enter="addRole" data-list="duties"></div></div></div>
    <div class="modal-foot"><button class="btn primary" data-act="closeModalRender">Done</button></div>`, { wide: true });
  },
  delRole: (el) => { S[el.dataset.list].splice(+el.dataset.i, 1); save(); ACTIONS.manageRoles(); }
});
CHANGES.renameRole = (el) => {
  const arr = S[el.dataset.list], i = +el.dataset.i, old = arr[i], v = el.value.trim(); if (!v) return;
  arr[i] = v; const field = el.dataset.list === 'roles' ? 'role' : 'duty';
  S.entourage.forEach(e => { if (e[field] === old) e[field] = v; }); save();
};
ENTERS.addRole = (el) => { const v = el.value.trim(); if (!v) return; if (!S[el.dataset.list].includes(v)) S[el.dataset.list].push(v); save(); ACTIONS.manageRoles(); const n = $(`[data-enter="addRole"][data-list="${el.dataset.list}"]`); n && n.focus(); };

// ======================= WEDDING-DAY DETAILS =======================
function viewDetails() {
  const d = S.details;
  const sec = fval('i_sec');
  const ins = S.instructions.filter(x => !sec || x.section === sec);
  const yn = (v) => opt([['', ' - '], ['Yes', 'Yes'], ['No', 'No'], ['Maybe', 'Not sure yet']], v);
  return `<div class="page-head"><div class="grow"><h1>Wedding day details ${help('Everything your coordinator needs on the day: addresses and contact persons, your preferences, special instructions, the family photo list, flowers and the hair & makeup schedule. It all prints in the OTD packets.')}</h1>
    <p>The info a coordinator usually asks for. Fill it once - it prints in the Coordinator, Maid of Honor and Best Man packets.</p></div>
    <button class="btn primary" data-act="go" data-page="print">${ic('printer')} Print OTD packets</button></div>

  <div class="card" style="margin-bottom:16px"><div class="card-head"><h3>Places, addresses & contact persons</h3><button class="btn sm" data-act="addLocation">${ic('plus')} Add place</button></div>
    <div class="tbl-wrap" style="box-shadow:none"><table class="tbl"><thead><tr><th>Type</th><th>Name of venue / place</th><th>Complete address</th><th>Contact person</th><th>Phone</th><th>Time</th><th></th></tr></thead><tbody>
    ${d.locations.map(l => `<tr><td><input type="text" value="${esc(l.type)}" data-chg="locField" data-field="type" data-id="${l.id}" style="min-width:150px"></td><td><input type="text" value="${esc(l.name)}" data-chg="locField" data-field="name" data-id="${l.id}"></td><td><input type="text" value="${esc(l.address)}" data-chg="locField" data-field="address" data-id="${l.id}" style="min-width:200px"></td><td><input type="text" value="${esc(l.contact)}" data-chg="locField" data-field="contact" data-id="${l.id}"></td><td><input type="text" value="${esc(l.phone)}" data-chg="locField" data-field="phone" data-id="${l.id}" style="min-width:110px"></td><td><input type="time" value="${esc(l.time)}" data-chg="locField" data-field="time" data-id="${l.id}"></td><td class="actions"><button class="icon-btn del" data-act="delLocation" data-id="${l.id}">${ic('trash')}</button></td></tr>`).join('')}
    </tbody></table></div></div>

  <div class="grid g2" style="margin-bottom:16px;align-items:start">
    <div class="card"><h3>Theme & basics</h3><div class="grid g2">
      <label class="field">Theme<input type="text" value="${esc(d.theme)}" data-chg="detField" data-field="theme" placeholder="e.g., Starry Lantern Night"></label>
      <label class="field">Motif / colors<input type="text" value="${esc(d.motif)}" data-chg="detField" data-field="motif" placeholder="e.g., Papaya, sand & peacock blue"></label>
      <label class="field">Hashtag<input type="text" value="${esc(d.hashtag)}" data-chg="detField" data-field="hashtag" placeholder="#AnaAndMarkForever"></label>
      <label class="field">Total guests<input type="number" value="${S.setup.guestTarget || ''}" data-chg="detGuests"></label></div>
      <h3 style="margin:18px 0 10px">Room assignments</h3>
      ${d.rooms.map(r => `<div class="row" style="margin-bottom:6px;flex-wrap:nowrap"><input type="text" value="${esc(r.who)}" data-chg="roomField" data-field="who" data-id="${r.id}" style="flex:1.2"><input type="text" value="${esc(r.room)}" data-chg="roomField" data-field="room" data-id="${r.id}" placeholder="Room no." style="flex:1"><button class="icon-btn del" data-act="delRoom" data-id="${r.id}">${ic('x')}</button></div>`).join('')}
      <button class="btn sm" data-act="addRoom">${ic('plus')} Add room</button></div>
    <div class="card"><h3>Your preferences for the day</h3><p class="small muted" style="margin-top:-6px">Your coordinator and photographer will plan around these.</p>
      ${d.prefs.map(p => `<div class="list-item"><div class="grow">${esc(p.q)}</div><select class="inline" style="width:auto;padding:5px 8px;border-radius:8px;border:1px solid var(--line);background:var(--surface)" data-chg="prefField" data-id="${p.id}">${yn(p.a)}</select></div>`).join('')}
      <div class="row" style="margin-top:10px"><input type="text" placeholder="+ Add your own (press Enter)" data-enter="addPref"></div></div>
  </div>

  <div class="card" style="margin-bottom:16px"><div class="card-head"><h3>Special instructions</h3>${S.instructions.length ? '' : '<button class="btn sm" data-act="loadInstr">Load examples</button>'}<button class="btn sm primary" data-act="addInstr">${ic('plus')} Add instruction</button></div>
    <p class="small muted" style="margin-top:-6px">Little things only you know: “after the shoot, give the rings to the Best Man”, “Ninang has a seafood allergy”. Choose who it's for so it lands in the right packet.</p>
    <div class="chips" style="margin-bottom:10px"><button class="chip ${!sec ? 'on' : ''}" data-act="filter" data-key="i_sec" data-val="">All<span class="n">${S.instructions.length}</span></button>${INSTRUCTION_SECTIONS.map(x => `<button class="chip ${sec === x ? 'on' : ''}" data-act="filter" data-key="i_sec" data-val="${x}">${x}<span class="n">${S.instructions.filter(i => i.section === x).length}</span></button>`).join('')}</div>
    ${ins.length ? `<table class="tbl"><thead><tr><th style="width:150px">When</th><th>Instruction</th><th style="width:170px">For</th><th></th></tr></thead><tbody>${ins.map(x => `<tr><td><select class="inline" data-chg="insField" data-field="section" data-id="${x.id}">${opt(INSTRUCTION_SECTIONS, x.section)}</select></td><td><input type="text" value="${esc(x.text)}" data-chg="insField" data-field="text" data-id="${x.id}"></td><td><select class="inline" data-chg="insField" data-field="for" data-id="${x.id}"><option value="">Everyone</option>${opt(LEADS, x.for)}</select></td><td class="actions"><button class="icon-btn del" data-act="delInstr" data-id="${x.id}">${ic('trash')}</button></td></tr>`).join('')}</tbody></table>` : '<div class="small muted">No instructions yet.</div>'}
  </div>

  <div class="grid g2" style="align-items:start">
    <div class="card"><div class="card-head"><h3>Family photo list (after the ceremony)</h3></div><p class="small muted" style="margin-top:-6px">In order. Your Maid of Honor and Best Man call people so the photos go fast.</p>
      ${S.photos.map((p, i) => `<div class="list-item"><b class="small" style="width:22px">${i + 1}</b><input type="text" value="${esc(p.text)}" data-chg="photoField" data-id="${p.id}" style="flex:1"><button class="icon-btn" data-act="movePhoto" data-id="${p.id}" data-dir="-1" ${i === 0 ? 'disabled' : ''}>▲</button><button class="icon-btn" data-act="movePhoto" data-id="${p.id}" data-dir="1" ${i === S.photos.length - 1 ? 'disabled' : ''}>▼</button><button class="icon-btn del" data-act="delPhoto" data-id="${p.id}">${ic('x')}</button></div>`).join('')}
      <div class="row" style="margin-top:10px"><input type="text" placeholder="+ Add a group (press Enter), e.g., Couple with college friends" data-enter="addPhoto"></div></div>
    <div>
      <div class="card" style="margin-bottom:16px"><div class="card-head"><h3>Flowers for the entourage</h3><button class="btn sm" data-act="addFlower">${ic('plus')} Row</button></div>
        <table class="tbl"><thead><tr><th>For</th><th style="width:70px">Male</th><th style="width:70px">Female</th><th>Type of flower</th><th></th></tr></thead><tbody>${S.flowers.map(f => `<tr><td><input type="text" value="${esc(f.detail)}" data-chg="flField" data-field="detail" data-id="${f.id}"></td><td><input type="text" value="${esc(f.male)}" data-chg="flField" data-field="male" data-id="${f.id}"></td><td><input type="text" value="${esc(f.female)}" data-chg="flField" data-field="female" data-id="${f.id}"></td><td><input type="text" value="${esc(f.type)}" data-chg="flField" data-field="type" data-id="${f.id}" placeholder="e.g., boutonniere / corsage"></td><td class="actions"><button class="icon-btn del" data-act="delFlower" data-id="${f.id}">${ic('x')}</button></td></tr>`).join('')}</tbody></table></div>
      <div class="card"><div class="card-head"><h3>Hair & makeup schedule</h3><button class="btn sm" data-act="addHmua">${ic('plus')} Slot</button></div>
        ${S.hmua.length ? `<table class="tbl"><thead><tr><th style="width:120px">Time</th><th>Who</th><th>Artist</th><th></th></tr></thead><tbody>${S.hmua.slice().sort((a, b) => (a.time || '').localeCompare(b.time || '')).map(h => `<tr><td><input type="time" value="${esc(h.time)}" data-chg="hmField" data-field="time" data-id="${h.id}"></td><td><input type="text" value="${esc(h.name)}" data-chg="hmField" data-field="name" data-id="${h.id}" placeholder="e.g., Bride, Mother of the bride"></td><td><input type="text" value="${esc(h.artist)}" data-chg="hmField" data-field="artist" data-id="${h.id}" placeholder="HMUA 1"></td><td class="actions"><button class="icon-btn del" data-act="delHmua" data-id="${h.id}">${ic('x')}</button></td></tr>`).join('')}</tbody></table>` : '<div class="small muted">Ask your HMUA for their sequence, then add each slot here.</div>'}</div>
    </div>
  </div>`;
}
const findIn = (arr, id) => arr.find(x => x.id === id);
Object.assign(CHANGES, {
  locField: (el) => { findIn(S.details.locations, el.dataset.id)[el.dataset.field] = el.value; save(); },
  detField: (el) => { S.details[el.dataset.field] = el.value; save(); },
  detGuests: (el) => { S.setup.guestTarget = num(el.value); save(); },
  roomField: (el) => { findIn(S.details.rooms, el.dataset.id)[el.dataset.field] = el.value; save(); },
  prefField: (el) => { findIn(S.details.prefs, el.dataset.id).a = el.value; save(); },
  insField: (el) => { findIn(S.instructions, el.dataset.id)[el.dataset.field] = el.value; save(); if (el.dataset.field === 'section') render(); },
  photoField: (el) => { findIn(S.photos, el.dataset.id).text = el.value; save(); },
  flField: (el) => { findIn(S.flowers, el.dataset.id)[el.dataset.field] = el.value; save(); },
  hmField: (el) => { findIn(S.hmua, el.dataset.id)[el.dataset.field] = el.value; save(); if (el.dataset.field === 'time') render(); }
});
const del = (key, sub) => (el) => { const o = sub ? S[key][sub] : S[key]; const i = o.findIndex(x => x.id === el.dataset.id); if (i >= 0) o.splice(i, 1); save(); render(); };
Object.assign(ACTIONS, {
  addLocation: () => { S.details.locations.push({ id: uid('l'), type: 'Other place', name: '', address: '', contact: '', phone: '', time: '' }); save(); render(); },
  delLocation: del('details', 'locations'),
  addRoom: () => { S.details.rooms.push({ id: uid('r'), who: '', room: '' }); save(); render(); },
  delRoom: del('details', 'rooms'),
  addInstr: () => { S.instructions.push({ id: uid('in'), section: fval('i_sec') || 'Prep', text: '', for: 'coord' }); save(); render(); const inputs = $$('[data-chg="insField"][data-field="text"]'); inputs[inputs.length - 1]?.focus(); },
  loadInstr: () => { INSTRUCTION_SAMPLES.forEach(([section, text, f]) => S.instructions.push({ id: uid('in'), section, text, for: f })); save(); render(); toast('Examples added - edit them to match your day'); },
  delInstr: del('instructions'),
  movePhoto: (el) => { const i = S.photos.findIndex(x => x.id === el.dataset.id), j = i + +el.dataset.dir; if (j < 0 || j >= S.photos.length) return; [S.photos[i], S.photos[j]] = [S.photos[j], S.photos[i]]; save(); render(); },
  delPhoto: del('photos'),
  addFlower: () => { S.flowers.push({ id: uid('fl'), detail: '', male: '', female: '', type: '' }); save(); render(); },
  delFlower: del('flowers'),
  addHmua: () => { const last = S.hmua.slice().sort((a, b) => (b.time || '').localeCompare(a.time || ''))[0]; S.hmua.push({ id: uid('hm'), time: last ? last.time : '07:00', name: '', artist: 'HMUA 1' }); save(); render(); },
  delHmua: del('hmua')
});
ENTERS.addPref = (el) => { const v = el.value.trim(); if (!v) return; S.details.prefs.push({ id: uid('pf'), q: v, a: '' }); save(); render(); };
ENTERS.addPhoto = (el) => { const v = el.value.trim(); if (!v) return; S.photos.push({ id: uid('ph'), text: v, done: false }); save(); render(); const n = $('[data-enter="addPhoto"]'); n && n.focus(); };

// ======================= SUPPLIER IMPORT =======================
function matchType(raw) {
  const r = String(raw || '').toLowerCase(); if (!r) return 'Other';
  const pairs = [[/venue/, 'Venue'], [/cater|crew meal/, 'Catering'], [/coord/, 'Coordinator'], [/photo ?(and|&) ?vid|photo.?video|story|videograph/, 'Photo & Video'], [/make ?up|hmua|hair/, 'Hair & Makeup'], [/gown|attire|suit|barong|tux/, 'Attire'], [/flor|styl|decor|ceiling|tunnel/, 'Flowers & Decor'], [/light|sound|led|projector/, 'Lights & Sounds'], [/band|music|singer|dj/, 'Band / DJ'], [/host|emcee/, 'Host / Emcee'], [/cake|dessert|grazing/, 'Cake & Desserts'], [/lechon|food cart|cart/, 'Food Cart / Station'], [/coffee|bar|drink/, 'Coffee / Drinks'], [/photo ?booth|selfie|magazine/, 'Photobooth'], [/guestbook/, 'Video Guestbook'], [/paint/, 'Live Painter'], [/firework/, 'Fireworks'], [/invit|print/, 'Invitations & Prints'], [/souvenir|giveaway/, 'Souvenirs'], [/ring/, 'Rings'], [/car|vehicle|transpo/, 'Transportation'], [/hotel|accom|airbnb/, 'Accommodation'], [/church|officiant|priest|pastor/, 'Church / Officiant']];
  const hit = pairs.find(([re]) => re.test(r)); return hit ? hit[1] : 'Other';
}
const yes = (v) => /^(y|yes|✓|✔|x|1|true)$/i.test(String(v || '').trim()) || num(v) > 0;
function openMapper({ wb, sheet, title, fields, sheetHint, onImport, extra = '' }) {
  const name = sheet || wb.SheetNames.find(n => sheetHint.test(n)) || wb.SheetNames[0];
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: '', raw: false });
  let hi = rows.findIndex(r => r.filter(c => String(c).trim()).length >= 2);
  if (hi < 0) hi = 0;
  const headers = (rows[hi] || []).map(h => String(h).trim());
  const data = rows.slice(hi + 1).filter(r => r.some(c => String(c).trim()));
  const guess = (re) => { const i = headers.findIndex(h => re.test(h)); return i < 0 ? '' : String(i); };
  openModal(`<div class="modal-head"><div style="flex:1"><h2>${esc(title)}</h2><p class="small muted" style="margin:6px 0 0">${data.length} rows found in “${esc(name)}”. Check which column is which - we guessed for you.</p></div><button class="icon-btn" data-act="closeModal">${ic('x')}</button></div>
    <div class="modal-body grid g2">${wb.SheetNames.length > 1 ? `<label class="field spanall">Sheet<select id="mapSheet">${wb.SheetNames.map(n => `<option ${n === name ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : ''}
    ${fields.map(([k, label, re]) => `<label class="field">${label}<select data-map="${k}"><option value=""> - skip - </option>${headers.map((h, i) => `<option value="${i}" ${String(i) === guess(re) ? 'selected' : ''}>${esc(h || 'Column ' + (i + 1))}</option>`).join('')}</select></label>`).join('')}${extra}</div>
    <div class="modal-foot"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" id="mapGo">Import</button></div>`, {
    wide: true, onMount: (m) => {
      const s = $('#mapSheet', m); s && s.addEventListener('change', () => openMapper({ wb, sheet: s.value, title, fields, sheetHint, onImport, extra }));
      $('#mapGo', m).onclick = () => { const map = {}; $$('[data-map]', m).forEach(x => { if (x.value !== '') map[x.dataset.map] = +x.value; }); onImport(data, map, m); };
    }
  });
}
ACTIONS.importSuppliers = async () => {
  const file = await pickFile('.xlsx,.xls,.csv'); if (!file) return;
  let wb; try { wb = XLSX.read(await file.arrayBuffer(), { type: 'array' }); } catch (e) { return toast('Could not read that file. Save it as .xlsx or .csv and try again.'); }
  openMapper({
    wb, title: 'Import suppliers', sheetHint: /supplier|vendor/i,
    fields: [['type', 'Type of supplier', /^(supplier|type|category|service)/i], ['name', 'Business name *', /represent|business|company|name/i], ['contactPerson', 'Contact person', /contact person|rep name/i], ['phone', 'Contact number', /contact n|phone|mobile|number|cp/i], ['facebook', 'Facebook / page', /facebook|page|link|ig|instagram/i], ['email', 'Email', /e-?mail/i], ['crew', 'Crew head count', /head ?count|crew|pax/i], ['mealB', 'Breakfast', /b(reak)?fast/i], ['mealL', 'Lunch', /lunch/i], ['mealD', 'Dinner', /dinner/i], ['price', 'Price', /price|amount|total|rate/i]],
    onImport: (data, map) => {
      if (map.name === undefined && map.type === undefined) return toast('Choose at least the business name column');
      let n = 0;
      data.forEach(r => {
        const get = (k) => map[k] === undefined ? '' : String(r[map[k]] ?? '').trim();
        const nm = get('name'), type = get('type');
        if (!nm && !type) return; if (/^(total|note|\d+\.)/i.test(type || nm)) return;
        if (/^(none|n\/?a|tbd|diy|-)$/i.test(nm)) return;
        S.suppliers.push({ id: uid('v'), name: nm || type, type: matchType(type || nm), status: 'Booked', contactPerson: get('contactPerson'), phone: get('phone'), facebook: get('facebook'), email: get('email'), crew: num(get('crew')) || '', mealB: yes(get('mealB')), mealL: yes(get('mealL')), mealD: yes(get('mealD')), price: num(get('price')) || '', notes: type && matchType(type) === 'Other' ? type : '', releasedBy: 'coord', payments: [] });
        n++;
      });
      save(); closeModal(); render(); toast(`Imported ${n} suppliers - add prices and payment schedules when ready`);
    }
  });
};
