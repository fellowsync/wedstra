// Wedstra Moodboards - collect inspiration per area, pull a color palette, share with suppliers
/* global S, save, esc, ic, uid, opt, $, $$, render, toast, openModal, closeModal, confirmBox, ACTIONS, CHANGES, ENTERS, help, openExternal, setPalette, applyTheme, copyText, hexToRgb, rgbToHex, lum, coupleNames */
const BOARD_IDEAS = ['Overall vibe', 'Bride\'s look', 'Groom & entourage attire', 'Venue & decor', 'Flowers', 'Cake & desserts', 'Hair & makeup', 'Invitations & stationery', 'Table setting', 'Photo & video style'];
let BOARD_OPEN = null;
let LIGHTBOX = null;

function fileToJpeg(file, max = 1000) {
  return new Promise((res) => {
    const r = new FileReader();
    r.onload = () => { const img = new Image(); img.onload = () => { const sc = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); res({ src: c.toDataURL('image/jpeg', 0.72), w: c.width, h: c.height }); }; img.onerror = () => res(null); img.src = r.result; };
    r.onerror = () => res(null); r.readAsDataURL(file);
  });
}
// simple palette extraction: sample pixels, bucket colors, merge similar, pick the most common distinct ones
function extractPalette(srcs, n = 6) {
  return Promise.all(srcs.slice(0, 24).map(src => new Promise(res => { const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = 60; c.height = Math.max(1, Math.round(60 * img.height / img.width)); const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height); res(x.getImageData(0, 0, c.width, c.height).data); }; img.onerror = () => res(null); img.src = src; })))
    .then(datas => {
      const buckets = new Map();
      datas.filter(Boolean).forEach(d => { for (let i = 0; i < d.length; i += 4) { const k = (d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4); const b = buckets.get(k) || { r: 0, g: 0, b: 0, n: 0 }; b.r += d[i]; b.g += d[i + 1]; b.b += d[i + 2]; b.n++; buckets.set(k, b); } });
      const cols = [...buckets.values()].map(b => ({ r: b.r / b.n, g: b.g / b.n, b: b.b / b.n, n: b.n })).sort((a, b) => b.n - a.n);
      const picked = [];
      for (const c of cols) { if (picked.every(p => Math.hypot(p.r - c.r, p.g - c.g, p.b - c.b) > 48)) picked.push(c); if (picked.length >= n) break; }
      return picked.map(c => rgbToHex(c.r, c.g, c.b));
    });
}
const sat = (hex) => { const [r, g, b] = hexToRgb(hex).map(v => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx === 0 ? 0 : (mx - mn) / mx; };

function viewBoards() {
  const b = S.boards.find(x => x.id === BOARD_OPEN);
  return b ? boardView(b) : boardsGrid();
}
function boardsGrid() {
  return `<div class="page-head"><div class="grow"><h1>Moodboards ${help('Make one board per area - attire, decor, flowers, cake… Drop in photos, screenshots, notes and links. Wedstra pulls a color palette from your photos, and you can print a board or email it to a supplier.')}</h1>
    <p>Collect your inspiration in one place, then show your stylist, florist or HMUA exactly what you mean.</p></div>
    <button class="btn primary" data-act="boardNew">${ic('plus')} New board</button></div>
  ${S.boards.length ? `<div class="board-grid">${S.boards.map(b => { const imgs = b.items.filter(i => i.type === 'image').slice(0, 4); return `<button class="board-card" data-act="boardOpen" data-id="${b.id}">
      <div class="board-collage n${Math.max(1, imgs.length)}">${imgs.map(i => `<img src="${i.src}" alt="">`).join('') || `<div class="board-empty">${ic('image')}</div>`}</div>
      ${b.palette && b.palette.length ? `<div class="board-pal">${b.palette.map(h => `<span style="background:${h}"></span>`).join('')}</div>` : ''}
      <div style="padding:12px 14px;text-align:left"><b>${esc(b.name)}</b><div class="tiny muted">${b.items.length} item${b.items.length === 1 ? '' : 's'}</div></div></button>`; }).join('')}</div>`
    : `<div class="card empty"><div class="big">Start your first moodboard</div><p>Pick an area to begin. You can add photos from your computer, paste screenshots, or save links from Pinterest and Instagram.</p><div class="row" style="justify-content:center">${BOARD_IDEAS.slice(0, 6).map(n => `<button class="btn" data-act="boardQuick" data-name="${esc(n)}">${esc(n)}</button>`).join('')}</div></div>`}`;
}
function boardView(b) {
  return `<div class="page-head"><div class="grow"><button class="btn sm ghost" data-act="boardBack" style="margin-bottom:8px">← All moodboards</button><h1><input class="title-input" value="${esc(b.name)}" data-chg="boardName"></h1>
    <p>Drag photos here, paste a screenshot (Ctrl/⌘ + V), or use the buttons. Click a photo to view it large.</p></div>
    <button class="btn" data-act="boardPrint">${ic('printer')} Print / PDF</button>
    <button class="btn" data-act="boardEmail">${ic('chat')} Email to a supplier</button>
    <button class="btn danger" data-act="boardDel">${ic('trash')}</button></div>
  <div class="row" style="margin-bottom:14px;gap:8px">
    <button class="btn primary" data-act="boardAddImg">${ic('upload')} Add photos</button>
    <button class="btn" data-act="boardAddNote">${ic('edit')} Add note</button>
    <button class="btn" data-act="boardAddLink">${ic('globe')} Add link (Pinterest, IG…)</button>
    <button class="btn" data-act="boardAddColor">${ic('sparkle')} Add color</button>
  </div>
  <div class="card" style="margin-bottom:14px;padding:14px"><div class="row" style="gap:10px"><b>Palette</b>
    ${(b.palette || []).map((h, i) => `<span class="swatch" style="background:${h}" title="${h} - click to copy" data-act="swatchCopy" data-hex="${h}"><button class="sw-x" data-act="swatchDel" data-i="${i}" title="Remove">×</button></span>`).join('') || '<span class="small muted">No colors yet.</span>'}
    <span style="flex:1"></span>
    <button class="btn sm" data-act="boardSuggest">${ic('wand')} Pull colors from photos</button>
    ${(b.palette || []).length >= 2 ? `<button class="btn sm" data-act="boardUsePalette">Use as my app colors</button>` : ''}
  </div></div>
  <div class="board-drop" id="boardDrop">
    ${b.items.length ? `<div class="masonry">${b.items.map((it, i) => itemHtml(it, i, b.items.length)).join('')}</div>` : `<div class="empty" style="padding:60px 20px"><div class="big">Drop photos here</div><p>Or paste a screenshot with Ctrl/⌘ + V.</p></div>`}
  </div>
  <label class="field" style="margin-top:14px">Notes for suppliers<textarea data-chg="boardNotes" placeholder="e.g., Soft and romantic, no orange flowers, lots of candles…">${esc(b.notes || '')}</textarea></label>
  ${LIGHTBOX ? `<div class="lightbox" data-act="lbClose"><img src="${LIGHTBOX}" alt=""></div>` : ''}`;
}
function itemHtml(it, i, n) {
  const tools = `<div class="it-tools"><button class="icon-btn" data-act="itMove" data-i="${i}" data-d="-1" ${i === 0 ? 'disabled' : ''} title="Move earlier">←</button><button class="icon-btn" data-act="itMove" data-i="${i}" data-d="1" ${i === n - 1 ? 'disabled' : ''} title="Move later">→</button><button class="icon-btn del" data-act="itDel" data-i="${i}" title="Remove">${ic('trash')}</button></div>`;
  if (it.type === 'image') return `<figure class="it">${tools}<img src="${it.src}" alt="" data-act="lbOpen" data-i="${i}"><input class="it-cap" value="${esc(it.caption || '')}" placeholder="Add a caption…" data-chg="itCap" data-i="${i}"></figure>`;
  if (it.type === 'note') return `<figure class="it note">${tools}<textarea data-chg="itText" data-i="${i}" placeholder="Write a note…">${esc(it.text || '')}</textarea></figure>`;
  if (it.type === 'link') return `<figure class="it link">${tools}<div style="padding:14px"><div class="small muted">${esc((it.url || '').replace(/^https?:\/\/(www\.)?/, '').split('/')[0])}</div><b style="display:block;margin:4px 0 10px;word-break:break-word">${esc(it.caption || it.url)}</b><button class="btn sm" data-act="openLink" data-url="${esc(it.url)}">Open link</button></div></figure>`;
  if (it.type === 'color') return `<figure class="it">${tools}<div style="height:120px;background:${it.hex}"></div><input class="it-cap" value="${esc(it.caption || it.hex)}" data-chg="itCap" data-i="${i}"></figure>`;
  return '';
}
const curBoard = () => S.boards.find(x => x.id === BOARD_OPEN);
async function addFiles(files) {
  const b = curBoard(); if (!b) return;
  const list = [...files].filter(f => /^image\//.test(f.type)); if (!list.length) return;
  toast(`Adding ${list.length} photo${list.length > 1 ? 's' : ''}…`);
  for (const f of list) { const r = await fileToJpeg(f); if (r) b.items.push({ id: uid('it'), type: 'image', ...r, caption: '' }); }
  save(); render();
}
function mountBoards() {
  const drop = $('#boardDrop'); if (!drop) return;
  drop.addEventListener('dragover', (e) => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); drop.classList.add('over'); } });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); addFiles(e.dataTransfer.files); });
}
document.addEventListener('paste', (e) => {
  if (!BOARD_OPEN || !$('#boardDrop')) return;
  const files = [...(e.clipboardData || {}).items || []].filter(i => i.kind === 'file').map(i => i.getAsFile()).filter(Boolean);
  if (files.length) { e.preventDefault(); addFiles(files); return; }
  const t = (e.clipboardData.getData('text') || '').trim();
  if (/^https?:\/\//.test(t) && !/input|textarea/i.test(document.activeElement.tagName)) { curBoard().items.push({ id: uid('it'), type: 'link', url: t, caption: '' }); save(); render(); }
});
function boardPrintHtml(b) {
  const imgs = b.items.filter(i => i.type === 'image' || i.type === 'color');
  return `<div class="p-head"><div><div style="font-size:9pt;text-transform:uppercase;letter-spacing:1px;color:#666">${esc(coupleNames())} · Moodboard</div><h1>${esc(b.name)}</h1></div><div class="c"><span style="font-size:7.5pt;color:#999">Planned with Wedstra</span></div></div>
    ${(b.palette || []).length ? `<div style="display:flex;gap:6px;margin-bottom:10px">${b.palette.map(h => `<div style="text-align:center;font-size:7.5pt"><div style="width:46px;height:46px;border-radius:6px;background:${h};-webkit-print-color-adjust:exact;print-color-adjust:exact;border:1px solid #ddd"></div>${h}</div>`).join('')}</div>` : ''}
    ${b.notes ? `<p style="font-size:10pt;margin:0 0 10px">${esc(b.notes).replace(/\n/g, '<br>')}</p>` : ''}
    <div style="columns:3;column-gap:8px">${imgs.map(i => `<div style="break-inside:avoid;margin-bottom:8px">${i.type === 'image' ? `<img src="${i.src}" style="width:100%;border-radius:4px;display:block">` : `<div style="height:60px;background:${i.hex};-webkit-print-color-adjust:exact;print-color-adjust:exact"></div>`}${i.caption ? `<div style="font-size:8pt;color:#555;margin-top:2px">${esc(i.caption)}</div>` : ''}</div>`).join('')}</div>
    ${b.items.filter(i => i.type === 'note' && i.text).map(i => `<p style="font-size:9.5pt;border-left:3px solid #ccc;padding-left:8px">${esc(i.text)}</p>`).join('')}
    ${b.items.filter(i => i.type === 'link').map(i => `<div style="font-size:8.5pt">🔗 ${esc(i.caption ? i.caption + ' - ' : '')}${esc(i.url)}</div>`).join('')}`;
}
Object.assign(ACTIONS, {
  boardNew: () => openModal(`<div class="modal-head"><h2>New moodboard</h2><button class="icon-btn" data-act="closeModal">${ic('x')}</button></div><div class="modal-body grid"><label class="field">Board name<input type="text" id="bName" placeholder="e.g., Reception decor"></label><div class="chips">${BOARD_IDEAS.map(n => `<button class="chip" data-act="boardQuick" data-name="${esc(n)}">${esc(n)}</button>`).join('')}</div></div><div class="modal-foot"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="boardCreate">Create</button></div>`),
  boardCreate: () => { const n = $('#bName').value.trim(); if (!n) return toast('Name your board'); ACTIONS.boardQuick({ dataset: { name: n } }); },
  boardQuick: (el) => { const b = { id: uid('bd'), name: el.dataset.name, items: [], palette: [], notes: '', created: new Date().toISOString() }; S.boards.push(b); BOARD_OPEN = b.id; save(); closeModal(); render(); },
  boardOpen: (el) => { BOARD_OPEN = el.dataset.id; LIGHTBOX = null; render(); },
  boardBack: () => { BOARD_OPEN = null; LIGHTBOX = null; render(); },
  boardDel: async () => { const b = curBoard(); if (!(await confirmBox('Delete “' + b.name + '”?', 'All photos and notes on this board are removed.', 'Delete'))) return; S.boards = S.boards.filter(x => x !== b); BOARD_OPEN = null; save(); render(); },
  boardAddImg: () => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = true; i.onchange = () => addFiles(i.files); i.click(); },
  boardAddNote: () => { curBoard().items.push({ id: uid('it'), type: 'note', text: '' }); save(); render(); const t = $$('.it.note textarea'); t[t.length - 1]?.focus(); },
  boardAddLink: () => openModal(`<div class="modal-head"><h2>Add a link</h2></div><div class="modal-body grid"><label class="field">Link (Pinterest, Instagram, TikTok, a supplier page…)<input type="url" id="lkUrl" placeholder="https://"></label><label class="field">Label (optional)<input type="text" id="lkCap" placeholder="e.g., Love this arch"></label></div><div class="modal-foot"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="boardSaveLink">Add</button></div>`),
  boardSaveLink: () => { const u = $('#lkUrl').value.trim(); if (!/^https?:\/\//.test(u)) return toast('Paste a full link starting with https://'); curBoard().items.push({ id: uid('it'), type: 'link', url: u.replace(/^http:/, 'https:'), caption: $('#lkCap').value.trim() }); save(); closeModal(); render(); },
  boardAddColor: () => openModal(`<div class="modal-head"><h2>Add a color</h2></div><div class="modal-body row"><input type="color" id="clr" value="#f2805a" style="width:70px;height:48px;border:1px solid var(--line);border-radius:10px;padding:3px"><input type="text" id="clrName" placeholder="Name, e.g., Pretty Papaya" style="flex:1"></div><div class="modal-foot"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="boardSaveColor">Add</button></div>`),
  boardSaveColor: () => { const b = curBoard(), hex = $('#clr').value; b.items.push({ id: uid('it'), type: 'color', hex, caption: $('#clrName').value.trim() || hex }); b.palette = [...new Set([...(b.palette || []), hex])].slice(0, 8); save(); closeModal(); render(); },
  boardSuggest: async () => { const b = curBoard(); const srcs = b.items.filter(i => i.type === 'image').map(i => i.src); if (!srcs.length) return toast('Add some photos first'); const p = await extractPalette(srcs); const manual = b.items.filter(i => i.type === 'color').map(i => i.hex); b.palette = [...new Set([...manual, ...p])].slice(0, 8); save(); render(); toast('Palette pulled from your photos'); },
  boardUsePalette: () => {
    const p = curBoard().palette.slice();
    const byLum = p.slice().sort((a, c) => lum(c) - lum(a));
    const bg = lum(byLum[0]) > 0.75 ? byLum[0] : '#fcf8f3';
    const ink = lum(byLum[byLum.length - 1]) < 0.06 ? byLum[byLum.length - 1] : '#1f2a2e';
    const mids = p.filter(h => h !== bg && h !== ink).sort((a, c) => sat(c) - sat(a));
    const accent = mids.find(h => lum(h) < 0.3) || mids[0] || p[0];
    const pop = mids.find(h => h !== accent) || accent;
    setPalette('bg', bg); setPalette('ink', ink); setPalette('accent', accent); setPalette('pop', pop);
    save(); render(); toast('Your app now uses this palette. Change it anytime in Settings.');
  },
  swatchCopy: (el, e) => { if (e.target.closest('.sw-x')) return; copyText(el.dataset.hex); },
  swatchDel: (el) => { const b = curBoard(); b.palette.splice(+el.dataset.i, 1); save(); render(); },
  itDel: (el) => { curBoard().items.splice(+el.dataset.i, 1); save(); render(); },
  itMove: (el) => { const it = curBoard().items, i = +el.dataset.i, j = i + +el.dataset.d; if (j < 0 || j >= it.length) return; [it[i], it[j]] = [it[j], it[i]]; save(); render(); },
  lbOpen: (el) => { LIGHTBOX = curBoard().items[+el.dataset.i].src; render(); },
  lbClose: () => { LIGHTBOX = null; render(); },
  boardPrint: () => { $('#print-root').innerHTML = `<section class="p-sheet">${boardPrintHtml(curBoard())}</section>`; if (window.vow) window.vow.print(); else window.print(); },
  boardEmail: () => {
    const sup = S.crm.contacts.filter(c => c.email);
    if (!sup.length) { toast('Add the supplier in Outreach first (with their email)'); return; }
    openModal(`<div class="modal-head"><h2>Email “${esc(curBoard().name)}”</h2><button class="icon-btn" data-act="closeModal">${ic('x')}</button></div><div class="modal-body grid"><label class="field">Send to<select id="bdTo">${sup.map(c => `<option value="${c.id}">${esc(c.name || c.email)}${c.company ? ' - ' + esc(c.company) : ''}</option>`).join('')}</select></label><div class="small muted">With a connected email, the photos are attached automatically. Otherwise, save the board as a PDF (Print / PDF) and attach it in your email.</div></div><div class="modal-foot"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="boardEmailGo">Continue</button></div>`);
  },
  boardEmailGo: () => {
    const b = curBoard(), c = S.crm.contacts.find(x => x.id === $('#bdTo').value);
    closeModal(); ACTIONS.crmCompose({ dataset: { id: c.id } });
    setTimeout(() => { const s = $('#cmpSub'), body = $('#cmpBody'), sel = $('#cmpBoard'); if (s) s.value = `Our ${b.name} inspiration - ${coupleNames()}`; if (body) body.value = `Hi ${(c.name || '').split(' ')[0] || 'there'},\n\nSharing our moodboard for ${b.name.toLowerCase()} so you can see the look we're going for.${b.notes ? '\n\nNotes: ' + b.notes : ''}${(b.palette || []).length ? '\n\nOur colors: ' + b.palette.join(', ') : ''}\n\nLet us know what you think!\n${coupleNames()}`; if (sel) sel.value = b.id; }, 50);
  }
});
Object.assign(CHANGES, {
  boardName: (el) => { curBoard().name = el.value.trim() || 'Moodboard'; save(); },
  boardNotes: (el) => { curBoard().notes = el.value; save(); },
  itCap: (el) => { curBoard().items[+el.dataset.i].caption = el.value; save(); },
  itText: (el) => { curBoard().items[+el.dataset.i].text = el.value; save(); }
});
