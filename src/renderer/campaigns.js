// Wedstra email campaigns: one message to a group (guests, suppliers, sponsors…), personalised per person,
// with a per-person status: Not sent → Sent → Replied. Works with NO email connection: drafts open one by one in
// the couple's preferred email (or one BCC email), and replies are ticked by hand. With a connected email,
// "Send to everyone" sends automatically and replies are detected.
/* global S, save, esc, ic, uid, opt, $, $$, render, toast, openModal, closeModal, confirmBox, ACTIONS, CHANGES, help, IS_APP, openExternal, coupleNames, fmtDate, copyText, guestTable, EMAIL_ACCT, SEND_METHODS, emailSettingsModal, RSVP */
const CAMPAIGN_TEMPLATES = [
  ['Save the date', 'guests', 'Save the date - {couple}, {date}', 'Hi {first}!\n\nSave the date! We\'re getting married on {date} at {venue}, and we would love to celebrate with you.\n\nA formal invitation will follow.\n\nWith love,\n{couple}'],
  ['Invitation & RSVP', 'guests', 'You\'re invited - {couple}', 'Hi {first}!\n\nWe would be honored to have you at our wedding on {date} at {venue}.\n\nPlease RSVP here: {link}\nYour RSVP code: {code}\n\nWith love,\n{couple}'],
  ['RSVP reminder', 'guests', 'Friendly reminder: please RSVP - {couple}', 'Hi {first}!\n\nJust a gentle reminder to RSVP for our wedding on {date}. It helps us plan seats and food.\n\nRSVP: {link}\nYour code: {code}\n\nThank you!\n{couple}'],
  ['Your seat & final details', 'guests', 'See you on {date}! Your seat & details', 'Hi {first}!\n\nWe can\'t wait to see you on {date} at {venue}.\n\nYour table: {table}\n\nSee you there!\n{couple}'],
  ['Final details to suppliers', 'suppliers', 'Final details for {date} - {couple} wedding', 'Hi {first},\n\nOur wedding is coming up on {date} at {venue}. Please confirm:\n\n• Your call time / arrival\n• Your contact person on the day\n• Any remaining requirements from us\n\nThank you so much!\n{couple}'],
  ['Thank you', 'guests', 'Thank you from {couple} 💛', 'Hi {first}!\n\nThank you for celebrating with us. Having you there made our day so special.\n\nWith love,\n{couple}'],
  ['Sponsorship / brand pitch', 'brands', 'A wedding collaboration with {name}?', 'Hi {name} team,\n\nWe\'re {couple}, getting married on {date} with about {guests} guests. We\'d love to feature your brand at our wedding - on signage, socials and our thank-you notes.\n\nWould you be open to a small sponsorship or product collaboration?\n\nWarmly,\n{couple}'],
  ['Blank campaign', '', '', '']
];
const R_STATUS = ['Not sent', 'Sent', 'Replied', 'Bounced', 'Opted out'];
const R_CLS = { 'Not sent': '', Sent: 'accent', Replied: 'good', Bounced: 'bad', 'Opted out': 'warn' };
let CAMP_OPEN = null, STEP = null;
const curCamp = () => S.campaigns.find(c => c.id === CAMP_OPEN);
const validEmail = (e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(e || '').trim());

function fillFor(c, r, text) {
  const g = r.src === 'guest' ? S.guests.find(x => x.id === r.refId) : null;
  const first = (r.name || '').trim().split(/\s+/)[0] || 'there';
  return String(text || '').replace(/\{first\}/g, first).replace(/\{name\}/g, r.name || first).replace(/\{code\}/g, (g && g.code) || '')
    .replace(/\{table\}/g, (g && guestTable(g.id)) || 'to follow').replace(/\{date\}/g, fmtDate(S.setup.weddingDate, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) || 'our wedding day')
    .replace(/\{venue\}/g, S.setup.venue || 'our venue').replace(/\{couple\}/g, coupleNames()).replace(/\{link\}/g, S.setup.rsvpLink || '[RSVP link]').replace(/\{guests\}/g, S.setup.guestTarget || '');
}
const stats = (c) => { const o = { total: c.recipients.length }; R_STATUS.forEach(s => { o[s] = c.recipients.filter(r => r.status === s).length; }); return o; };

function viewCampaigns() { const c = curCamp(); return c ? campaignView(c) : campaignList(); }
function campaignList(embed) {
  return (embed ? `<div class="row" style="justify-content:flex-end;gap:6px;margin-bottom:12px;flex-wrap:wrap"><button class="btn primary" data-act="campNew">${ic('plus')} New campaign</button></div>` : `<div class="page-head"><div class="grow"><h1>Email campaigns ${help('Write one email, add the people who should get it, and Wedstra personalises it for each person ({first}, {code}, {table}…). Track who you sent it to and who replied. No email connection needed.')}</h1>
    <p>Send the same email to a group - save the dates, RSVP reminders, final details for suppliers, thank-yous - and see at a glance who got it and who replied.</p></div>
    <button class="btn" data-act="emailSettings">${ic('gear')} How I send emails</button><button class="btn primary" data-act="campNew">${ic('plus')} New campaign</button></div>`)
  + `${S.campaigns.length ? `<div class="grid g3">${S.campaigns.map(c => { const s = stats(c); const sent = s.Sent + s.Replied; return `<button class="card" style="text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:8px" data-act="campOpen" data-id="${c.id}">
      <div class="row" style="justify-content:space-between;flex-wrap:nowrap"><h3 style="margin:0">${esc(c.name)}</h3><span class="tiny muted">${fmtDate((c.created || '').slice(0, 10), { month: 'short', day: 'numeric' })}</span></div>
      <div class="small muted" style="min-height:2.6em">${esc(c.subject || 'No subject yet')}</div>
      <div class="bar"><div style="width:${s.total ? Math.round(sent / s.total * 100) : 0}%"></div></div>
      <div class="row" style="gap:6px"><span class="pill">${s.total} people</span><span class="pill accent">${sent} sent</span><span class="pill good">${s.Replied} replied</span>${s['Not sent'] ? `<span class="pill warn">${s['Not sent']} to send</span>` : ''}</div></button>`; }).join('')}</div>`
    : `<div class="card empty"><div class="big">No campaigns yet</div><p>Start with a ready-made one - your names, date and venue fill in automatically.</p><div class="row" style="justify-content:center">${CAMPAIGN_TEMPLATES.slice(0, 4).map((t, i) => `<button class="btn" data-act="campCreate" data-i="${i}">${esc(t[0])}</button>`).join('')}</div></div>`}`;
}
function campaignView(c) {
  const s = stats(c), f = S.ui.filters.cr_status || '';
  const list = c.recipients.filter(r => !f || r.status === f);
  const connected = S.email.method === 'connected' && typeof EMAIL_ACCT !== 'undefined' && EMAIL_ACCT.connected;
  const sample = c.recipients[0] || { name: 'Maria Santos', src: '' };
  return `<div class="page-head"><div class="grow"><button class="btn sm ghost" data-act="campBack" style="margin-bottom:8px">← All campaigns</button><h1><input class="title-input" value="${esc(c.name)}" data-chg="campField" data-field="name"></h1>
    <p>${s.total} people · ${s.Sent + s.Replied} sent · ${s.Replied} replied${s['Not sent'] ? ' · ' + s['Not sent'] + ' still to send' : ''}</p></div>
    <button class="btn danger" data-act="campDel">${ic('trash')}</button></div>
  <div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);align-items:start">
    <div class="card"><h3>The email</h3>
      <label class="field" style="margin-bottom:10px">Subject<input type="text" value="${esc(c.subject)}" data-chg="campField" data-field="subject"></label>
      <label class="field">Message<textarea data-chg="campField" data-field="body" style="min-height:240px">${esc(c.body)}</textarea><span class="hint">Personalise with {first}, {name}, {code} (RSVP code), {table}, {date}, {venue}, {link}, {couple}.</span></label>
      <details style="margin-top:12px"><summary class="small" style="cursor:pointer;font-weight:600">Preview for ${esc(sample.name)}</summary><div class="msg out" style="max-width:100%;margin-top:8px"><div class="msg-sub">${esc(fillFor(c, sample, c.subject))}</div><div class="msg-body">${esc(fillFor(c, sample, c.body)).replace(/\n/g, '<br>')}</div></div></details>
    </div>
    <div class="card"><div class="card-head"><h3>People in this campaign</h3><button class="btn sm primary" data-act="campAddPeople">${ic('plus')} Add people</button></div>
      <div class="chips" style="margin-bottom:10px"><button class="chip ${!f ? 'on' : ''}" data-act="filter" data-key="cr_status" data-val="">All<span class="n">${s.total}</span></button>${R_STATUS.filter(x => s[x]).map(x => `<button class="chip ${f === x ? 'on' : ''}" data-act="filter" data-key="cr_status" data-val="${x}">${x}<span class="n">${s[x]}</span></button>`).join('')}</div>
      <div class="row" style="margin-bottom:12px;gap:8px">
        ${s['Not sent'] ? (connected ? `<button class="btn primary" data-act="campSendAll">${ic('chat')} Send to ${s['Not sent']} people</button>` : `<button class="btn primary" data-act="emailSettings">${ic('gear')} Connect email to send</button>`) : ''}
        <button class="btn sm ghost" data-act="campCopyEmails">${ic('copy')} Copy addresses</button>
      </div>
      ${list.length ? `<div class="tbl-wrap" style="box-shadow:none;max-height:520px"><table class="tbl"><thead><tr><th>Name</th><th>Email</th><th>Status</th><th></th></tr></thead><tbody>${list.map(r => `<tr>
        <td><div style="font-weight:600">${esc(r.name)}</div><div class="tiny muted">${esc(r.from || '')}${r.sentAt ? ' · sent ' + fmtDate(r.sentAt.slice(0, 10), { month: 'short', day: 'numeric' }) : ''}</div></td>
        <td class="small">${validEmail(r.email) ? esc(r.email) : `<span style="color:var(--bad)">${esc(r.email || 'no email')}</span>`}</td>
        <td><select class="inline" data-chg="campStatus" data-id="${r.id}">${opt(R_STATUS, r.status)}</select></td>
        <td class="actions"><button class="icon-btn" data-act="campSendOne" data-id="${r.id}" title="Send / resend to this person">${ic('chat')}</button><button class="icon-btn del" data-act="campRemove" data-id="${r.id}" title="Remove from campaign">${ic('x')}</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="small muted">No one here yet. Add guests, suppliers, entourage or anyone else.</div>'}
      <div class="tiny muted" style="margin-top:10px;line-height:1.5">${connected ? 'Replies are detected automatically from your connected email.' : 'Connect your wedding email (Outreach tab → Email settings) to send this campaign and track replies automatically.'}</div>
    </div>
  </div>`;
}
function addPeopleModal() {
  const c = curCamp(); const have = new Set(c.recipients.map(r => r.key));
  const pools = [
    ['guest', 'Guests', S.guests.map(g => ({ key: 'guest:' + g.id, refId: g.id, name: g.name, email: g.email, from: [g.rsvp, g.side, g.category].filter(Boolean).join(' · '), rsvp: g.rsvp }))],
    ['supplier', 'Suppliers', S.suppliers.map(s => ({ key: 'supplier:' + s.id, refId: s.id, name: s.contactPerson || s.name, email: s.email, from: s.name + ' · ' + s.type }))],
    ['entourage', 'Entourage', S.entourage.filter(e => e.name).map(e => ({ key: 'ent:' + e.id, refId: e.id, name: e.name, email: /@/.test(e.contact || '') ? e.contact : '', from: e.role }))],
    ['contact', 'Outreach contacts', S.crm.contacts.map(x => ({ key: 'contact:' + x.id, refId: x.id, name: x.name || x.email, email: x.email, from: [x.company, x.kind].filter(Boolean).join(' · ') }))]
  ];
  const tab = S.ui.filters.cp_tab || 'guest';
  const pool = (pools.find(p => p[0] === tab) || pools[0])[2];
  const rs = S.ui.filters.cp_rsvp || '';
  const shown = pool.filter(p => !have.has(p.key) && (!rs || p.rsvp === rs));
  openModal(`<div class="modal-head"><div style="flex:1"><h2>Add people to “${esc(c.name)}”</h2><p class="small muted" style="margin:6px 0 0">Pick who should get this email. People without an email address can't be selected - add their email first.</p></div><button class="icon-btn" data-act="closeModalRender">${ic('x')}</button></div>
  <div class="modal-body"><div class="chips" style="margin-bottom:10px">${pools.map(([k, l, arr]) => `<button class="chip ${tab === k ? 'on' : ''}" data-act="campTab" data-tab="${k}">${l}<span class="n">${arr.length}</span></button>`).join('')}</div>
    ${tab === 'guest' ? `<div class="row" style="margin-bottom:10px"><select id="cpRsvp" style="width:auto"><option value="">Any RSVP status</option>${opt(RSVP, rs)}</select><span class="small muted">e.g. only “No Reply” for an RSVP reminder</span></div>` : ''}
    <div class="row" style="margin-bottom:8px"><label class="check small"><input type="checkbox" id="cpAll"> Select everyone with an email (${shown.filter(p => validEmail(p.email)).length})</label></div>
    <div style="max-height:360px;overflow:auto;border:1px solid var(--line);border-radius:8px">${shown.map(p => `<label class="list-item" style="padding:8px 12px;${validEmail(p.email) ? '' : 'opacity:.55'}"><input type="checkbox" class="cp" value="${esc(p.key)}" ${validEmail(p.email) ? '' : 'disabled'} style="width:17px;height:17px;accent-color:var(--accent)"><div class="grow"><div class="t">${esc(p.name)}</div><div class="tiny muted">${esc(p.email || 'no email')} · ${esc(p.from || '')}</div></div></label>`).join('') || '<div class="small muted" style="padding:14px">Everyone here is already in this campaign.</div>'}</div>
    <h3 style="margin:16px 0 8px">Or add someone else</h3><div class="row" style="flex-wrap:nowrap"><input type="text" id="cpName" placeholder="Name"><input type="email" id="cpEmail" placeholder="Email"><button class="btn" data-act="campAddManual">Add</button></div>
  </div><div class="modal-foot"><button class="btn" data-act="closeModalRender">Cancel</button><button class="btn primary" id="cpGo">Add selected</button></div>`, {
    wide: true, onMount: (m) => {
      const all = $('#cpAll', m); all.onchange = () => $$('.cp:not(:disabled)', m).forEach(x => { x.checked = all.checked; });
      const rsel = $('#cpRsvp', m); rsel && rsel.addEventListener('change', () => { S.ui.filters.cp_rsvp = rsel.value; addPeopleModal(); });
      $('#cpGo', m).onclick = () => {
        const keys = $$('.cp:checked', m).map(x => x.value);
        const all2 = pools.flatMap(p => p[2].map(x => ({ ...x, src: p[0] })));
        keys.forEach(k => { const p = all2.find(x => x.key === k); if (p) c.recipients.push({ id: uid('r'), key: p.key, src: p.src, refId: p.refId, name: p.name, email: String(p.email || '').trim(), from: p.from, status: 'Not sent' }); });
        save(); closeModal(); render(); toast(`Added ${keys.length} ${keys.length === 1 ? 'person' : 'people'}`);
      };
    }
  });
}
function draftUrl(to, subject, body, bcc) {
  const m = S.email.method || 'mailto', e = encodeURIComponent;
  if (m === 'gmail') return `https://mail.google.com/mail/?view=cm&fs=1&to=${e(to)}${bcc ? '&bcc=' + e(bcc) : ''}&su=${e(subject)}&body=${e(body)}`;
  if (m === 'outlook') return `https://outlook.live.com/mail/0/deeplink/compose?to=${e(to)}${bcc ? '&bcc=' + e(bcc) : ''}&subject=${e(subject)}&body=${e(body)}`;
  if (m === 'yahoo') return `https://compose.mail.yahoo.com/?to=${e(to)}${bcc ? '&bcc=' + e(bcc) : ''}&subject=${e(subject)}&body=${e(body)}`;
  return `mailto:${e(to)}?${bcc ? 'bcc=' + e(bcc) + '&' : ''}subject=${e(subject)}&body=${e(body)}`;
}
function logToCrm(r, subject, body, messageId) {
  const contact = S.crm.contacts.find(x => (x.email || '').toLowerCase() === r.email.toLowerCase());
  if (contact) S.crm.messages.push({ id: uid('m'), contactId: contact.id, dir: 'out', channel: 'email', subject, body, date: new Date().toISOString(), via: messageId ? 'wedstra' : (S.email.method || 'mailto'), messageId, threadKey: messageId });
}
async function sendOne(c, r, quiet) {
  if (!validEmail(r.email)) { if (!quiet) toast(r.name + ' has no valid email'); return false; }
  const subject = fillFor(c, r, c.subject), body = fillFor(c, r, c.body);
  if (S.email.method === 'connected' && EMAIL_ACCT.connected) {
    const res = await window.vow.emailSend({ to: r.email, subject, text: body });
    if (!res.ok) { r.status = /address|recipient|550|553/i.test(res.error) ? 'Bounced' : r.status; if (!quiet) toast(res.error, 5000); return false; }
    r.messageId = res.messageId; logToCrm(r, subject, body, res.messageId);
  } else { openExternal(draftUrl(r.email, subject, body)); logToCrm(r, subject, body); }
  r.status = 'Sent'; r.sentAt = new Date().toISOString(); save();
  return true;
}
function stepModal() {
  const c = curCamp(); const queue = c.recipients.filter(r => r.status === 'Not sent' && validEmail(r.email));
  if (!queue.length) { closeModal(); render(); return toast('Everyone has been sent this email 🎉'); }
  const r = queue[0];
  openModal(`<div class="modal-head"><div style="flex:1"><h2>Send one by one</h2><p class="small muted" style="margin:6px 0 0">${queue.length} left. Each click opens a filled-in draft for one person in ${esc(((SEND_METHODS.find(m => m[0] === (S.email.method || 'mailto')) || [, 'your mail app'])[1]).split(' (')[0])} - press Send there, then come back for the next.</p></div><button class="icon-btn" data-act="closeModalRender">${ic('x')}</button></div>
  <div class="modal-body"><div class="card" style="box-shadow:none"><div class="small muted">Next</div><h3 style="margin:2px 0">${esc(r.name)}</h3><div class="small">${esc(r.email)}</div><div class="msg out" style="max-width:100%;margin-top:10px"><div class="msg-sub">${esc(fillFor(c, r, c.subject))}</div><div class="msg-body">${esc(fillFor(c, r, c.body)).replace(/\n/g, '<br>')}</div></div></div></div>
  <div class="modal-foot"><button class="btn" data-act="campSkip" data-id="${r.id}">Skip</button><button class="btn primary" data-act="campStepGo" data-id="${r.id}">${ic('chat')} Open draft for ${esc(r.name.split(' ')[0])}</button></div>`, { wide: true });
}
Object.assign(ACTIONS, {
  campNew: () => openModal(`<div class="modal-head"><h2>New campaign</h2><button class="icon-btn" data-act="closeModal">${ic('x')}</button></div><div class="modal-body"><div class="print-pick">${CAMPAIGN_TEMPLATES.map((t, i) => `<label data-act="campCreate" data-i="${i}"><span style="font-size:20px">${['📅', '💌', '⏰', '🪑', '📋', '💛', '🤝', '✏️'][i]}</span><div><b>${esc(t[0])}</b><div class="small muted" style="margin-top:3px">${esc((t[3] || 'Start from scratch').split('\n').filter(Boolean)[1] || 'Start from scratch').slice(0, 110)}</div></div></label>`).join('')}</div></div>`, { wide: true }),
  campCreate: (el) => { const [name, , subject, body] = CAMPAIGN_TEMPLATES[+el.dataset.i]; const c = { id: uid('cp'), name: name === 'Blank campaign' ? 'New campaign' : name, subject, body, created: new Date().toISOString(), recipients: [] }; S.campaigns.unshift(c); CAMP_OPEN = c.id; save(); closeModal(); render(); setTimeout(addPeopleModal, 50); },
  campOpen: (el) => { CAMP_OPEN = el.dataset.id; render(); },
  campBack: () => { CAMP_OPEN = null; render(); },
  campDel: async () => { const c = curCamp(); if (!(await confirmBox('Delete “' + c.name + '”?', 'The campaign and its tracking are removed. Emails already sent are not affected.', 'Delete'))) return; S.campaigns = S.campaigns.filter(x => x !== c); CAMP_OPEN = null; save(); render(); },
  campAddPeople: () => addPeopleModal(),
  campTab: (el) => { S.ui.filters.cp_tab = el.dataset.tab; addPeopleModal(); },
  campAddManual: () => { const n = $('#cpName').value.trim(), e = $('#cpEmail').value.trim(); if (!validEmail(e)) return toast('Enter a valid email'); curCamp().recipients.push({ id: uid('r'), key: 'manual:' + e.toLowerCase(), src: 'manual', name: n || e, email: e, from: 'Added by hand', status: 'Not sent' }); save(); addPeopleModal(); },
  campRemove: (el) => { const c = curCamp(); c.recipients = c.recipients.filter(r => r.id !== el.dataset.id); save(); render(); },
  campSendOne: async (el) => { const c = curCamp(); const r = c.recipients.find(x => x.id === el.dataset.id); if (!(typeof EMAIL_ACCT !== 'undefined' && EMAIL_ACCT.connected)) { toast('Connect your wedding email first'); return emailSettingsModal(); } if (await sendOne(c, r)) { render(); toast('Sent to ' + r.name); } },
  campStep: () => { if (!S.email.method) { toast('First choose how you send emails'); return emailSettingsModal(); } stepModal(); },
  campStepGo: async (el) => { const c = curCamp(); await sendOne(c, c.recipients.find(x => x.id === el.dataset.id)); stepModal(); },
  campSkip: (el) => { const c = curCamp(); const r = c.recipients.find(x => x.id === el.dataset.id); c.recipients = [...c.recipients.filter(x => x !== r), r]; r.status = 'Not sent'; save(); const left = c.recipients.filter(x => x.status === 'Not sent' && validEmail(x.email)); if (left.length <= 1 && left[0] === r) { closeModal(); render(); return; } stepModal(); },
  campSendAll: async () => {
    const c = curCamp(); const q = c.recipients.filter(r => r.status === 'Not sent' && validEmail(r.email));
    if (!(await confirmBox(`Send to ${q.length} people?`, `Each person gets their own personalised email from ${esc(EMAIL_ACCT.email)}. Gmail allows about 500 emails a day.`, 'Send now', false))) return;
    let ok = 0; for (const r of q) { toast(`Sending ${ok + 1} of ${q.length}…`, 60000); if (await sendOne(c, r, true)) ok++; await new Promise(res => setTimeout(res, 1200)); }
    render(); toast(`Sent ${ok} of ${q.length} ✓`, 4000);
  },
  campBcc: async () => {
    const c = curCamp(); const q = c.recipients.filter(r => r.status === 'Not sent' && validEmail(r.email)); if (!q.length) return;
    if (!S.email.method) { toast('First choose how you send emails'); return emailSettingsModal(); }
    const generic = { name: 'friends', src: '' };
    if (!(await confirmBox('Send one group email?', `Opens one email with all ${q.length} addresses in <b>BCC</b> (they can't see each other). Personal details like {code} and {table} can't be filled in per person - use “Send one by one” for that. Everyone will be marked as sent.`, 'Open group email', false))) return;
    openExternal(draftUrl('', fillFor(c, generic, c.subject), fillFor(c, generic, c.body), q.map(r => r.email).join(',')));
    q.forEach(r => { r.status = 'Sent'; r.sentAt = new Date().toISOString(); }); save(); render();
  },
  campCopyEmails: () => { const c = curCamp(); copyText(c.recipients.filter(r => validEmail(r.email)).map(r => r.email).join(', ')); }
});
Object.assign(CHANGES, {
  campField: (el) => { curCamp()[el.dataset.field] = el.value; save(); if (el.dataset.field !== 'body' && el.dataset.field !== 'subject') return; render(); },
  campStatus: (el) => { const r = curCamp().recipients.find(x => x.id === el.dataset.id); r.status = el.value; if (el.value === 'Replied') r.repliedAt = new Date().toISOString(); save(); render(); }
});
// used by Outreach sync: when a connected inbox shows a reply in a campaign thread, mark that person Replied
function markCampaignReplies(messages) {
  let n = 0;
  messages.filter(m => m.dir === 'in').forEach(m => S.campaigns.forEach(c => c.recipients.forEach(r => { if (r.status === 'Sent' && r.messageId && (m.threadKey === r.messageId || (m.refs || []).includes(r.messageId))) { r.status = 'Replied'; r.repliedAt = m.date; n++; } })));
  return n;
}

// ---------- combined Outreach + Email campaigns ----------
function viewComms() {
  const tab = fval('commsTab', 'outreach');
  const open = curCamp();
  const unread = (typeof unreadCount === 'function') ? unreadCount() : 0;
  const due = (typeof followUpsDue === 'function') ? followUpsDue().length : 0;
  const head = `<div class="page-head"><div class="grow"><h1>Outreach & campaigns ${help('Keep every supplier conversation in one place, and send group emails like save-the-dates, reminders and thank-yous - all here.')}</h1>
    <p>Your supplier conversations and your group emails, together in one place.</p></div></div>
  <div class="chips" style="margin-bottom:16px">
    <button class="chip ${tab === 'outreach' ? 'on' : ''}" data-act="commsTab" data-v="outreach">Outreach${unread + due ? ` <span class="n">${unread + due}</span>` : ''}</button>
    <button class="chip ${tab === 'camps' ? 'on' : ''}" data-act="commsTab" data-v="camps">Email campaigns${S.campaigns.length ? ` <span class="n">${S.campaigns.length}</span>` : ''}</button>
  </div>`;
  if (tab === 'camps') return head + (open ? campaignView(open) : campaignList(true));
  return head + viewOutreach(true);
}
