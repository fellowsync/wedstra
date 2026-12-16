// Wedstra sharing: guest seat finder (view-only), and the hidden Owner Studio
// (seat-finder export for hosting, starter wedding website and invitation built from a client's .wedstra file)
/* global S, esc, ic, $, $$, toast, openModal, closeModal, ACTIONS, IS_APP, VOW_CONFIG, LICENSE, THEMES, seatPositions, fmtDate, fmtTime, coupleNames, render, openExternal, mix, lum */

// ---------- data extraction (works on any plan object, not just the open one) ----------
function planPalette(d) {
  const th = (d.setup && d.setup.theme) || {};
  let t;
  if (th.preset === 'custom' && th.custom) t = { ...THEMES.vowzy, ...th.custom };
  else t = { ...(THEMES[th.preset] || THEMES.vowzy) };
  if (th.accent) t.accent = th.accent;
  const pop = t.pop || t.accent;
  const dark = lum(t.bg) < .2;
  return { bg: t.bg, ink: t.ink, accent: t.accent, pop, surface: dark ? mix(t.bg, '#ffffff', .07) : '#ffffff', muted: mix(t.ink, t.bg, .45), line: mix(t.bg, t.ink, dark ? .2 : .12), soft: mix(dark ? t.bg : '#ffffff', t.accent, .16), dark };
}
const names = (d) => [d.setup.partner1, d.setup.partner2].filter(Boolean).join(' & ') || 'Our Wedding';
function seatData(d) {
  const guest = (id) => (d.guests || []).find(g => g.id === id);
  const tables = ((d.seating && d.seating.tables) || []).map(t => {
    const cx = t.x + t.w / 2, cy = t.y + t.h / 2, a = (t.rot || 0) * Math.PI / 180;
    const seats = seatPositions(t).map(([px, py], i) => {
      const lx = t.x + px - cx, ly = t.y + py - cy;
      const g = t.seats[i] && guest(t.seats[i]);
      return { x: Math.round(cx + lx * Math.cos(a) - ly * Math.sin(a)), y: Math.round(cy + lx * Math.sin(a) + ly * Math.cos(a)), n: g ? g.name : '' };
    });
    return { name: t.name, shape: t.shape, x: t.x, y: t.y, w: t.w, h: t.h, rot: t.rot || 0, dashed: !!t.dashed, seats };
  });
  return { couple: names(d), date: d.setup.weddingDate ? fmtDate(d.setup.weddingDate, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : '', venue: d.setup.venue || '', logo: d.setup.logo || '', mono: d.setup.monogram || ((d.setup.partner1 || 'A')[0] + '&' + (d.setup.partner2 || 'B')[0]).toUpperCase(), pal: planPalette(d), tables };
}

// ---------- the guest seat finder (self-contained: this exact function is copied into the exported page) ----------
function mountSeatFinder(root, D) {
  const P = D.pal;
  const css = `
  .sf{--bg:${P.bg};--ink:${P.ink};--acc:${P.accent};--pop:${P.pop};--card:${P.surface};--muted:${P.muted};--line:${P.line};--soft:${P.soft};position:relative;height:100%;min-height:520px;display:flex;flex-direction:column;background:var(--bg);color:var(--ink);font-family:'Slabo 27px',Rockwell,Georgia,serif;overflow:hidden}
  .sf *{box-sizing:border-box}
  .sf-head{text-align:center;padding:26px 18px 14px}
  .sf-mono{width:64px;height:64px;border-radius:50%;margin:0 auto 10px;display:grid;place-items:center;background:var(--card);color:var(--acc);font-family:Ultra,Georgia,serif;font-size:18px;overflow:hidden;box-shadow:0 4px 18px rgba(0,0,0,.08)}
  .sf-mono img{width:100%;height:100%;object-fit:cover}
  .sf-names{font-family:Ultra,Georgia,serif;font-size:clamp(26px,5vw,40px);line-height:1.08;margin:0;color:var(--ink)}
  .sf-date{color:var(--muted);margin-top:6px;font-size:15px}
  .sf-q{max-width:460px;margin:16px auto 0;position:relative}
  .sf-q input{width:100%;font:inherit;font-size:17px;padding:14px 18px 14px 46px;border-radius:999px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);outline:none;box-shadow:0 6px 24px rgba(0,0,0,.06);transition:border-color .2s,box-shadow .2s}
  .sf-q input:focus{border-color:var(--acc);box-shadow:0 0 0 4px var(--soft),0 6px 24px rgba(0,0,0,.06)}
  .sf-q svg{position:absolute;left:17px;top:50%;transform:translateY(-50%);width:18px;height:18px;color:var(--muted)}
  .sf-res{position:absolute;left:0;right:0;top:calc(100% + 6px);background:var(--card);border-radius:16px;box-shadow:0 14px 40px rgba(0,0,0,.14);overflow:hidden;z-index:5;text-align:left;opacity:0;transform:translateY(-4px);pointer-events:none;transition:opacity .2s,transform .2s}
  .sf-res.on{opacity:1;transform:none;pointer-events:auto}
  .sf-res button{display:flex;width:100%;justify-content:space-between;gap:10px;padding:12px 18px;border:0;background:none;font:inherit;font-size:15px;color:var(--ink);cursor:pointer;text-align:left}
  .sf-res button:hover,.sf-res button:focus{background:var(--soft);outline:none}
  .sf-res span{color:var(--muted);white-space:nowrap}
  .sf-map{flex:1;position:relative;min-height:320px;touch-action:none;cursor:grab}
  .sf-map:active{cursor:grabbing}
  .sf-map svg{position:absolute;inset:0;width:100%;height:100%;display:block}
  .sf-card{position:absolute;left:50%;bottom:18px;transform:translate(-50%,20px);opacity:0;background:var(--card);border-radius:20px;padding:16px 22px;box-shadow:0 18px 50px rgba(0,0,0,.18);text-align:center;min-width:260px;max-width:min(92%,440px);transition:opacity .5s ease,transform .6s cubic-bezier(.2,.8,.2,1);pointer-events:none}
  .sf-card.on{opacity:1;transform:translate(-50%,0);pointer-events:auto}
  .sf-card .k{font-size:12px;letter-spacing:1.4px;text-transform:uppercase;color:var(--muted)}
  .sf-card .t{font-family:Ultra,Georgia,serif;font-size:26px;color:var(--acc);margin:4px 0 2px}
  .sf-card .w{font-size:14px;color:var(--muted);line-height:1.45}
  .sf-zoom{position:absolute;right:14px;top:14px;display:flex;flex-direction:column;gap:6px}
  .sf-zoom button{width:38px;height:38px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);font-size:18px;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.06)}
  .sf-foot{text-align:center;font-size:12px;color:var(--muted);padding:8px 0 12px}
  @keyframes sfPulse{0%{r:20;opacity:.9}100%{r:52;opacity:0}}
  .sf-ping{animation:sfPulse 1.6s ease-out infinite;transform-box:fill-box}
  @media (prefers-reduced-motion:reduce){.sf-ping{animation:none}.sf-card{transition:none}}`;
  const e = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  root.innerHTML = `<style>${css}</style><div class="sf"><div class="sf-head"><div class="sf-mono">${D.logo ? `<img src="${D.logo}" alt="">` : e(D.mono)}</div><h1 class="sf-names">${e(D.couple)}</h1><div class="sf-date">${e(D.date)}${D.venue ? ' · ' + e(D.venue) : ''}</div>
    <div class="sf-q"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg><input type="search" placeholder="Type your name to find your seat" aria-label="Find your seat" autocomplete="off"><div class="sf-res" role="listbox"></div></div></div>
    <div class="sf-map"><svg role="img" aria-label="Seating plan"></svg><div class="sf-zoom"><button data-z="1.3" aria-label="Zoom in">+</button><button data-z="0.77" aria-label="Zoom out">−</button><button data-z="fit" aria-label="Show everything">⤢</button></div><div class="sf-card" aria-live="polite"></div></div>
    <div class="sf-foot">Made with Wedstra</div></div>`;
  const svg = root.querySelector('.sf-map svg'), map = root.querySelector('.sf-map'), input = root.querySelector('input'), res = root.querySelector('.sf-res'), card = root.querySelector('.sf-card');
  const T = D.tables;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  T.forEach(t => { [[t.x, t.y], [t.x + t.w, t.y + t.h], ...t.seats.map(s => [s.x, s.y])].forEach(([x, y]) => { minX = Math.min(minX, x - 40); minY = Math.min(minY, y - 40); maxX = Math.max(maxX, x + 40); maxY = Math.max(maxY, y + 40); }); });
  if (!T.length) { minX = 0; minY = 0; maxX = 800; maxY = 500; }
  const ini = (n) => n.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  let body = '';
  T.forEach((t, ti) => {
    const cx = t.x + t.w / 2, cy = t.y + t.h / 2, marker = t.shape === 'marker';
    const shape = t.shape === 'round' ? `<ellipse cx="${cx}" cy="${cy}" rx="${t.w / 2}" ry="${t.h / 2}"/>` : `<rect x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}" rx="${marker ? 10 : 12}"/>`;
    body += `<g class="tb" data-t="${ti}"><g transform="rotate(${t.rot} ${cx} ${cy})" fill="${marker ? P.soft : P.surface}" stroke="${P.line}" stroke-width="2.5" ${t.dashed ? 'stroke-dasharray="9 7"' : ''}>${shape}</g>
      <text x="${cx}" y="${cy + (marker ? 5 : 2)}" text-anchor="middle" font-family="Ultra,Georgia,serif" font-size="${marker ? 15 : 16}" fill="${marker ? P.muted : P.accent}">${e(t.name)}</text>${marker ? '' : `<text x="${cx}" y="${cy + 20}" text-anchor="middle" font-size="11" fill="${P.muted}">${t.seats.filter(s => s.n).length} guests</text>`}</g>`;
    t.seats.forEach((s, si) => { body += `<g class="st" data-t="${ti}" data-s="${si}"><circle cx="${s.x}" cy="${s.y}" r="15" fill="${s.n ? P.accent : P.surface}" stroke="${s.n ? P.accent : P.line}" stroke-width="2"/><text x="${s.x}" y="${s.y + 4}" text-anchor="middle" font-size="10" font-weight="700" fill="${s.n ? (P.dark ? P.ink : '#fff') : P.muted}">${s.n ? e(ini(s.n)) : si + 1}</text></g>`; });
  });
  svg.innerHTML = `<g id="sfw">${body}</g><g id="sfh"></g>`;
  // camera: center (cx, cy) in world units and scale (px per unit)
  let cam = { x: (minX + maxX) / 2, y: (minY + maxY) / 2, s: 1 }, anim = null;
  const size = () => { const r = map.getBoundingClientRect(); return { w: Math.max(1, r.width), h: Math.max(1, r.height) }; };
  const fitScale = () => { const { w, h } = size(); return Math.min(w / (maxX - minX), h / (maxY - minY)) * 0.95; };
  const apply = () => { const { w, h } = size(); svg.setAttribute('viewBox', `${cam.x - w / 2 / cam.s} ${cam.y - h / 2 / cam.s} ${w / cam.s} ${h / cam.s}`); };
  const fit = () => { cam = { x: (minX + maxX) / 2, y: (minY + maxY) / 2, s: fitScale() }; apply(); };
  const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function flyTo(x, y, s, ms = 1700, done) {
    cancelAnimationFrame(anim);
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { cam = { x, y, s }; apply(); done && done(); return; }
    const a = { ...cam }, { w } = size(); const dist = Math.hypot(x - a.x, y - a.y);
    const lift = Math.min(0.55, dist * Math.min(a.s, s) / (w * 1.2)); // zoom out a little on long trips, like a camera swooping
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / ms), k = ease(t);
      cam.x = a.x + (x - a.x) * k; cam.y = a.y + (y - a.y) * k;
      cam.s = Math.exp(Math.log(a.s) + (Math.log(s) - Math.log(a.s)) * k) * (1 - lift * Math.sin(Math.PI * t));
      apply();
      if (t < 1) anim = requestAnimationFrame(step); else done && done();
    };
    anim = requestAnimationFrame(step);
  }
  function showSeat(ti, si) {
    const t = T[ti], s = t.seats[si];
    const mates = t.seats.filter((x, i) => x.n && i !== si).map(x => x.n);
    root.querySelector('#sfh').innerHTML = '';
    card.classList.remove('on');
    const zs = Math.max(fitScale() * 2.6, 1.15);
    flyTo(s.x, s.y + 70 / zs, zs, 1700, () => { // keep the seat above the welcome card
      root.querySelector('#sfh').innerHTML = `<circle class="sf-ping" cx="${s.x}" cy="${s.y}" r="20" fill="none" stroke="${P.pop}" stroke-width="4"/><circle cx="${s.x}" cy="${s.y}" r="19" fill="none" stroke="${P.pop}" stroke-width="4"/>`;
      card.innerHTML = `<div class="k">Welcome, ${e(s.n.split(' ')[0])}</div><div class="t">${e(t.name)} · Seat ${si + 1}</div>${mates.length ? `<div class="w">Sharing the table with ${e(mates.slice(0, 8).join(', '))}${mates.length > 8 ? ' and ' + (mates.length - 8) + ' more' : ''}</div>` : ''}`;
      card.classList.add('on');
    });
  }
  const all = []; T.forEach((t, ti) => t.seats.forEach((s, si) => { if (s.n) all.push({ n: s.n, k: norm(s.n), ti, si }); }));
  function search() {
    const q = norm(input.value);
    if (q.length < 2) { res.classList.remove('on'); res.innerHTML = ''; return; }
    const parts = q.split(' ');
    const hits = all.filter(h => parts.every(p => h.k.split(' ').some(w => w.startsWith(p)) || h.k.includes(p))).slice(0, 8);
    res.innerHTML = hits.length ? hits.map(h => `<button data-t="${h.ti}" data-s="${h.si}"><b>${e(h.n)}</b><span>${e(T[h.ti].name)}</span></button>`).join('') : `<button disabled>No match yet - try your first or last name</button>`;
    res.classList.add('on');
  }
  input.addEventListener('input', search);
  input.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { const b = res.querySelector('button[data-t]'); b && b.click(); } if (ev.key === 'ArrowDown') { const b = res.querySelector('button[data-t]'); b && b.focus(); ev.preventDefault(); } });
  res.addEventListener('click', (ev) => { const b = ev.target.closest('button[data-t]'); if (!b) return; res.classList.remove('on'); input.value = b.querySelector('b').textContent; input.blur(); showSeat(+b.dataset.t, +b.dataset.s); });
  document.addEventListener('click', (ev) => { if (!root.querySelector('.sf-q').contains(ev.target)) res.classList.remove('on'); });
  // view-only navigation: drag to look around, wheel / pinch to zoom, tap a seat to see who sits there
  let drag = null; const pts = new Map();
  map.addEventListener('pointerdown', (ev) => { if (ev.target.closest('.sf-zoom,.sf-card')) return; map.setPointerCapture(ev.pointerId); pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); cancelAnimationFrame(anim); drag = { x: ev.clientX, y: ev.clientY, cx: cam.x, cy: cam.y, s: cam.s, d: 0, moved: false }; if (pts.size === 2) { const [p1, p2] = [...pts.values()]; drag.d = Math.hypot(p1.x - p2.x, p1.y - p2.y); } });
  map.addEventListener('pointermove', (ev) => {
    if (!drag || !pts.has(ev.pointerId)) return; pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (pts.size === 2 && drag.d) { const [p1, p2] = [...pts.values()]; cam.s = Math.max(fitScale() * .5, Math.min(6, drag.s * Math.hypot(p1.x - p2.x, p1.y - p2.y) / drag.d)); }
    else { cam.x = drag.cx - (ev.clientX - drag.x) / cam.s; cam.y = drag.cy - (ev.clientY - drag.y) / cam.s; }
    if (Math.abs(ev.clientX - drag.x) + Math.abs(ev.clientY - drag.y) > 4) drag.moved = true; apply();
  });
  const up = (ev) => {
    pts.delete(ev.pointerId); if (!drag) return;
    if (!drag.moved) { const g = document.elementFromPoint(ev.clientX, ev.clientY); const st = g && g.closest && g.closest('.st'); if (st) { const t = T[+st.dataset.t], s = t.seats[+st.dataset.s]; if (s.n) showSeat(+st.dataset.t, +st.dataset.s); } }
    if (!pts.size) drag = null;
  };
  map.addEventListener('pointerup', up); map.addEventListener('pointercancel', up);
  map.addEventListener('wheel', (ev) => { ev.preventDefault(); cancelAnimationFrame(anim); const r = map.getBoundingClientRect(), mx = ev.clientX - r.left - r.width / 2, my = ev.clientY - r.top - r.height / 2; const wx = cam.x + mx / cam.s, wy = cam.y + my / cam.s; cam.s = Math.max(fitScale() * .5, Math.min(6, cam.s * (ev.deltaY < 0 ? 1.12 : 1 / 1.12))); cam.x = wx - mx / cam.s; cam.y = wy - my / cam.s; apply(); }, { passive: false });
  root.querySelector('.sf-zoom').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.z === 'fit') { card.classList.remove('on'); flyTo((minX + maxX) / 2, (minY + maxY) / 2, fitScale(), 900); } else flyTo(cam.x, cam.y, Math.max(fitScale() * .5, Math.min(6, cam.s * +b.dataset.z)), 450); });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => apply()).observe(map);
  requestAnimationFrame(fit);
  return { flyToName: (n) => { const h = all.find(x => x.k.includes(norm(n))); if (h) showSeat(h.ti, h.si); } };
}

// ---------- exported pages ----------
async function fontCss() {
  let files = {};
  try {
    if (IS_APP) files = await window.vow.fonts();
    else for (const f of ['ultra-latin-400-normal.woff2', 'ultra-latin-ext-400-normal.woff2', 'slabo-27px-latin-400-normal.woff2', 'slabo-27px-latin-ext-400-normal.woff2']) { const b = await (await fetch('fonts/' + f)).arrayBuffer(); let s = ''; new Uint8Array(b).forEach(x => { s += String.fromCharCode(x); }); files[f] = btoa(s); }
  } catch (e) { return ''; }
  const face = (fam, f) => files[f] ? `@font-face{font-family:'${fam}';font-weight:400;font-display:swap;src:url(data:font/woff2;base64,${files[f]}) format('woff2');unicode-range:${f.includes('-ext-') ? 'U+0100-02BA,U+1E00-1EFF,U+20A0-20C0,U+2C60-2C7F,U+A720-A7FF' : 'U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+20AC,U+2122,U+FEFF'}}` : '';
  return face('Ultra', 'ultra-latin-ext-400-normal.woff2') + face('Ultra', 'ultra-latin-400-normal.woff2') + face('Slabo 27px', 'slabo-27px-latin-ext-400-normal.woff2') + face('Slabo 27px', 'slabo-27px-latin-400-normal.woff2');
}
const jsonForScript = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(new RegExp('\\u2028', 'g'), '\\u2028').replace(new RegExp('\\u2029', 'g'), '\\u2029');
function pageShell(title, fonts, bodyHtml, extraHead = '', script = '') {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title><style>${fonts}html,body{margin:0;height:100%}</style>${extraHead}</head><body>${bodyHtml}${script ? `<script>${script}</script>` : ''}</body></html>`;
}
async function buildSeatFinderHtml(d) {
  const D = seatData(d);
  return pageShell(`Find your seat - ${D.couple}`, await fontCss(), '<div id="seat-finder" style="height:100%"></div>', `<meta name="robots" content="noindex"><meta name="description" content="Find your seat at ${esc(D.couple)}'s wedding">`,
    `(${mountSeatFinder.toString()})(document.getElementById('seat-finder'), ${jsonForScript(D)});`);
}

// ---------- crew-meal form for booked suppliers (self-contained: supplier fills in crew count + meals needed) ----------
function crewData(d) {
  const ml = { B: 'Breakfast', L: 'Lunch', D: 'Dinner' };
  const menu = { B: [], L: [], D: [] };
  (d.crewMenu || []).forEach(x => { (menu[x.meal || 'L'] || menu.L).push(x.name); });
  const sup = (d.suppliers || []).filter(s => s.status === 'Booked').map(s => ({
    id: s.id, name: s.name || 'Supplier', cat: s.category || s.type || '',
    crew: s.crew || '', needB: !!s.mealB, needL: !!s.mealL, needD: !!s.mealD
  }));
  return { couple: names(d), date: d.setup.weddingDate ? fmtDate(d.setup.weddingDate, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : '', venue: d.setup.venue || '', replyTo: (d.setup && d.setup.email) || '', suppliers: sup, menu, ml, pal: planPalette(d) };
}
// this exact function is copied into the exported page
function mountCrewForm(root, D) {
  var P = D.pal, ml = D.ml, esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var css = '*{box-sizing:border-box}body{margin:0;background:' + P.bg + ';color:' + P.ink + ";font:16px/1.6 'Slabo 27px',Georgia,serif}"
    + '.wrap{max-width:640px;margin:0 auto;padding:34px 18px 70px}'
    + "h1{font-family:Ultra,Georgia,serif;font-weight:400;font-size:clamp(28px,6vw,40px);line-height:1.1;margin:0 0 4px;color:" + P.accent + '}'
    + '.kick{letter-spacing:2px;text-transform:uppercase;font-size:12px;color:' + P.pop + ';margin-bottom:10px}'
    + '.card{background:' + P.surface + ';border:1px solid ' + P.line + ';border-radius:18px;padding:22px;margin-top:18px;box-shadow:0 10px 34px rgba(0,0,0,.06)}'
    + 'label{display:block;font-size:13px;font-weight:700;margin:0 0 6px}'
    + 'select,input[type=number]{width:100%;padding:12px 13px;border:1px solid ' + P.line + ';border-radius:12px;font:inherit;background:' + P.bg + ';color:inherit}'
    + '.meals{display:flex;gap:10px;flex-wrap:wrap;margin-top:4px}'
    + '.chk{display:inline-flex;align-items:center;gap:8px;padding:10px 14px;border:1px solid ' + P.line + ';border-radius:12px;cursor:pointer;font-weight:600;font-size:14px}'
    + '.chk.on{border-color:' + P.accent + ';background:' + P.soft + ';color:' + P.accent + '}'
    + '.mealblock{margin-top:14px;padding-top:14px;border-top:1px dashed ' + P.line + '}'
    + '.mealblock h4{margin:0 0 8px;font-size:14px;color:' + P.accent + '}'
    + '.dish{display:flex;align-items:center;gap:9px;padding:6px 0;font-size:15px}'
    + '.hint{font-size:13px;color:' + P.muted + '}'
    + '.btn{display:block;width:100%;border:0;border-radius:14px;padding:15px;font:inherit;font-weight:700;font-size:16px;cursor:pointer;margin-top:12px;background:' + P.accent + ';color:#fff}'
    + '.btn.sec{background:transparent;color:' + P.accent + ';border:1px solid ' + P.line + '}'
    + 'textarea{width:100%;min-height:70px;padding:11px;border:1px solid ' + P.line + ';border-radius:12px;font:inherit;background:' + P.bg + ';color:inherit}'
    + '.ok{display:none;margin-top:14px;padding:12px 14px;border-radius:12px;background:' + P.soft + ';color:' + P.accent + ';font-weight:600;font-size:14px}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var opts = D.suppliers.map(function (s, i) { return '<option value="' + i + '">' + esc(s.name) + (s.cat ? ' - ' + esc(s.cat) : '') + '</option>'; }).join('');
  root.innerHTML = '<div class="wrap">'
    + '<div class="kick">' + esc(D.couple) + (D.date ? ' &middot; ' + esc(D.date) : '') + '</div>'
    + '<h1>Crew meal form</h1>'
    + '<p class="hint">Hi! The couple will provide meals for your crew. Please tell us your crew size and which meals you&rsquo;ll need, then send it back.</p>'
    + '<div class="card">'
    + '<label>Which supplier are you?</label><select id="cf-sup"><option value="">Choose your business&hellip;</option>' + opts + '</select>'
    + '<div id="cf-rest" style="display:none;margin-top:16px">'
    + '<label>How many crew will you have? (total people to feed)</label><input id="cf-crew" type="number" min="0" placeholder="e.g. 8">'
    + '<label style="margin-top:16px">Which meals will you need?</label><div class="meals" id="cf-meals"></div>'
    + '<div id="cf-dishes"></div>'
    + '<label style="margin-top:16px">Anything else we should know? (allergies, timing&hellip;)</label><textarea id="cf-notes" placeholder="Optional"></textarea>'
    + '</div></div>'
    + '<div id="cf-actions" style="display:none">'
    + (D.replyTo ? '<button class="btn" id="cf-email">Email my answers to the couple</button>' : '')
    + '<button class="btn sec" id="cf-copy">Copy my answers</button>'
    + '<div class="ok" id="cf-ok">Thank you! Your answers are ready&mdash;send them back to the couple.</div>'
    + '</div></div>';
  var sel = root.querySelector('#cf-sup'), rest = root.querySelector('#cf-rest'), actions = root.querySelector('#cf-actions');
  var mealsWrap = root.querySelector('#cf-meals'), dishesWrap = root.querySelector('#cf-dishes');
  var state = { crew: '', meals: {}, dishes: {}, notes: '' };
  function renderMeals(pre) {
    mealsWrap.innerHTML = ['B', 'L', 'D'].map(function (c) { return '<span class="chk' + (state.meals[c] ? ' on' : '') + '" data-m="' + c + '">' + ml[c] + '</span>'; }).join('');
    mealsWrap.querySelectorAll('.chk').forEach(function (el) { el.onclick = function () { var m = el.dataset.m; state.meals[m] = !state.meals[m]; renderMeals(); renderDishes(); }; });
  }
  function renderDishes() {
    var html = '';
    ['B', 'L', 'D'].forEach(function (c) {
      if (!state.meals[c]) return;
      var list = D.menu[c] || [];
      html += '<div class="mealblock"><h4>' + ml[c] + ' &mdash; pick what you&rsquo;d like</h4>';
      html += list.length ? list.map(function (n) {
        var key = c + '|' + n, on = state.dishes[key] ? ' checked' : '';
        return '<label class="dish"><input type="checkbox" data-d="' + esc(key) + '"' + on + '> ' + esc(n) + '</label>';
      }).join('') : '<p class="hint">The couple will confirm the menu with you.</p>';
      html += '</div>';
    });
    dishesWrap.innerHTML = html;
    dishesWrap.querySelectorAll('input[data-d]').forEach(function (el) { el.onchange = function () { state.dishes[el.dataset.d] = el.checked; }; });
  }
  sel.onchange = function () {
    var i = sel.value; if (i === '') { rest.style.display = actions.style.display = 'none'; return; }
    var s = D.suppliers[i]; state.meals = { B: s.needB, L: s.needL, D: s.needD }; state.dishes = {};
    root.querySelector('#cf-crew').value = s.crew || '';
    rest.style.display = ''; actions.style.display = ''; renderMeals(); renderDishes();
  };
  root.querySelector('#cf-crew').oninput = function () { state.crew = this.value; };
  root.querySelector('#cf-notes').oninput = function () { state.notes = this.value; };
  function summary() {
    var s = D.suppliers[sel.value] || {}, L = [];
    L.push('Crew meals for ' + D.couple + (D.date ? ' (' + D.date + ')' : ''));
    L.push('Supplier: ' + s.name + (s.cat ? ' - ' + s.cat : ''));
    L.push('Crew to feed: ' + (root.querySelector('#cf-crew').value || '?'));
    ['B', 'L', 'D'].forEach(function (c) {
      if (!state.meals[c]) return;
      var picks = Object.keys(state.dishes).filter(function (k) { return state.dishes[k] && k.indexOf(c + '|') === 0; }).map(function (k) { return k.split('|')[1]; });
      L.push(ml[c] + ': yes' + (picks.length ? ' - ' + picks.join(', ') : ''));
    });
    if (!state.meals.B && !state.meals.L && !state.meals.D) L.push('(no meals selected)');
    if (state.notes) L.push('Notes: ' + state.notes);
    return L.join('\n');
  }
  var ok = root.querySelector('#cf-ok');
  var copyBtn = root.querySelector('#cf-copy'); if (copyBtn) copyBtn.onclick = function () { var t = summary(); try { navigator.clipboard.writeText(t); } catch (e) { var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); } ok.style.display = 'block'; };
  var emailBtn = root.querySelector('#cf-email'); if (emailBtn) emailBtn.onclick = function () { var s = D.suppliers[sel.value] || {}; location.href = 'mailto:' + D.replyTo + '?subject=' + encodeURIComponent('Crew meals - ' + s.name) + '&body=' + encodeURIComponent(summary()); ok.style.display = 'block'; };
}
async function buildCrewFormHtml(d) {
  const D = crewData(d);
  return pageShell(`Crew meal form - ${D.couple}`, await fontCss(), '<div id="crew-form"></div>', `<meta name="robots" content="noindex">`,
    `(${mountCrewForm.toString()})(document.getElementById('crew-form'), ${jsonForScript(D)});`);
}

async function buildWebsiteHtml(d) {
  const D = seatData(d), P = D.pal, st = d.setup, det = d.details || {};
  const loc = (det.locations || []).filter(l => l.name || l.address);
  const prog = (d.timeline || []).filter(x => !['Coordinator', 'Suppliers', 'Hair & Makeup', 'Food', 'Family'].includes(x.lane) && (x.lane === 'Program' || /ceremony|reception|dinner|first dance|send-off/i.test(x.title))).sort((a, b) => (a.time || '').localeCompare(b.time || '')).slice(0, 9);
  const ent = (d.entourage || []).filter(e => e.name);
  const byRole = {}; ent.forEach(e => { (byRole[e.role || 'Entourage'] = byRole[e.role || 'Entourage'] || []).push(e.name); });
  const board = (d.boards || []).find(b => b.items.some(i => i.type === 'image'));
  const gallery = board ? board.items.filter(i => i.type === 'image').slice(0, 8) : [];
  const palette = (board && board.palette && board.palette.length ? board.palette : [P.accent, P.pop, P.bg, P.ink]).slice(0, 6);
  const hasSeats = D.tables.some(t => t.seats.some(s => s.n));
  const css = `:root{--bg:${P.bg};--ink:${P.ink};--acc:${P.accent};--pop:${P.pop};--card:${P.surface};--muted:${P.muted};--line:${P.line};--soft:${P.soft}}
  *{box-sizing:border-box}body{background:var(--bg);color:var(--ink);font:17px/1.6 'Slabo 27px',Georgia,serif}
  h1,h2,h3{font-family:Ultra,Georgia,serif;font-weight:400;margin:0;line-height:1.1}
  nav{position:sticky;top:0;z-index:10;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(8px);border-bottom:1px solid var(--line);display:flex;gap:22px;justify-content:center;flex-wrap:wrap;padding:14px 16px;font-size:15px}
  nav a{color:var(--ink);text-decoration:none}nav a:hover{color:var(--acc)}
  .hero{min-height:88vh;display:grid;place-items:center;text-align:center;padding:60px 20px;background:radial-gradient(ellipse at top,var(--soft),transparent 70%)}
  .mono{width:110px;height:110px;border-radius:50%;margin:0 auto 22px;display:grid;place-items:center;background:var(--card);font-family:Ultra,Georgia,serif;font-size:30px;color:var(--acc);overflow:hidden;box-shadow:0 10px 40px rgba(0,0,0,.1)}
  .mono img{width:100%;height:100%;object-fit:cover}
  .hero h1{font-size:clamp(44px,9vw,92px);color:var(--ink)}
  .kick{letter-spacing:3px;text-transform:uppercase;color:var(--pop);font-size:14px;margin-bottom:14px}
  .when{font-size:clamp(18px,2.4vw,24px);margin-top:16px}
  .count{display:flex;gap:14px;justify-content:center;margin-top:28px}
  .count div{background:var(--card);border-radius:16px;padding:14px 18px;min-width:84px;box-shadow:0 6px 24px rgba(0,0,0,.06)}
  .count b{display:block;font-family:Ultra,Georgia,serif;font-size:30px;color:var(--acc)}
  .count span{font-size:12px;letter-spacing:1px;text-transform:uppercase;color:var(--muted)}
  section{padding:80px 20px;max-width:1080px;margin:0 auto}
  section h2{font-size:clamp(30px,4.5vw,44px);text-align:center;margin-bottom:10px}
  .sub{text-align:center;color:var(--muted);max-width:620px;margin:0 auto 36px}
  .tl{max-width:620px;margin:0 auto}
  .tl div{display:grid;grid-template-columns:110px 1fr;gap:18px;padding:14px 0;border-bottom:1px solid var(--line)}
  .tl b{font-family:Ultra,Georgia,serif;color:var(--acc);font-weight:400}
  .cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:18px}
  .card{background:var(--card);border-radius:20px;padding:26px;box-shadow:0 8px 30px rgba(0,0,0,.06)}
  .card h3{font-size:22px;margin-bottom:6px}.card p{margin:4px 0;color:var(--muted)}
  .btn{display:inline-block;margin-top:12px;background:var(--acc);color:#fff;text-decoration:none;padding:11px 22px;border-radius:999px;font-size:15px}
  .ent{columns:2 260px;column-gap:30px;max-width:820px;margin:0 auto}
  .ent div{break-inside:avoid;margin-bottom:18px}.ent b{display:block;color:var(--pop);font-size:13px;letter-spacing:1.5px;text-transform:uppercase;margin-bottom:4px;font-weight:400}
  .pal{display:flex;gap:14px;justify-content:center;flex-wrap:wrap;margin:10px 0 30px}
  .pal div{width:76px;height:76px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)}
  .gal{columns:3 220px;column-gap:12px}.gal img{width:100%;border-radius:14px;margin-bottom:12px;display:block}
  .seatbox{height:640px;border-radius:24px;overflow:hidden;box-shadow:0 12px 40px rgba(0,0,0,.1)}
  details{background:var(--card);border-radius:16px;padding:16px 20px;margin:0 auto 12px;max-width:720px}summary{cursor:pointer;font-weight:700}
  footer{text-align:center;padding:50px 20px;color:var(--muted);font-size:14px}
  @media(max-width:600px){.tl div{grid-template-columns:80px 1fr}.seatbox{height:520px}}`;
  const sections = `
  <nav><a href="#home">Home</a>${prog.length ? '<a href="#schedule">Schedule</a>' : ''}${loc.length ? '<a href="#venue">Venue</a>' : ''}${ent.length ? '<a href="#entourage">Entourage</a>' : ''}<a href="#attire">Attire</a>${hasSeats ? '<a href="#seat">Find your seat</a>' : ''}<a href="#rsvp">RSVP</a><a href="#faq">FAQ</a></nav>
  <header class="hero" id="home"><div><div class="mono">${D.logo ? `<img src="${D.logo}" alt="">` : esc(D.mono)}</div><div class="kick">We're getting married</div><h1>${esc(D.couple)}</h1><div class="when">${esc(D.date)}${D.venue ? '<br>' + esc(D.venue) : ''}</div>${st.weddingDate ? `<div class="count" id="count" data-date="${esc(st.weddingDate)}T${esc(st.ceremonyTime || '15:00')}"><div><b> - </b><span>Days</span></div><div><b> - </b><span>Hours</span></div><div><b> - </b><span>Minutes</span></div></div>` : ''}${det.hashtag ? `<p style="margin-top:22px;color:var(--muted)">${esc(det.hashtag)}</p>` : ''}</div></header>
  <section id="story"><h2>Our story</h2><p class="sub">[Write a few lines about how you met, the proposal, and what you're most excited about. This is a starter layout made by Wedstra.]</p></section>
  ${prog.length ? `<section id="schedule"><h2>The day</h2><p class="sub">Here's how the celebration will unfold.</p><div class="tl">${prog.map(x => `<div><b>${esc(fmtTime(x.time))}</b><span>${esc(x.title)}</span></div>`).join('')}</div></section>` : ''}
  ${loc.length ? `<section id="venue"><h2>Where</h2><p class="sub">We can't wait to see you there.</p><div class="cards">${loc.map(l => `<div class="card"><p style="text-transform:uppercase;letter-spacing:1.5px;font-size:12px;color:var(--pop)">${esc(l.type)}</p><h3>${esc(l.name)}</h3>${l.address ? `<p>${esc(l.address)}</p>` : ''}${l.time ? `<p>${esc(fmtTime(l.time))}</p>` : ''}<a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((l.name || '') + ' ' + (l.address || ''))}">Get directions</a></div>`).join('')}</div></section>` : ''}
  ${ent.length ? `<section id="entourage"><h2>Our entourage</h2><p class="sub">The people standing with us.</p><div class="ent">${Object.entries(byRole).map(([r, n]) => `<div><b>${esc(r)}</b>${n.map(esc).join('<br>')}</div>`).join('')}</div></section>` : ''}
  <section id="attire"><h2>Attire & motif</h2><p class="sub">${esc(det.motif || det.theme || 'Dress to celebrate! Here are the colors we love.')}</p><div class="pal">${palette.map(h => `<div style="background:${esc(h)}" title="${esc(h)}"></div>`).join('')}</div>${gallery.length ? `<div class="gal">${gallery.map(i => `<img src="${i.src}" alt="${esc(i.caption || '')}">`).join('')}</div>` : ''}</section>
  ${hasSeats ? `<section id="seat"><h2>Find your seat</h2><p class="sub">Type your name and we'll take you to your table.</p><div class="seatbox" id="seat-finder"></div></section>` : ''}
  <section id="rsvp"><h2>RSVP</h2><p class="sub">Please let us know if you can make it${st.weddingDate ? ' - kindly reply before ' + esc(fmtDate(new Date(new Date(st.weddingDate).getTime() - 30 * 864e5).toISOString().slice(0, 10), { month: 'long', day: 'numeric' })) : ''}. Use the RSVP code from your invitation.</p><p style="text-align:center">${st.rsvpLink ? `<a class="btn" href="${esc(/^https?:/.test(st.rsvpLink) ? st.rsvpLink : 'https://' + st.rsvpLink)}">RSVP now</a>` : '<a class="btn" href="#">[Add your RSVP form link]</a>'}</p></section>
  <section id="faq"><h2>Questions</h2><p class="sub">Good to know before the big day.</p>
    <details><summary>What should I wear?</summary><p>${esc(det.motif ? 'Our motif is ' + det.motif + '. ' : '')}See the colors above - dress comfortably and celebrate with us.</p></details>
    <details><summary>Can I bring a plus one?</summary><p>We've reserved the seats shown on your invitation. Thank you for understanding!</p></details>
    <details><summary>Are kids welcome?</summary><p>[Write your answer here.]</p></details>
    <details><summary>Is there parking?</summary><p>[Write your answer here.]</p></details>
    <details><summary>Gift suggestions?</summary><p>Your presence is the best gift. [Add details if you'd like.]</p></details></section>
  <footer>${esc(D.couple)} · ${esc(D.date)}<br><span style="font-size:12px">Made with Wedstra</span></footer>`;
  const script = `(function(){var c=document.getElementById('count');if(c){var d=new Date(c.dataset.date);function t(){var s=Math.max(0,(d-new Date())/1000),b=c.querySelectorAll('b');b[0].textContent=Math.floor(s/86400);b[1].textContent=Math.floor(s%86400/3600);b[2].textContent=Math.floor(s%3600/60);}t();setInterval(t,30000);}})();` +
    (hasSeats ? `(${mountSeatFinder.toString()})(document.getElementById('seat-finder'), ${jsonForScript(D)});` : '');
  return pageShell(D.couple + ' - Our Wedding', await fontCss(), sections, `<meta name="description" content="${esc(D.couple)} are getting married${D.date ? ' on ' + esc(D.date) : ''}."><style>${css}</style>`, script);
}

async function buildInvitationHtml(d) {
  const D = seatData(d), P = D.pal, st = d.setup, det = d.details || {};
  const cer = (det.locations || []).find(l => /ceremony|church/i.test(l.type)) || {};
  const rec = (det.locations || []).find(l => /reception/i.test(l.type)) || {};
  const board = (d.boards || []).find(b => b.palette && b.palette.length);
  const palette = (board ? board.palette : [P.accent, P.pop, P.bg]).slice(0, 5);
  const css = `@page{size:5in 7in;margin:0}*{box-sizing:border-box}body{background:#e9e4dc;font-family:'Slabo 27px',Georgia,serif;color:${P.ink}}
  .card{width:5in;height:7in;margin:24px auto;background:${P.bg};position:relative;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.18);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:.55in .5in;page-break-after:always}
  .card::before{content:'';position:absolute;inset:.22in;border:1.5px solid ${P.accent};border-radius:4px;pointer-events:none}
  .card::after{content:'';position:absolute;inset:.3in;border:.5px solid ${P.pop};border-radius:2px;pointer-events:none}
  .mono{width:.95in;height:.95in;border-radius:50%;display:grid;place-items:center;background:${P.surface};color:${P.accent};font-family:Ultra,Georgia,serif;font-size:22px;margin-bottom:.16in;overflow:hidden}
  .mono img{width:100%;height:100%;object-fit:cover}
  .small{font-size:10.5pt;letter-spacing:2.2px;text-transform:uppercase;color:${P.muted}}
  h1{font-family:Ultra,Georgia,serif;font-weight:400;font-size:30pt;line-height:1.05;margin:.12in 0;color:${P.ink}}
  .amp{color:${P.pop};display:block;font-size:20pt;margin:2px 0}
  .date{font-family:Ultra,Georgia,serif;font-size:14pt;color:${P.accent};margin:.14in 0 .04in}
  p{margin:.05in 0;font-size:11.5pt;line-height:1.45}
  .pal{display:flex;gap:7px;justify-content:center;margin-top:.16in}.pal span{width:20px;height:20px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(0,0,0,.1)}
  h2{font-family:Ultra,Georgia,serif;font-weight:400;font-size:18pt;margin:0 0 .12in;color:${P.accent}}
  .row{margin:.1in 0}.row b{display:block;font-size:9.5pt;letter-spacing:2px;text-transform:uppercase;color:${P.pop};font-weight:400}
  @media print{body{background:none}.card{margin:0;box-shadow:none}}`;
  const p1 = st.partner1 || 'Partner One', p2 = st.partner2 || 'Partner Two';
  const time = st.ceremonyTime ? fmtTime(st.ceremonyTime) : '';
  const body = `<div class="card"><div class="mono">${D.logo ? `<img src="${D.logo}" alt="">` : esc(D.mono)}</div><div class="small">Together with their families</div><h1>${esc(p1)}<span class="amp">&amp;</span>${esc(p2)}</h1><div class="small">request the pleasure of your company<br>at the celebration of their marriage</div>
    <div class="date">${esc(D.date || 'Date to follow')}</div>${time ? `<p>at ${esc(time)}</p>` : ''}<p><b>${esc(cer.name || st.venue || '')}</b>${cer.address ? '<br>' + esc(cer.address) : ''}</p>${rec.name && rec.name !== cer.name ? `<p style="margin-top:.08in">Reception to follow at ${esc(rec.name)}</p>` : '<p style="margin-top:.08in">Reception to follow</p>'}
    <div class="pal">${palette.map(h => `<span style="background:${esc(h)}"></span>`).join('')}</div></div>
  <div class="card"><h2>Details</h2>
    ${det.motif || det.theme ? `<div class="row"><b>Motif</b>${esc(det.motif || det.theme)}</div>` : ''}
    <div class="row"><b>Kindly reply</b>${st.rsvpLink ? esc(st.rsvpLink) : '[RSVP link]'}<br><span style="font-size:10pt;color:${P.muted}">Use your RSVP code: ________</span></div>
    ${det.hashtag ? `<div class="row"><b>Share the love</b>${esc(det.hashtag)}</div>` : ''}
    <div class="row"><b>Seats reserved</b>We have reserved ____ seat(s) in your honor.</div>
    <div class="pal" style="margin-top:.2in">${palette.map(h => `<span style="background:${esc(h)}"></span>`).join('')}</div>
    <p style="margin-top:.22in;font-size:9pt;color:${P.muted}">Made with Wedstra</p></div>`;
  return pageShell(`Invitation - ${D.couple}`, await fontCss(), body, `<style>${css}</style>`);
}

// ---------- preview helpers ----------
function previewHtml(html, title) {
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  openModal(`<div class="modal-head"><h2>${esc(title)}</h2><button class="icon-btn" data-act="closeModal">${ic('x')}</button></div><div class="modal-body" style="padding:0 22px 22px"><iframe src="${url}" style="width:100%;height:72vh;border:1px solid var(--line);border-radius:8px;background:#fff" title="${esc(title)}"></iframe><div class="tiny muted" style="margin-top:6px">Preview inside Wedstra - animations and the countdown run fully once the file is opened in a browser or uploaded to your site.</div></div>`, { wide: true });
}
function previewSeatFinder(d) {
  const D = seatData(d);
  const bg = document.createElement('div');
  bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal wide" style="width:min(1100px,100%);height:min(820px,94vh);display:flex;flex-direction:column;overflow:hidden"><div class="modal-head" style="padding-bottom:10px"><h2>Guest view preview</h2><button class="icon-btn" id="sfClose">${ic('x')}</button></div><div id="sfMount" style="flex:1;min-height:0"></div></div>`;
  $('#overlay').innerHTML = ''; $('#overlay').appendChild(bg);
  bg.querySelector('#sfClose').onclick = closeModal;
  bg.addEventListener('mousedown', (e) => { if (e.target === bg) closeModal(); });
  mountSeatFinder(bg.querySelector('#sfMount'), D);
}
async function saveOrShow(html, filename, title) {
  if (IS_APP) { const r = await window.vow.saveText(filename, html, 'html'); if (r.ok) toast('Saved: ' + filename); return; }
  previewHtml(html, title + ' (preview - saving works in the desktop app)');
}
const slug = (s) => String(s || 'wedding').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'wedding';

// ---------- couple-facing: share seats with guests ----------
Object.assign(ACTIONS, {
  shareSeats: () => {
    const seated = S.seating.tables.reduce((n, t) => n + t.seats.filter(Boolean).length, 0);
    openModal(`<div class="modal-head"><div style="flex:1"><h2>Share seats with your guests</h2><p class="small muted" style="margin:6px 0 0">Guests get a beautiful, view-only page: they type their name and the map glides to their seat. No editing tools, no other guest details - only names and tables.</p></div><button class="icon-btn" data-act="closeModal">${ic('x')}</button></div>
    <div class="modal-body grid">${seated ? '' : `<div class="notice warn">${ic('alert')}<div>No one is seated yet - seat your guests first.</div></div>`}
      <div class="print-pick">
        <label data-act="sfPreview"><span style="font-size:22px">👀</span><div><b>Preview the guest view</b><div class="small muted" style="margin-top:3px">See exactly what your guests will see.</div></div></label>
        <label data-act="sfSave"><span style="font-size:22px">💾</span><div><b>Save the seat finder page</b><div class="small muted" style="margin-top:3px">One file that works on phones. Upload it to any website, or send it with your wedding site.</div></div></label>
        <label data-act="sfLink"><span style="font-size:22px">🔗</span><div><b>Get a shareable link from Wedstra</b><div class="small muted" style="margin-top:3px">We host it for you and send back a link (and you can print it as a QR code on your welcome sign).</div></div></label>
      </div></div><div class="modal-foot"><button class="btn primary" data-act="closeModal">Done</button></div>`, { wide: true });
  },
  sfPreview: () => previewSeatFinder(S),
  sfSave: async () => saveOrShow(await buildSeatFinderHtml(S), `${slug(coupleNames())}-find-your-seat.html`, 'Seat finder'),
  sfLink: () => openExternal(VOW_CONFIG.seatLinkUrl)
});

// ---------- hidden Owner Studio (owner license only) ----------
let OWNER_CLIENT = null, OWNER_USERS = null, OWNER_USERS_MSG = '';
const isOwner = () => (LICENSE.state === 'active' && LICENSE.edition === 'owner') || (!IS_APP && location.hash === '#owner');
const ownerDomain = () => { try { return localStorage.getItem('wedstra-owner-domain') || 'deleonreyeswedding.com'; } catch (e) { return 'deleonreyeswedding.com'; } };
const ownerKeyVal = () => { try { return localStorage.getItem('wedstra-owner-key') || ''; } catch (e) { return ''; } };
function usersBlock() {
  if (OWNER_USERS_MSG) return `<div class="notice ${OWNER_USERS === null ? 'warn' : 'info'}">${ic('info')}<div>${esc(OWNER_USERS_MSG)}</div></div>`;
  if (!OWNER_USERS) return '<div class="small muted">Enter your owner key and tap Refresh to load everyone who has installed Wedstra.</div>';
  const u = OWNER_USERS;
  const n = (t) => u.filter(x => (x.tier || 'free') === t).length;
  const pill = (lbl, v, cls) => `<div class="card stat" style="padding:14px"><span class="k">${lbl}</span><span class="v">${v}</span></div>`;
  return `<div class="grid g4" style="margin-bottom:14px">${pill('Total', u.length)}${pill('Free', n('free'))}${pill('Paid', n('paid'))}${pill('PRO', n('pro'))}</div>
  <div class="tbl-wrap" style="box-shadow:none;max-height:460px"><table class="tbl"><thead><tr><th>Couple / email</th><th>Tier</th><th>Status</th><th>Last seen</th><th>Flags</th><th></th></tr></thead><tbody>
  ${u.slice().sort((a, b) => String(b.lastSeen || '').localeCompare(String(a.lastSeen || ''))).map(x => `<tr>
    <td><div style="font-weight:600">${esc(x.coupleNames || '(no name)')}</div><div class="tiny muted">${esc(x.email || '')}</div></td>
    <td><select class="inline" data-chg="ownerTier" data-id="${esc(x.machineId)}" data-email="${esc(x.email || '')}">${['free', 'paid', 'pro'].map(t => `<option value="${t}" ${(x.tier || 'free') === t ? 'selected' : ''}>${t}</option>`).join('')}</select></td>
    <td><span class="pill ${x.status === 'active' ? 'good' : x.status === 'blocked' ? 'bad' : x.status === 'expired' ? 'warn' : ''}">${esc(x.status || '')}</span></td>
    <td class="small">${x.lastSeen ? esc(fmtDate(String(x.lastSeen).slice(0, 10), { month: 'short', day: 'numeric' })) : ''}</td>
    <td class="small">${x.tamperFlag ? '<span class="pill bad">tamper</span>' : ''}</td>
    <td class="actions">${x.status === 'blocked' ? `<button class="btn sm" data-act="ownerUnblock" data-id="${esc(x.machineId)}" data-email="${esc(x.email || '')}">Unblock</button>` : `<button class="btn sm danger" data-act="ownerBlock" data-id="${esc(x.machineId)}" data-email="${esc(x.email || '')}">Block</button>`}</td></tr>`).join('')}
  </tbody></table></div>`;
}
function viewOwner() {
  if (!isOwner()) return '<div class="card empty"><div class="big">Not available</div></div>';
  const c = OWNER_CLIENT;
  const dom = ownerDomain();
  const seated = c ? (c.data.seating.tables || []).reduce((n, t) => n + (t.seats || []).filter(Boolean).length, 0) : 0;
  return `<div class="page-head"><div class="grow"><h1>Owner Studio</h1><p>Only visible with your owner license. See everyone who uses Wedstra, and build public pages for a client from their file - without touching your own plan.</p></div></div>

  <div class="card" style="margin-bottom:16px">
    <div class="card-head"><h3>All users</h3><span class="muted small" style="flex:1">Live from your Google Sheet backend</span><button class="btn sm" data-act="ownerRefresh">${ic('refresh')} Refresh</button></div>
    <div class="row" style="margin-bottom:12px"><input type="password" id="ownerKeyIn" placeholder="Owner key (from Code.gs)" value="${esc(ownerKeyVal())}" style="max-width:320px"><button class="btn sm" data-act="ownerSaveKey">Save key</button><span class="tiny muted">Stored only on this computer.</span></div>
    ${usersBlock()}
  </div>

  <div class="card" style="margin-bottom:16px"><div class="card-head"><h3>Your domain for public pages</h3></div>
    <div class="row"><input type="text" id="ownerDomainIn" value="${esc(dom)}" style="max-width:360px"><button class="btn sm" data-act="ownerSaveDomain">Save domain</button></div>
    <p class="small muted" style="margin-bottom:0">Used in the hosting steps and links below. Couples get a link on your domain only if they are on PRO; everyone else uses the app-generated link.</p></div>

  <div class="card" style="margin-bottom:16px"><div class="row"><div style="flex:1"><b>${c ? 'Client: ' + esc(names(c.data)) : 'No client file loaded'}</b><div class="small muted">${c ? `${esc(c.name)} · ${c.data.setup.weddingDate ? esc(fmtDate(c.data.setup.weddingDate)) : 'no date'} · ${(c.data.guests || []).length} guests · ${seated} seated · ${(c.data.boards || []).length} moodboards` : 'Open a client\'s .wedstra file, or use your own plan (you are your own first client).'}</div></div>
    <button class="btn primary" data-act="ownerOpen">${ic('upload')} Open client .wedstra file</button><button class="btn" data-act="ownerUseMine">Use my plan</button></div></div>
  ${c ? `<div class="grid g3">
    ${[['seat', 'Guest seat finder', 'View-only page. Guests search their name and glide to their seat.', seated ? '' : 'No seated guests in this file yet.'], ['web', 'Starter wedding website', 'One-page site: hero & countdown, schedule, venues with directions, entourage, attire palette & moodboard, seat finder, RSVP, FAQ.', ''], ['inv', 'Invitation (5x7 in)', 'Invitation + details card in their colors and fonts. Open in a browser and print or save as PDF.', '']].map(([k, t, dsc, warn]) => `<div class="card" style="display:flex;flex-direction:column;gap:10px"><h3 style="margin:0">${t}</h3><p class="small" style="margin:0;flex:1;line-height:1.5">${dsc}</p>${warn ? `<div class="small" style="color:var(--warn)">${warn}</div>` : ''}<div class="row"><button class="btn" data-act="ownerPreview" data-k="${k}">Preview</button><button class="btn primary" data-act="ownerSave" data-k="${k}">${ic('download')} Save HTML</button></div></div>`).join('')}
  </div>
  <div class="card" style="margin-top:16px"><h3>Putting it on your Hostinger site</h3><ol class="small" style="line-height:1.8;margin:0;padding-left:18px"><li>hPanel &gt; <b>Files &gt; File Manager</b> &gt; open <code>public_html</code>.</li><li>For the website, upload it as <code>index.html</code> at the root, so it opens at <code>https://${esc(dom)}/</code>.</li><li>For the seat finder, make a folder <code>seats/${esc(slug(names(c.data)))}</code>, upload the file there as <code>index.html</code>.</li><li>Share: <code>https://${esc(dom)}/seats/${esc(slug(names(c.data)))}/</code></li></ol><p class="tiny muted" style="margin-bottom:0">Each page is a single file - fonts, colors, photos and the seat map are all inside it.</p></div>` : ''}`;
}
const ownerBuild = (k, d) => k === 'seat' ? buildSeatFinderHtml(d) : k === 'web' ? buildWebsiteHtml(d) : buildInvitationHtml(d);
Object.assign(ACTIONS, {
  ownerOpen: async () => {
    if (!IS_APP) return toast('Opening client files works in the desktop app - use "Use my current plan" to try it here.');
    const r = await window.vow.importFile(); // returns the decrypted plan; it is NOT loaded into your own app
    if (r.canceled) return; if (!r.ok) return toast(r.error);
    OWNER_CLIENT = { name: r.name, data: migrate(r.data) }; render(); toast('Client file opened (your own plan is untouched)');
  },
  ownerUseMine: () => { OWNER_CLIENT = { name: 'Current plan', data: JSON.parse(JSON.stringify(S)) }; render(); },
  ownerPreview: async (el) => { const k = el.dataset.k, d = OWNER_CLIENT.data; if (k === 'seat') return previewSeatFinder(d); previewHtml(await ownerBuild(k, d), k === 'web' ? 'Website preview' : 'Invitation preview'); },
  ownerSave: async (el) => { const k = el.dataset.k, d = OWNER_CLIENT.data; await saveOrShow(await ownerBuild(k, d), `${slug(names(d))}-${{ seat: 'find-your-seat', web: 'wedding-website', inv: 'invitation' }[k]}.html`, { seat: 'Seat finder', web: 'Website', inv: 'Invitation' }[k]); }
});

Object.assign(ACTIONS, {
  ownerSaveKey: () => { try { localStorage.setItem('wedstra-owner-key', ($('#ownerKeyIn').value || '').trim()); } catch (e) {} toast('Owner key saved on this computer'); },
  ownerSaveDomain: () => { try { localStorage.setItem('wedstra-owner-domain', ($('#ownerDomainIn').value || '').trim().replace(/^https?:\/\//, '').replace(/\/$/, '')); } catch (e) {} render(); toast('Domain saved'); },
  ownerRefresh: async () => {
    const key = ($('#ownerKeyIn') ? $('#ownerKeyIn').value.trim() : ownerKeyVal());
    try { localStorage.setItem('wedstra-owner-key', key); } catch (e) {}
    if (!IS_APP) { OWNER_USERS_MSG = 'Loading users works in the desktop app.'; return render(); }
    if (!key) { OWNER_USERS_MSG = 'Enter your owner key first.'; return render(); }
    OWNER_USERS_MSG = 'Loading...'; render();
    const r = await window.vow.ownerList(key);
    if (r && r.ok && Array.isArray(r.users)) { OWNER_USERS = r.users; OWNER_USERS_MSG = r.users.length ? '' : 'No users yet. They appear here after someone installs Wedstra.'; }
    else if (r && r.offline) OWNER_USERS_MSG = 'Could not reach the backend. Check that backendUrl is set in src/server-config.js and you are online.';
    else OWNER_USERS_MSG = (r && r.error === 'unauthorized') ? 'That owner key does not match the one in Code.gs.' : 'Could not load users.';
    render();
  },
  ownerBlock: async (el) => { await ownerMutate({ action: 'block', targetMachineId: el.dataset.id, targetEmail: el.dataset.email }); },
  ownerUnblock: async (el) => { await ownerMutate({ action: 'unblock', targetMachineId: el.dataset.id, targetEmail: el.dataset.email }); }
});
async function ownerMutate(body) {
  if (!IS_APP) return toast('This works in the desktop app');
  const key = ownerKeyVal(); if (!key) return toast('Save your owner key first');
  const r = await window.vow.ownerSet(key, body);
  if (r && r.ok) { toast('Updated'); ACTIONS.ownerRefresh(); } else toast((r && r.error) || 'Could not update');
}
CHANGES.ownerTier = async (el) => { await ownerMutate({ action: 'setTier', targetMachineId: el.dataset.id, targetEmail: el.dataset.email, tier: el.value }); };

/* global migrate */

// ---------- shareable gift registry page (self-contained) ----------
function buildRegistryPage(couple, items, currency, opts) {
  const e = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cur = e(currency || '');
  const o = opts || {};
  const head = o.head || "Georgia,'Times New Roman',serif";
  const body = o.body || "Georgia,'Times New Roman',serif";
  const pea = o.accent || '#135f6e';
  const cards = (items || []).filter(i => i.name).map(i => `<div class="item ${i.reserved ? 'got' : ''}">
    <div class="nm">${e(i.name)}</div>
    ${i.price ? `<div class="pr">${cur}${e(i.price)}</div>` : ''}
    ${i.note ? `<div class="nt">${e(i.note)}</div>` : ''}
    ${i.reserved ? '<div class="badge">Already received - thank you!</div>' : (i.link ? `<a class="buy" href="${e(i.link)}" target="_blank" rel="noopener">View / buy</a>` : '')}
  </div>`).join('');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(couple)} - Gift Registry</title>
<style>:root{--pea:${pea};--pap:#f2805a;--sand:#f1d9bd;--ink:#12343b;--bg:#fbf5ec}
*{box-sizing:border-box}body{margin:0;font-family:${body};background:var(--bg);color:var(--ink)}
.hero{background:linear-gradient(160deg,var(--pea),#0d4a56);color:#fff;text-align:center;padding:56px 20px 46px}
.hero h1{margin:0 0 6px;font-size:30px;font-family:${head}}.hero p{margin:0;opacity:.9;font-family:system-ui,sans-serif;letter-spacing:2px;text-transform:uppercase;font-size:13px}
.wrap{max-width:900px;margin:-26px auto 40px;padding:0 16px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px}
.item{background:#fff;border:1px solid #ead6bf;border-radius:14px;padding:18px;box-shadow:0 12px 26px -18px rgba(0,0,0,.45)}
.item.got{opacity:.6}
.nm{font-size:18px;font-weight:700;margin-bottom:4px}.pr{color:var(--pea);font-weight:700}
.nt{font-size:14px;color:#6b6b6b;margin-top:4px}
.buy{display:inline-block;margin-top:12px;background:var(--pap);color:#fff;text-decoration:none;padding:8px 16px;border-radius:999px;font-family:system-ui,sans-serif;font-size:14px}
.badge{margin-top:12px;font-family:system-ui,sans-serif;font-size:13px;color:var(--pea)}
.foot{text-align:center;color:#9a8c78;font-family:system-ui,sans-serif;font-size:13px;padding:0 20px 44px}
</style></head><body>
<div class="hero"><h1>${e(couple)}</h1><p>Our Gift Registry</p></div>
<div class="wrap">${cards ? `<div class="grid">${cards}</div>` : '<p style="text-align:center">Our registry is being prepared. Please check back soon.</p>'}</div>
<div class="foot">Thank you for celebrating with us. Your presence is the greatest gift.</div>
</body></html>`;
}
