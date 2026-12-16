// Wedstra printables - OTD packets for the Coordinator, Maid of Honor and Best Man + single sheets
/* global S, esc, ic, money, fmtDate, fmtTime, personName, coupleNames, IS_APP, toast, sum, supplierPaid, num, seatingSVG, guestTable, openTasks, paymentsDue, ACTIONS, CHANGES, $, $$, save, render, leadName, mohName, bmName, sortedEnt, MOH_ROLES, BM_ROLES, INSTRUCTION_SECTIONS */
const PACKETS = [
  { id: 'coord', title: 'OTD packet - Coordinator', who: () => (S.suppliers.find(s => s.type === 'Coordinator') || {}).name || 'your coordinator', desc: 'Everything: venue addresses & contacts, full run sheet, supplier contact list with crew meals, payment release sheet with signatures, entourage & processional, special instructions, family photo list, flowers, HMUA schedule, essentials checklists, seating.', sheets: ['details', 'runsheet', 'supcontacts', 'payrelease', 'entourage', 'instructions', 'photos', 'flowers', 'hmua', 'meals', 'kits', 'checkin', 'tables', 'dietary'] },
  { id: 'moh', title: 'OTD packet - Maid of Honor', who: () => mohName() || 'your Maid of Honor', desc: 'Her moments on the timeline, the bridesmaids and their jobs, hair & makeup schedule, bride essentials, her instructions, payments she hands over, family photo list and key contacts.', sheets: ['contacts', 'runsheet', 'team', 'hmua', 'instructions', 'payrelease', 'photos', 'kits'] },
  { id: 'bm', title: 'OTD packet - Best Man', who: () => bmName() || 'your Best Man', desc: 'His moments on the timeline, the groomsmen and bearers with their jobs, groom essentials, ring duty, his instructions, payments he hands over, family photo list and key contacts.', sheets: ['contacts', 'runsheet', 'team', 'instructions', 'payrelease', 'photos', 'kits'] }
];
const SHEETS = [
  { id: 'details', title: 'Wedding details', desc: 'Places, addresses, contact persons, times, theme, preferences and room assignments.' },
  { id: 'runsheet', title: 'Day-of run sheet', desc: 'Minute-by-minute timeline with who handles each moment and a tick box.' },
  { id: 'supcontacts', title: 'Supplier contact list', desc: 'Every supplier with contact person, number, page, arrival time, crew head count and meals.' },
  { id: 'payrelease', title: 'Payment release sheet', desc: 'Deposit, balance, actual amount received, received by and signature - for handing over envelopes.' },
  { id: 'entourage', title: 'Entourage roll call & processional', desc: 'Everyone in processional order with role, job on the day and stand-in.' },
  { id: 'instructions', title: 'Special instructions', desc: 'Your notes for prep, ceremony and reception.' },
  { id: 'photos', title: 'Family photo list', desc: 'Group photos after the ceremony, in order, with tick boxes.' },
  { id: 'flowers', title: 'Flowers for the entourage', desc: 'Quantities and type of flower per group.' },
  { id: 'hmua', title: 'Hair & makeup schedule', desc: 'Who sits in which chair, when.' },
  { id: 'meals', title: 'Entourage & family meals and rooms', desc: 'Who gets breakfast, lunch, dinner and which room.' },
  { id: 'checkin', title: 'Guest check-in list (A - Z)', desc: 'Alphabetical attending guests with table number and tick box.' },
  { id: 'tables', title: 'Seating by table', desc: 'Each table with its guests - for ushers and the caterer.' },
  { id: 'floor', title: 'Floor plan', desc: 'The seat planner layout as a printable map.' },
  { id: 'kits', title: 'Packing lists & kits', desc: 'Essentials checklists with tick boxes.' },
  { id: 'dietary', title: 'Dietary needs for the caterer', desc: 'Guests with allergies or special meals, with their table.' },
  { id: 'todos', title: 'Open to-dos by person', desc: 'What is still left, grouped by who is responsible.' }
];
const box = '<span class="p-box"></span>';
const nl = (t) => esc(t).replace(/\n/g, '<br>');
function pHead(title, lead) {
  const forWho = lead ? `<div style="font-size:9pt;color:#555;margin-top:2px">For: <b>${esc(leadName(lead))}</b>${lead === 'moh' && mohName() ? ' - ' + esc(mohName()) : lead === 'bm' && bmName() ? ' - ' + esc(bmName()) : ''}</div>` : '';
  return `<div class="p-head"><div><div style="font-size:9pt;text-transform:uppercase;letter-spacing:1px;color:#666">${esc(coupleNames())}</div><h1>${esc(title)}</h1>${forWho}</div><div class="c"><span style="font-size:7.5pt;color:#999">Planned with Wedstra</span><br>${esc(fmtDate(S.setup.weddingDate, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }))}<br>${esc(S.setup.venue || '')}</div></div>`;
}
const leadMatch = (val, lead) => !lead || lead === 'coord' || !val || val === lead;
const MOH_LANES = ['Couple', 'Hair & Makeup', 'Entourage', 'Program'];
const BM_LANES = ['Couple', 'Entourage', 'Program'];
const notElder = (e) => !/parent|sponsor|officiant|family/i.test(e.role);
const isMohSide = (e) => MOH_ROLES.includes(e.role) || (e.side === 'Bride' && notElder(e));
const isBmSide = (e) => BM_ROLES.includes(e.role) || (e.side === 'Groom' && notElder(e));

function buildSheet(id, lead) {
  const attending = S.guests.filter(g => g.rsvp === 'Attending');
  switch (id) {
    case 'details': {
      const d = S.details;
      return pHead('Wedding Details', lead) + `<table class="p-tbl"><thead><tr><th>Place</th><th>Venue</th><th>Complete address</th><th>Contact person</th><th>Phone</th><th>Time</th></tr></thead><tbody>${d.locations.map(l => `<tr><td><b>${esc(l.type)}</b></td><td>${esc(l.name)}</td><td>${esc(l.address)}</td><td>${esc(l.contact)}</td><td>${esc(l.phone)}</td><td>${fmtTime(l.time)}</td></tr>`).join('')}</tbody></table>
        <table class="p-tbl"><tbody><tr><td style="width:30%"><b>Couple</b></td><td>${esc(coupleNames())}</td></tr><tr><td><b>Total guests</b></td><td>${S.setup.guestTarget || attending.length || ''}</td></tr><tr><td><b>Theme</b></td><td>${esc(d.theme)}</td></tr><tr><td><b>Motif</b></td><td>${esc(d.motif)}</td></tr><tr><td><b>Hashtag</b></td><td>${esc(d.hashtag)}</td></tr></tbody></table>
        <div class="p-sec">Preferences</div><table class="p-tbl"><tbody>${d.prefs.map(p => `<tr><td>${esc(p.q)}</td><td style="width:22%"><b>${esc(p.a || ' - ')}</b></td></tr>`).join('')}</tbody></table>
        ${d.rooms.some(r => r.room) ? `<div class="p-sec">Room assignments</div><table class="p-tbl"><tbody>${d.rooms.filter(r => r.who || r.room).map(r => `<tr><td style="width:40%">${esc(r.who)}</td><td><b>${esc(r.room)}</b></td></tr>`).join('')}</tbody></table>` : ''}`;
    }
    case 'contacts': {
      const coord = S.suppliers.find(s => s.type === 'Coordinator');
      const key = S.suppliers.filter(s => s.status === 'Booked' && ['Coordinator', 'Hair & Makeup', 'Photo & Video', 'Venue', 'Catering', 'Transportation', 'Host / Emcee'].includes(s.type));
      const ppl = [...sortedEnt().filter(e => e.name && (MOH_ROLES.includes(e.role) || BM_ROLES.includes(e.role) || /parent/i.test(e.role)))];
      return pHead('Key Contacts', lead) + `<table class="p-tbl"><tbody>${S.details.locations.map(l => `<tr><td style="width:28%"><b>${esc(l.type)}</b></td><td>${esc(l.name)}${l.address ? '<br><span style="color:#555">' + esc(l.address) + '</span>' : ''}</td><td style="width:24%">${esc(l.contact)} ${esc(l.phone)}</td></tr>`).join('')}</tbody></table>
        <div class="p-sec">People to call</div><table class="p-tbl"><tbody>${coord ? `<tr><td style="width:28%"><b>Coordinator</b></td><td>${esc(coord.name)} ${esc(coord.contactPerson || '')}</td><td style="width:24%">${esc(coord.phone || '')}</td></tr>` : ''}${ppl.map(e => `<tr><td><b>${esc(e.role)}</b></td><td>${esc(e.name)}</td><td>${esc(e.contact)}</td></tr>`).join('')}${key.filter(s => s !== coord).map(s => `<tr><td><b>${esc(s.type)}</b></td><td>${esc(s.name)} ${esc(s.contactPerson || '')}</td><td>${esc(s.phone || '')}</td></tr>`).join('')}</tbody></table>`;
    }
    case 'runsheet': {
      let rows = S.timeline.slice().sort((a, b) => (a.time || '').localeCompare(b.time || ''));
      if (lead === 'moh') rows = rows.filter(r => r.lead === 'moh' || (!r.lead && MOH_LANES.includes(r.lane)));
      if (lead === 'bm') rows = rows.filter(r => r.lead === 'bm' || (!r.lead && BM_LANES.includes(r.lane)));
      return pHead(lead && lead !== 'coord' ? 'Your Timeline' : 'Day-of Run Sheet', lead) + `<table class="p-tbl"><thead><tr><th style="width:24px">✓</th><th style="width:70px">Time</th><th>What happens</th><th>Group</th><th>Handled by</th><th>Where</th></tr></thead><tbody>${rows.map(r => `<tr><td>${box}</td><td><b>${fmtTime(r.time)}</b></td><td>${esc(r.title)}</td><td>${esc(r.lane)}</td><td>${r.lead === lead && lead ? '<b>YOU</b>' : esc(leadName(r.lead))}</td><td>${esc(r.location)}</td></tr>`).join('')}</tbody></table>
        ${(lead === 'coord' || !lead) && S.suppliers.some(s => s.status === 'Booked' && s.arrival) ? `<div class="p-sec">Supplier arrivals</div><table class="p-tbl"><tbody>${S.suppliers.filter(s => s.status === 'Booked' && s.arrival).sort((a, b) => a.arrival.localeCompare(b.arrival)).map(s => `<tr><td style="width:24px">${box}</td><td style="width:80px"><b>${fmtTime(s.arrival)}</b></td><td>${esc(s.name)} <span style="color:#666">(${esc(s.type)})</span></td><td style="width:22%">${esc(s.phone || '')}</td></tr>`).join('')}</tbody></table>` : ''}`;
    }
    case 'supcontacts': {
      const list = S.suppliers.filter(s => s.status !== 'Cancelled').sort((a, b) => (a.type || '').localeCompare(b.type || ''));
      return pHead('Supplier Contact List', lead) + `<table class="p-tbl"><thead><tr><th>Supplier</th><th>Business</th><th>Contact person</th><th>Contact no.</th><th>Page</th><th>Arrives</th><th>Crew</th><th>B</th><th>L</th><th>D</th></tr></thead><tbody>${list.map(s => `<tr><td>${esc(s.type)}</td><td><b>${esc(s.name)}</b></td><td>${esc(s.contactPerson || '')}</td><td style="white-space:nowrap">${esc(s.phone || '')}</td><td style="font-size:7.5pt;word-break:break-all">${esc((s.facebook || '').replace(/^https?:\/\/(www\.)?/, ''))}</td><td>${fmtTime(s.arrival)}</td><td>${s.crew || ''}</td><td>${s.mealB ? '✓' : ''}</td><td>${s.mealL ? '✓' : ''}</td><td>${s.mealD ? '✓' : ''}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="6"><b>Total crew meals</b></td><td><b>${sum(list, s => s.crew)}</b></td><td><b>${sum(list.filter(s => s.mealB), s => s.crew)}</b></td><td><b>${sum(list.filter(s => s.mealL), s => s.crew)}</b></td><td><b>${sum(list.filter(s => s.mealD), s => s.crew)}</b></td></tr></tfoot></table>
        ${list.filter(s => s.requirements).length ? '<div class="p-sec">What suppliers need from us</div>' + list.filter(s => s.requirements).map(s => `<p style="margin:0 0 6px;font-size:9pt"><b>${esc(s.name)}:</b> ${nl(s.requirements)}</p>`).join('') : ''}`;
    }
    case 'payrelease': {
      const list = S.suppliers.filter(s => s.status === 'Booked' && leadMatch(s.releasedBy || 'coord', lead) && (lead !== 'moh' && lead !== 'bm' || (s.releasedBy === lead)));
      if ((lead === 'moh' || lead === 'bm') && !list.length) return pHead('Payments to Hand Over', lead) + '<p>No payments assigned to you. 🙌</p>';
      return pHead(lead === 'moh' || lead === 'bm' ? 'Payments to Hand Over' : 'Payment Release Sheet', lead) + `<table class="p-tbl"><thead><tr><th>Supplier</th><th>Total</th><th>Deposited</th><th>Balance to release</th><th>Released by</th><th>Actual amount received</th><th>Received by</th><th style="width:18%">Signature & date</th></tr></thead><tbody>${list.map(s => { const paid = supplierPaid(s); const bal = num(s.price) - paid; return `<tr style="height:30px"><td><b>${esc(s.name)}</b><br><span style="color:#666">${esc(s.type)}${s.mop ? ' · ' + esc(s.mop) : ''}</span></td><td>${s.price ? money(s.price) : ''}</td><td>${money(paid)}</td><td><b>${!num(s.price) ? ' - ' : bal > 0 ? money(bal) : 'Fully paid'}</b></td><td>${esc(leadName(s.releasedBy || 'coord'))}</td><td></td><td></td><td></td></tr>`; }).join('')}</tbody><tfoot><tr><td colspan="3"><b>Total to release</b></td><td><b>${money(sum(list, s => Math.max(0, num(s.price) - supplierPaid(s))))}</b></td><td colspan="4"></td></tr></tfoot></table><div class="p-note">Count the cash with the supplier, write the actual amount, and ask them to sign.</div>`;
    }
    case 'entourage': {
      const list = sortedEnt();
      return pHead('Entourage Roll Call & Processional', lead) + `<table class="p-tbl"><thead><tr><th style="width:26px">#</th><th style="width:24px">✓</th><th>Name</th><th>Role</th><th>Job on the day</th><th>Contact</th><th>Stand-in</th></tr></thead><tbody>${list.map((e, i) => `<tr><td>${i + 1}</td><td>${e.name ? box : ''}</td><td><b>${esc(e.name)}</b></td><td>${esc(e.role)}</td><td>${esc(e.duty)}</td><td>${esc(e.contact)}</td><td>${esc(e.proxy)}</td></tr>`).join('')}</tbody></table>`;
    }
    case 'team': {
      const mine = sortedEnt().filter(e => e.name && (lead === 'moh' ? isMohSide(e) : isBmSide(e)));
      const others = sortedEnt().filter(e => e.name && e.duty && !mine.includes(e));
      return pHead(lead === 'moh' ? 'Your Bridesmaids & Their Jobs' : 'Your Groomsmen, Bearers & Their Jobs', lead) + `<table class="p-tbl"><thead><tr><th style="width:24px">✓</th><th>Name</th><th>Role</th><th>Job on the day</th><th>Contact</th><th>Room</th></tr></thead><tbody>${mine.map(e => `<tr><td>${box}</td><td><b>${esc(e.name)}</b></td><td>${esc(e.role)}</td><td>${esc(e.duty)}</td><td>${esc(e.contact)}</td><td>${esc(e.room)}</td></tr>`).join('') || '<tr><td colspan="6">Add names in Entourage & roles.</td></tr>'}</tbody></table>
        ${others.length ? `<div class="p-sec">Other jobs on the day</div><table class="p-tbl"><tbody>${others.map(e => `<tr><td style="width:30%"><b>${esc(e.name)}</b></td><td style="width:25%">${esc(e.role)}</td><td>${esc(e.duty)}</td></tr>`).join('')}</tbody></table>` : ''}`;
    }
    case 'instructions': {
      const list = S.instructions.filter(x => x.text && (lead === 'coord' || !lead || !x.for || x.for === lead));
      return pHead('Special Instructions', lead) + (list.length ? INSTRUCTION_SECTIONS.map(sec => { const l = list.filter(x => x.section === sec); return l.length ? `<div class="p-sec">${esc(sec)}</div><table class="p-tbl"><tbody>${l.map(x => `<tr><td style="width:24px">${box}</td><td>${esc(x.text)}</td><td style="width:20%">${x.for === lead && lead ? '<b>YOU</b>' : esc(leadName(x.for) || 'Everyone')}</td></tr>`).join('')}</tbody></table>` : ''; }).join('') : '<p>No special instructions.</p>');
    }
    case 'photos': return pHead('Family Photo List', lead) + `<div class="p-note">After the ceremony, call each group in this order so the photos go quickly.</div><table class="p-tbl"><tbody>${S.photos.map((p, i) => `<tr><td style="width:24px">${box}</td><td style="width:26px">${i + 1}</td><td>${esc(p.text)}</td></tr>`).join('')}</tbody></table>`;
    case 'flowers': return pHead('Flowers for the Entourage', lead) + `<table class="p-tbl"><thead><tr><th>For</th><th>Male</th><th>Female</th><th>Type of flower</th><th style="width:24px">✓</th></tr></thead><tbody>${S.flowers.map(f => `<tr><td><b>${esc(f.detail)}</b></td><td>${esc(f.male)}</td><td>${esc(f.female)}</td><td>${esc(f.type)}</td><td>${box}</td></tr>`).join('')}</tbody></table>`;
    case 'hmua': return pHead('Hair & Makeup Schedule', lead) + (S.hmua.length ? `<table class="p-tbl"><thead><tr><th style="width:80px">Time</th><th>Who</th><th>Artist</th><th style="width:24px">✓</th></tr></thead><tbody>${S.hmua.slice().sort((a, b) => (a.time || '').localeCompare(b.time || '')).map(h => `<tr><td><b>${fmtTime(h.time)}</b></td><td>${esc(h.name)}</td><td>${esc(h.artist)}</td><td>${box}</td></tr>`).join('')}</tbody></table>` : '<p>No schedule yet - ask your HMUA for their sequence.</p>');
    case 'meals': {
      const list = sortedEnt().filter(e => e.name);
      return pHead('Entourage & Family Meals and Rooms', lead) + `<table class="p-tbl"><thead><tr><th>Name</th><th>Role</th><th>B</th><th>L</th><th>D</th><th>Room</th></tr></thead><tbody>${list.map(e => `<tr><td><b>${esc(e.name)}</b></td><td>${esc(e.role)}</td><td>${e.mealB ? '✓' : ''}</td><td>${e.mealL ? '✓' : ''}</td><td>${e.mealD ? '✓' : ''}</td><td>${esc(e.room)}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="2"><b>Totals</b></td><td><b>${list.filter(e => e.mealB).length}</b></td><td><b>${list.filter(e => e.mealL).length}</b></td><td><b>${list.filter(e => e.mealD).length}</b></td><td></td></tr></tfoot></table>`;
    }
    case 'checkin': {
      const list = attending.slice().sort((a, b) => a.name.localeCompare(b.name));
      return pHead('Guest Check-in', lead) + `<div class="p-note">${list.length} attending guests</div><table class="p-tbl"><thead><tr><th style="width:24px">✓</th><th>Guest</th><th>Household</th><th>Table</th><th>Notes</th></tr></thead><tbody>${list.map(g => `<tr><td>${box}</td><td><b>${esc(g.name)}</b></td><td>${esc(g.household || '')}</td><td>${esc(guestTable(g.id))}</td><td>${esc(g.dietary || '')}</td></tr>`).join('')}</tbody></table>`;
    }
    case 'tables': {
      const ts = S.seating.tables.filter(t => t.shape !== 'marker');
      return pHead('Seating by Table', lead) + `<div class="p-tables">${ts.map(t => `<div class="p-table"><b>${esc(t.name)} <span style="font-weight:400;color:#666">(${t.seats.filter(Boolean).length}/${t.seats.length})</span></b>${t.seats.map((gid, i) => { const g = S.guests.find(x => x.id === gid); return g ? `<div>${i + 1}. ${esc(g.name)}${g.dietary ? ' <i style="color:#666">· ' + esc(g.dietary) + '</i>' : ''}</div>` : ''; }).join('')}</div>`).join('')}</div>`;
    }
    case 'floor': return pHead('Floor Plan', lead) + (seatingSVG() || '<p>No tables yet.</p>');
    case 'kits': {
      const lists = S.checklists.filter(c => lead === 'coord' || !lead || c.for === lead || c.items.some(i => personLead(i.assignee) === lead));
      return pHead(lead === 'moh' || lead === 'bm' ? 'Your Checklists' : 'Essentials Checklists', lead) + (lists.map(c => `<div class="p-sec">${esc(c.name)}${c.for ? ` <span style="font-size:9pt;color:#666">· ${esc(leadName(c.for))}</span>` : ''}</div><table class="p-tbl"><tbody>${c.items.map(i => `<tr><td style="width:24px">${i.done ? '✓' : box}</td><td>${esc(i.text)}</td><td style="width:30%">${esc(personName(i.assignee))}</td></tr>`).join('')}</tbody></table>`).join('') || '<p>No checklists assigned.</p>');
    }
    case 'dietary': {
      const list = attending.filter(g => g.dietary);
      return pHead('Dietary Needs', lead) + (list.length ? `<table class="p-tbl"><thead><tr><th>Guest</th><th>Table</th><th>Dietary need</th></tr></thead><tbody>${list.map(g => `<tr><td><b>${esc(g.name)}</b></td><td>${esc(guestTable(g.id))}</td><td>${esc(g.dietary)}</td></tr>`).join('')}</tbody></table>` : '<p>No dietary needs recorded.</p>');
    }
    case 'todos': {
      const groups = {};
      openTasks().forEach(t => { const k = personName(t.assignee) || 'Unassigned'; (groups[k] = groups[k] || []).push(t); });
      return pHead('Open To-dos by Person', lead) + Object.entries(groups).map(([k, list]) => `<div class="p-sec">${esc(k)} (${list.length})</div><table class="p-tbl"><tbody>${list.sort((a, b) => (a.due || '9').localeCompare(b.due || '9')).map(t => `<tr><td style="width:24px">${box}</td><td>${esc(t.title)}</td><td style="width:22%">${esc(t.category || '')}</td><td style="width:18%">${fmtDate(t.due)}</td></tr>`).join('')}</tbody></table>`).join('') +
        (paymentsDue().length ? `<div class="p-sec">Unpaid payments</div><table class="p-tbl"><tbody>${paymentsDue().map(p => `<tr><td style="width:24px">${box}</td><td>${esc(p.name)} - ${esc(p.label || '')}</td><td style="width:22%">${money(p.amount)}</td><td style="width:18%">${fmtDate(p.due)}</td></tr>`).join('')}</tbody></table>` : '');
    }
  }
  return '';
}
function personLead(pid) { const p = S.people.find(x => x.id === pid); if (!p) return ''; return /maid|matron/i.test(p.name + p.role) ? 'moh' : /best man/i.test(p.name + p.role) ? 'bm' : /coord/i.test(p.name + p.role) ? 'coord' : ''; }

function viewPrint() {
  const chosen = S.ui.printSel || ['runsheet', 'supcontacts', 'entourage', 'checkin', 'tables', 'kits'];
  return `<div class="page-head"><div class="grow"><h1>Print day-of checklists</h1><p>Hand each person their own packet so nobody has to ask the couple anything on the day. Everything prints on A4.</p></div></div>
  <h3 style="margin-bottom:10px">On-the-day packets</h3>
  <div class="grid g3" style="margin-bottom:26px">${PACKETS.map(p => `<div class="card" style="display:flex;flex-direction:column;gap:10px"><div><h3 style="margin:0 0 4px">${esc(p.title.replace('OTD packet - ', 'OTD for '))}</h3><div class="small muted">For ${esc(p.who())} · ${p.sheets.length} pages</div></div><p class="small" style="margin:0;line-height:1.5;flex:1">${p.desc}</p>
    <div class="row"><button class="btn primary" data-act="printPacket" data-id="${p.id}">${ic('printer')} Print</button>${IS_APP ? `<button class="btn" data-act="pdfPacket" data-id="${p.id}">${ic('download')} Save PDF</button>` : ''}</div></div>`).join('')}</div>
  <h3 style="margin-bottom:10px">Or pick single sheets</h3>
  <div class="grid" style="grid-template-columns:1fr 320px;align-items:start">
    <div class="print-pick">${SHEETS.map(s => `<label><input type="checkbox" data-chg="printSel" value="${s.id}" ${chosen.includes(s.id) ? 'checked' : ''}><div><b>${s.title}</b><div class="small muted" style="margin-top:3px">${s.desc}</div></div></label>`).join('')}</div>
    <div class="card" style="position:sticky;top:0"><h3>Selected sheets</h3><p class="small muted" style="line-height:1.5">${chosen.length} sheet${chosen.length === 1 ? '' : 's'} selected.</p>
      <div class="grid" style="gap:8px"><button class="btn primary lg" data-act="doPrint" style="justify-content:center">${ic('printer')} Print</button>${IS_APP ? `<button class="btn lg" data-act="doPdf" style="justify-content:center">${ic('download')} Save as PDF</button>` : ''}</div></div>
  </div>`;
}
function preparePrint(sheets, lead) {
  const chosen = sheets || S.ui.printSel || ['runsheet', 'supcontacts', 'entourage', 'checkin', 'tables', 'kits'];
  if (!chosen.length) { toast('Pick at least one sheet'); return false; }
  $('#print-root').innerHTML = chosen.map(id => `<section class="p-sheet">${buildSheet(id, lead)}</section>`).join('');
  return true;
}
async function runPrint(pdfName) {
  if (pdfName) { const r = await window.vow.savePdf(pdfName); if (r.ok) toast('PDF saved'); return; }
  if (IS_APP) await window.vow.print(); else window.print();
}
Object.assign(ACTIONS, {
  doPrint: () => { if (preparePrint()) runPrint(); },
  doPdf: () => { if (preparePrint()) runPrint(coupleNames() + ' - Day-of sheets'); },
  printPacket: (el) => { const p = PACKETS.find(x => x.id === el.dataset.id); preparePrint(p.sheets, p.id); runPrint(); },
  pdfPacket: (el) => { const p = PACKETS.find(x => x.id === el.dataset.id); preparePrint(p.sheets, p.id); runPrint(coupleNames() + ' - ' + p.title.replace('OTD packet - ', 'OTD for ')); }
});
