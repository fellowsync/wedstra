// Wedstra seat planner - drag tables, drag guests onto seats, zoom & pan
/* global S, save, esc, ic, uid, initials, render, toast, confirmBox, $, $$ */
const SEAT = { zoom: 0.9, pan: { x: 40, y: 30 }, sel: null, includeMaybe: false, q: '', fitted: false };
const SHAPES = {
  round: { w: 150, h: 150, seats: 8, label: 'Round' },
  rect: { w: 220, h: 90, seats: 8, label: 'Rectangle' },
  square: { w: 130, h: 130, seats: 8, label: 'Square' },
  banquet: { w: 420, h: 80, seats: 16, label: 'Long / Banquet' },
  sweetheart: { w: 160, h: 70, seats: 2, label: 'Couple' },
  marker: { w: 200, h: 110, seats: 0, label: 'Area' }
};
const MARKERS = ['Stage', 'Dance Floor', 'Entrance', 'Buffet', 'Bar', 'Photo Booth', 'Cake Table', 'Gift Table', 'Band / DJ', 'Restroom'];

function seatPositions(t) {
  const n = (t.seats || []).length, w = t.w, h = t.h, gap = 24, out = [];
  if (!n) return out;
  if (t.shape === 'round') {
    const r = Math.max(w, h) / 2 + gap;
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; out.push([w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a)]); }
  } else if (t.shape === 'square') {
    const per = [0, 0, 0, 0]; for (let i = 0; i < n; i++) per[i % 4]++;
    const sides = [[0, -gap, w, 0], [w + gap, 0, 0, h], [w, h + gap, -w, 0], [-gap, h, 0, -h]];
    sides.forEach(([x0, y0, dx, dy], s) => { for (let i = 0; i < per[s]; i++) { const f = (i + 1) / (per[s] + 1); out.push([x0 + dx * f, y0 + dy * f]); } });
  } else if (t.shape === 'sweetheart') {
    for (let i = 0; i < n; i++) out.push([(w * (i + 1)) / (n + 1), -gap]);
  } else {
    const top = Math.ceil(n / 2), bot = n - top;
    for (let i = 0; i < top; i++) out.push([(w * (i + 1)) / (top + 1), -gap]);
    for (let i = 0; i < bot; i++) out.push([(w * (i + 1)) / (bot + 1), h + gap]);
  }
  return out;
}
const guestById = (id) => S.guests.find(g => g.id === id);
const seatedIds = () => new Set(S.seating.tables.flatMap(t => t.seats || []).filter(Boolean));
function seatableGuests() {
  const ok = SEAT.includeMaybe ? ['Attending', 'Invited', 'No Reply'] : ['Attending'];
  return S.guests.filter(g => ok.includes(g.rsvp));
}
function unseated() {
  const s = seatedIds();
  return seatableGuests().filter(g => !s.has(g.id)).filter(g => !SEAT.q || (g.name + ' ' + (g.household || '')).toLowerCase().includes(SEAT.q.toLowerCase()))
    .sort((a, b) => (a.household || a.name).localeCompare(b.household || b.name) || a.name.localeCompare(b.name));
}

function viewSeating() {
  const tables = S.seating.tables;
  const sel = tables.find(t => t.id === SEAT.sel);
  const un = unseated();
  const totalSeats = tables.reduce((n, t) => n + (t.seats || []).length, 0);
  const seated = seatedIds().size;
  return `
  <div class="page-head" style="margin-bottom:12px"><div class="grow"><h1>Seat planner</h1><p>Add tables, then drag guests from the left onto a seat. Drag tables to move them. Scroll to zoom, drag the background to move around.</p></div>
    <span class="pill accent">${seated} seated · ${totalSeats - seated} empty seats · ${unseated().length} without a seat</span>
  </div>
  <div class="seat-wrap" id="seatWrap">
    <div class="seat-side" id="seatPool">
      <div class="lbl">Add a table</div>
      <div class="shape-btns">${['round', 'rect', 'square', 'banquet', 'sweetheart'].map(s => `<button class="btn" data-act="seatAdd" data-shape="${s}">${{ round: '◯', rect: '▭', square: '▢', banquet: '▬', sweetheart: '♡' }[s]} ${SHAPES[s].label}</button>`).join('')}</div>
      <div class="lbl">Add an area</div>
      <select data-chg="seatAddMarker"><option value="">Stage, dance floor, entrance…</option>${MARKERS.map(m => `<option>${m}</option>`).join('')}</select>
      <div class="lbl" style="display:flex;justify-content:space-between;align-items:center"><span>Guests without a seat · ${un.length}</span></div>
      <input type="search" placeholder="Search guests…" value="${esc(SEAT.q)}" data-chg="seatSearch" style="margin-bottom:8px">
      <label class="check small" style="margin-bottom:10px"><input type="checkbox" ${SEAT.includeMaybe ? 'checked' : ''} data-chg="seatMaybe"> Include guests who haven't replied</label>
      <button class="btn sm" style="width:100%;justify-content:center;margin-bottom:10px" data-act="seatAuto">${ic('wand')} Auto-seat by household</button>
      <div id="poolDrop" style="min-height:60px;padding:4px;border-radius:10px;border:1px dashed var(--line)">
        ${un.map(g => `<div class="guest-chip" draggable="true" data-guest="${g.id}"><span class="av">${esc(initials(g.name))}</span><span>${esc(g.name)}</span><span class="hh">${esc(g.household || '')}</span></div>`).join('') || `<div class="small muted" style="padding:10px;text-align:center">${S.guests.length ? 'Everyone has a seat 🎉' : 'Add guests in the Guest list first. Only guests marked “Attending” appear here.'}</div>`}
      </div>
      <div class="tiny muted" style="margin-top:6px">Tip: drag a seated guest back here to remove them from a seat.</div>
    </div>
    <div class="seat-canvas" id="seatCanvas">
      <div class="seat-find"><input type="search" id="seatFind" placeholder="Find a guest's seat…"><div class="res hidden" id="seatFindRes"></div></div>
      <div class="seat-toolbar"><button class="icon-btn" data-act="seatZoom" data-d="-1" title="Zoom out">−</button><span class="small" id="zPct" style="width:42px;text-align:center">${Math.round(SEAT.zoom * 100)}%</span><button class="icon-btn" data-act="seatZoom" data-d="1" title="Zoom in">+</button><button class="btn sm" data-act="seatFit">Fit</button><button class="btn sm" data-act="go" data-page="print">${ic('printer')} Print</button><button class="btn sm primary" data-act="shareSeats">${ic('globe')} Share with guests</button></div>
      <div class="seat-world" id="seatWorld" style="transform:translate(${SEAT.pan.x}px,${SEAT.pan.y}px) scale(${SEAT.zoom})">
        ${tables.map(tableHtml).join('')}
      </div>
      ${tables.length ? '' : '<div style="position:absolute;inset:0;display:grid;place-items:center;pointer-events:none"><div class="empty"><div class="big">Your floor plan is empty</div><p>Click “Round” on the left to add your first table.</p></div></div>'}
    </div>
    ${sel ? seatPanel(sel) : ''}
  </div>`;
}
function tableHtml(t) {
  const pos = seatPositions(t);
  const filled = (t.seats || []).filter(Boolean).length;
  const radius = t.shape === 'round' ? '50%' : t.shape === 'marker' ? '10px' : '12px';
  return `<div class="s-table ${t.shape === 'marker' ? 'marker' : ''} ${t.dashed ? 'dashed' : ''} ${SEAT.sel === t.id ? 'sel' : ''}" data-table="${t.id}" style="left:${t.x}px;top:${t.y}px;width:${t.w}px;height:${t.h}px;transform:rotate(${t.rot || 0}deg)">
    <div class="top" style="border-radius:${radius}"><div><div class="nm">${esc(t.name)}</div>${t.shape === 'marker' ? '' : `<div class="ct">${filled}/${t.seats.length}</div>`}</div></div>
    ${pos.map(([x, y], i) => { const g = t.seats[i] && guestById(t.seats[i]); return `<div class="s-seat ${g ? 'filled' : ''}" data-seat="${i}" data-tid="${t.id}" ${g ? `draggable="true" data-guest="${g.id}" data-name="${esc(g.name)}"` : ''} style="left:${x}px;top:${y}px;transform:rotate(${-(t.rot || 0)}deg)">${g ? esc(initials(g.name)) : i + 1}</div>`; }).join('')}
  </div>`;
}
function seatPanel(t) {
  const isMarker = t.shape === 'marker';
  const options = (cur) => `<option value=""> - empty - </option>` + [...(cur ? [guestById(cur)].filter(Boolean) : []), ...unseatedAll()].map(g => `<option value="${g.id}" ${g.id === cur ? 'selected' : ''}>${esc(g.name)}</option>`).join('');
  return `<div class="seat-panel">
    <div class="row" style="justify-content:space-between;margin-bottom:10px"><h3>${isMarker ? 'Area' : 'Table'}</h3><button class="icon-btn" data-act="seatDeselect">${ic('x')}</button></div>
    <label class="field" style="margin-bottom:10px">Name<input type="text" value="${esc(t.name)}" data-chg="seatName"></label>
    ${isMarker ? `<label class="check" style="margin-bottom:10px"><input type="checkbox" ${t.dashed ? 'checked' : ''} data-chg="seatDashed"> Dashed outline</label>` : `<div class="field" style="margin-bottom:10px"><span>Seats</span><div class="row"><button class="btn sm" data-act="seatCount" data-d="-1">−</button><b style="min-width:28px;text-align:center">${t.seats.length}</b><button class="btn sm" data-act="seatCount" data-d="1">+</button></div></div>`}
    <label class="field" style="margin-bottom:10px">Rotate <span class="hint">${t.rot || 0}°</span><input type="range" min="0" max="345" step="15" value="${t.rot || 0}" data-chg="seatRot"></label>
    <label class="field" style="margin-bottom:10px">Size<input type="range" min="60" max="${t.shape === 'banquet' ? 900 : 420}" step="10" value="${t.w}" data-chg="seatSize"></label>
    <div class="row" style="margin-bottom:14px"><button class="btn sm" data-act="seatDup">${ic('copy')} Duplicate</button><button class="btn sm danger" data-act="seatDel">${ic('trash')} Delete</button></div>
    ${isMarker ? '' : `<div class="lbl" style="font-size:11px;text-transform:uppercase;letter-spacing:.6px;color:var(--muted);font-weight:700;margin-bottom:8px">Who sits here</div>
      ${t.seats.map((gid, i) => `<div class="row" style="margin-bottom:6px;flex-wrap:nowrap"><span class="small muted" style="width:20px">${i + 1}</span><select data-chg="seatAssign" data-idx="${i}" style="padding:6px 8px;font-size:12.5px">${options(gid)}</select></div>`).join('')}
      <button class="btn sm" data-act="seatClear" style="margin-top:6px">Clear all seats</button>`}
  </div>`;
}
function unseatedAll() { const s = seatedIds(); return seatableGuests().filter(g => !s.has(g.id)).sort((a, b) => a.name.localeCompare(b.name)); }

function applySeatTransform() {
  const w = $('#seatWorld'); if (w) w.style.transform = `translate(${SEAT.pan.x}px,${SEAT.pan.y}px) scale(${SEAT.zoom})`;
  const z = $('#zPct'); if (z) z.textContent = Math.round(SEAT.zoom * 100) + '%';
}
function seatFit() {
  const c = $('#seatCanvas'); const ts = S.seating.tables; if (!c || !ts.length) return;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  ts.forEach(t => { minX = Math.min(minX, t.x - 40); minY = Math.min(minY, t.y - 40); maxX = Math.max(maxX, t.x + t.w + 40); maxY = Math.max(maxY, t.y + t.h + 40); });
  const r = c.getBoundingClientRect();
  SEAT.zoom = Math.max(0.25, Math.min(1.4, Math.min(r.width / (maxX - minX), (r.height - 50) / (maxY - minY))));
  SEAT.pan = { x: (r.width - (maxX - minX) * SEAT.zoom) / 2 - minX * SEAT.zoom, y: 50 + (r.height - 50 - (maxY - minY) * SEAT.zoom) / 2 - minY * SEAT.zoom };
  applySeatTransform();
}
function assignSeat(tid, idx, gid) {
  S.seating.tables.forEach(t => { t.seats = t.seats.map(x => (x === gid ? null : x)); });
  const t = S.seating.tables.find(x => x.id === tid); if (!t) return;
  t.seats[idx] = gid || null;
}
function autoSeat() {
  const groups = {};
  unseatedAll().forEach(g => { const k = g.household || g.id; (groups[k] = groups[k] || []).push(g); });
  const list = Object.values(groups).sort((a, b) => b.length - a.length);
  let placed = 0;
  const tables = S.seating.tables.filter(t => t.shape !== 'marker' && t.shape !== 'sweetheart');
  for (const grp of list) {
    let t = tables.find(t => t.seats.filter(x => !x).length >= grp.length) || tables.find(t => t.seats.some(x => !x));
    for (const g of grp) {
      if (!t || !t.seats.some(x => !x)) t = tables.find(t => t.seats.some(x => !x));
      if (!t) break;
      t.seats[t.seats.findIndex(x => !x)] = g.id; placed++;
    }
  }
  return placed;
}

function mountSeating() {
  const canvas = $('#seatCanvas'); if (!canvas) return;
  if (!SEAT.fitted && S.seating.tables.length) { SEAT.fitted = true; requestAnimationFrame(seatFit); }
  let drag = null;
  const toWorld = (cx, cy) => { const r = canvas.getBoundingClientRect(); return [(cx - r.left - SEAT.pan.x) / SEAT.zoom, (cy - r.top - SEAT.pan.y) / SEAT.zoom]; };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('.seat-toolbar,.seat-find,.s-seat')) return;
    const tEl = e.target.closest('.s-table');
    if (tEl) {
      const t = S.seating.tables.find(x => x.id === tEl.dataset.table);
      const [wx, wy] = toWorld(e.clientX, e.clientY);
      drag = { kind: 'table', t, el: tEl, dx: wx - t.x, dy: wy - t.y, moved: false };
    } else {
      drag = { kind: 'pan', sx: e.clientX, sy: e.clientY, px: SEAT.pan.x, py: SEAT.pan.y, moved: false };
      canvas.classList.add('panning');
    }
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (drag.kind === 'pan') {
      SEAT.pan.x = drag.px + e.clientX - drag.sx; SEAT.pan.y = drag.py + e.clientY - drag.sy;
      if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 3) drag.moved = true;
      applySeatTransform();
    } else {
      const [wx, wy] = toWorld(e.clientX, e.clientY);
      const nx = Math.round((wx - drag.dx) / 10) * 10, ny = Math.round((wy - drag.dy) / 10) * 10;
      if (nx !== drag.t.x || ny !== drag.t.y) drag.moved = true;
      drag.t.x = nx; drag.t.y = ny; drag.el.style.left = nx + 'px'; drag.el.style.top = ny + 'px';
    }
  });
  const end = () => {
    if (!drag) return;
    canvas.classList.remove('panning');
    if (drag.kind === 'table') { save(); if (!drag.moved || SEAT.sel !== drag.t.id) { SEAT.sel = drag.t.id; render(); } }
    else if (!drag.moved && SEAT.sel) { SEAT.sel = null; render(); }
    drag = null;
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const r = canvas.getBoundingClientRect(); const mx = e.clientX - r.left, my = e.clientY - r.top;
    const old = SEAT.zoom; SEAT.zoom = Math.max(0.2, Math.min(2.5, old * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
    SEAT.pan.x = mx - (mx - SEAT.pan.x) * (SEAT.zoom / old); SEAT.pan.y = my - (my - SEAT.pan.y) * (SEAT.zoom / old);
    applySeatTransform();
  }, { passive: false });

  // drag & drop guests
  const wrap = $('#seatWrap');
  wrap.addEventListener('dragstart', (e) => {
    const g = e.target.closest('[data-guest]'); if (!g) return;
    e.dataTransfer.setData('text/plain', g.dataset.guest); e.dataTransfer.effectAllowed = 'move';
  });
  wrap.addEventListener('dragover', (e) => {
    const seat = e.target.closest('.s-seat'), pool = e.target.closest('#poolDrop');
    if (seat || pool) { e.preventDefault(); $$('.s-seat.over').forEach(x => x.classList.remove('over')); seat && seat.classList.add('over'); }
  });
  wrap.addEventListener('dragleave', (e) => { const s = e.target.closest('.s-seat'); s && s.classList.remove('over'); });
  wrap.addEventListener('drop', (e) => {
    const gid = e.dataTransfer.getData('text/plain'); if (!gid) return;
    const seat = e.target.closest('.s-seat'), pool = e.target.closest('#poolDrop');
    e.preventDefault();
    if (seat) {
      const t = S.seating.tables.find(x => x.id === seat.dataset.tid); const idx = +seat.dataset.seat;
      const occupant = t.seats[idx];
      // swap if dropping a seated guest onto an occupied seat
      let from = null; S.seating.tables.forEach(tt => tt.seats.forEach((x, i) => { if (x === gid) from = [tt, i]; }));
      assignSeat(t.id, idx, gid);
      if (occupant && occupant !== gid && from) from[0].seats[from[1]] = occupant;
    } else if (pool) {
      S.seating.tables.forEach(t => { t.seats = t.seats.map(x => (x === gid ? null : x)); });
    }
    save(); render();
  });
  // seat hover tooltip + click select
  let tip = null;
  wrap.addEventListener('mouseover', (e) => {
    const s = e.target.closest('.s-seat[data-name]'); if (!s) return;
    tip = document.createElement('div'); tip.className = 'seat-tip'; tip.textContent = s.dataset.name; document.body.appendChild(tip);
    const r = s.getBoundingClientRect(); tip.style.left = r.left + r.width / 2 - tip.offsetWidth / 2 + 'px'; tip.style.top = r.top - 30 + 'px';
  });
  wrap.addEventListener('mouseout', (e) => { if (e.target.closest('.s-seat') && tip) { tip.remove(); tip = null; } });
  wrap.addEventListener('click', (e) => { const s = e.target.closest('.s-seat'); if (s) { tip && tip.remove(); SEAT.sel = s.dataset.tid; render(); } });

  // find guest
  const find = $('#seatFind'), res = $('#seatFindRes');
  find.addEventListener('input', () => {
    const q = find.value.trim().toLowerCase();
    if (!q) { res.classList.add('hidden'); return; }
    const hits = [];
    S.seating.tables.forEach(t => t.seats.forEach((gid, i) => { const g = gid && guestById(gid); if (g && g.name.toLowerCase().includes(q)) hits.push({ g, t, i }); }));
    res.innerHTML = hits.slice(0, 12).map(h => `<div data-find="${h.t.id}:${h.i}">${esc(h.g.name)} <span class="muted small">· ${esc(h.t.name)}</span></div>`).join('') || '<div class="muted">No seated guest found</div>';
    res.classList.remove('hidden');
  });
  res.addEventListener('click', (e) => {
    const d = e.target.closest('[data-find]'); if (!d) return;
    const [tid, i] = d.dataset.find.split(':');
    const t = S.seating.tables.find(x => x.id === tid); const r = canvas.getBoundingClientRect();
    SEAT.zoom = Math.max(SEAT.zoom, 1); SEAT.pan = { x: r.width / 2 - (t.x + t.w / 2) * SEAT.zoom, y: r.height / 2 - (t.y + t.h / 2) * SEAT.zoom };
    applySeatTransform(); res.classList.add('hidden');
    const el = $(`.s-seat[data-tid="${tid}"][data-seat="${i}"]`); el && el.classList.add('found');
  });
}

function findFreeSpot(w, h) {
  const c = $('#seatCanvas').getBoundingClientRect();
  const cx = (c.width / 2 - SEAT.pan.x) / SEAT.zoom - w / 2, cy = (c.height / 2 - SEAT.pan.y) / SEAT.zoom - h / 2;
  const m = 50, hits = (x, y) => S.seating.tables.some(t => x - m < t.x + t.w + m && x + w + m > t.x - m && y - m < t.y + t.h + m && y + h + m > t.y - m);
  for (let r = 0; r < 40; r++) {
    for (let a = 0; a < Math.max(1, r * 6); a++) {
      const ang = (a / Math.max(1, r * 6)) * Math.PI * 2, x = Math.round((cx + Math.cos(ang) * r * 60) / 10) * 10, y = Math.round((cy + Math.sin(ang) * r * 60) / 10) * 10;
      if (!hits(x, y)) return [x, y];
    }
  }
  return [Math.round(cx / 10) * 10, Math.round(cy / 10) * 10];
}

// actions
Object.assign(ACTIONS, {
  seatAdd: (el) => {
    const shape = el.dataset.shape, d = SHAPES[shape], n = S.seating.tables.filter(t => t.shape !== 'marker').length;
    const [x, y] = findFreeSpot(d.w, d.h);
    const t = { id: uid('tb'), shape, name: shape === 'sweetheart' ? 'Couple' : 'Table ' + (n + 1), x, y, w: d.w, h: d.h, rot: 0, seats: new Array(d.seats).fill(null) };
    S.seating.tables.push(t); SEAT.sel = t.id; save(); render();
  },
  seatZoom: (el) => { SEAT.zoom = Math.max(0.2, Math.min(2.5, SEAT.zoom * (el.dataset.d === '1' ? 1.2 : 1 / 1.2))); applySeatTransform(); },
  seatFit: () => seatFit(),
  seatDeselect: () => { SEAT.sel = null; render(); },
  seatCount: (el) => {
    const t = S.seating.tables.find(x => x.id === SEAT.sel);
    if (el.dataset.d === '1') t.seats.push(null);
    else if (t.seats.length > 1) { const last = t.seats.pop(); if (last) toast(`${(guestById(last) || {}).name} moved back to “without a seat”`); }
    save(); render();
  },
  seatDup: () => {
    const t = S.seating.tables.find(x => x.id === SEAT.sel);
    const c = { ...t, id: uid('tb'), name: t.name.replace(/\d+$/, m => +m + 1) === t.name ? t.name + ' copy' : t.name.replace(/\d+$/, m => S.seating.tables.length + 1), x: t.x + 40, y: t.y + 40, seats: t.seats.map(() => null) };
    S.seating.tables.push(c); SEAT.sel = c.id; save(); render();
  },
  seatDel: async () => {
    const t = S.seating.tables.find(x => x.id === SEAT.sel);
    if (!(await confirmBox('Delete ' + t.name + '?', 'Guests at this table go back to “without a seat”.', 'Delete'))) return;
    S.seating.tables = S.seating.tables.filter(x => x.id !== t.id); SEAT.sel = null; save(); render();
  },
  seatClear: () => { const t = S.seating.tables.find(x => x.id === SEAT.sel); t.seats = t.seats.map(() => null); save(); render(); },
  seatAuto: () => {
    if (!S.seating.tables.some(t => t.shape !== 'marker')) return toast('Add some tables first');
    const n = autoSeat(); save(); render(); toast(n ? `Seated ${n} guest${n > 1 ? 's' : ''}, families kept together where possible` : 'No empty seats or no guests to seat');
  }
});
Object.assign(CHANGES, {
  seatName: (el) => { const t = S.seating.tables.find(x => x.id === SEAT.sel); t.name = el.value; save(); const n = $(`.s-table[data-table="${t.id}"] .nm`); if (n) n.textContent = t.name; },
  seatDashed: (el) => { const t = S.seating.tables.find(x => x.id === SEAT.sel); t.dashed = el.checked; save(); render(); },
  seatRot: (el) => { const t = S.seating.tables.find(x => x.id === SEAT.sel); t.rot = +el.value; save(); render(); },
  seatSize: (el) => { const t = S.seating.tables.find(x => x.id === SEAT.sel); const r = t.h / t.w; t.w = +el.value; t.h = Math.round(t.w * r); save(); render(); },
  seatAssign: (el) => { assignSeat(SEAT.sel, +el.dataset.idx, el.value); save(); render(); },
  seatSearch: (el) => { SEAT.q = el.value; render(); const s = $('[data-chg="seatSearch"]'); s.focus(); s.setSelectionRange(s.value.length, s.value.length); },
  seatMaybe: (el) => { SEAT.includeMaybe = el.checked; render(); },
  seatAddMarker: (el) => {
    if (!el.value) return;
    const d = SHAPES.marker, w = el.value === 'Stage' ? 360 : d.w, [x, y] = findFreeSpot(w, d.h);
    const t = { id: uid('tb'), shape: 'marker', name: el.value, dashed: el.value === 'Entrance', x, y, w, h: d.h, rot: 0, seats: [] };
    S.seating.tables.push(t); SEAT.sel = t.id; save(); render();
  }
});

// floor plan as SVG for printing
function seatingSVG() {
  const ts = S.seating.tables; if (!ts.length) return '';
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  ts.forEach(t => { minX = Math.min(minX, t.x - 50); minY = Math.min(minY, t.y - 50); maxX = Math.max(maxX, t.x + t.w + 50); maxY = Math.max(maxY, t.y + t.h + 50); });
  const parts = ts.map(t => {
    const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
    const body = t.shape === 'round' ? `<ellipse cx="${cx}" cy="${cy}" rx="${t.w / 2}" ry="${t.h / 2}" fill="#fff" stroke="#555" stroke-width="2"/>`
      : `<rect x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}" rx="${t.shape === 'marker' ? 8 : 10}" fill="${t.shape === 'marker' ? '#f1f1f1' : '#fff'}" stroke="#555" stroke-width="2" ${t.dashed ? 'stroke-dasharray="8 6"' : ''}/>`;
    const seats = seatPositions(t).map(([x, y], i) => { const g = t.seats[i] && guestById(t.seats[i]); return `<circle cx="${t.x + x}" cy="${t.y + y}" r="15" fill="${g ? '#333' : '#fff'}" stroke="#555" stroke-width="1.5"/><text x="${t.x + x}" y="${t.y + y + 4}" font-size="10" text-anchor="middle" fill="${g ? '#fff' : '#777'}" font-family="sans-serif" transform="rotate(${-(t.rot || 0)} ${t.x + x} ${t.y + y})">${g ? esc(initials(g.name)) : i + 1}</text>`; }).join('');
    return `<g transform="rotate(${t.rot || 0} ${cx} ${cy})">${body}${seats}<text x="${cx}" y="${cy + 5}" font-size="15" text-anchor="middle" font-family="Ultra,Georgia,serif" fill="#222" transform="rotate(${-(t.rot || 0)} ${cx} ${cy})">${esc(t.name)}</text></g>`;
  }).join('');
  return `<svg viewBox="${minX} ${minY} ${maxX - minX} ${maxY - minY}" style="width:100%;max-height:230mm" xmlns="http://www.w3.org/2000/svg">${parts}</svg>`;
}
