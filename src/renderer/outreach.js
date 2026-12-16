// Wedstra Outreach - a small CRM for every email, call and message with suppliers, venues, sponsors and guests
/* global S, save, esc, ic, uid, opt, $, $$, render, toast, openModal, closeModal, confirmBox, readForm, ACTIONS, CHANGES, fval, setFilter, help, IS_APP, openExternal, coupleNames, fmtDate, daysUntil, todayISO, num, money */
const CRM_KINDS = ['Supplier', 'Venue', 'Brand / Sponsor', 'Guest', 'Family', 'Other'];
const CRM_STATUS = ['To contact', 'Waiting for reply', 'Replied', 'Negotiating', 'Booked', 'Declined', 'Done'];
const STATUS_CLS = { 'To contact': '', 'Waiting for reply': 'warn', 'Replied': 'accent', 'Negotiating': 'accent', 'Booked': 'good', 'Declined': 'bad', 'Done': 'good' };
const SEND_METHODS = [['gmail', 'Gmail (opens Gmail in your browser)'], ['outlook', 'Outlook / Hotmail (opens Outlook in your browser)'], ['yahoo', 'Yahoo Mail (opens Yahoo in your browser)'], ['mailto', 'My computer\'s mail app'], ['connected', 'Send from Wedstra with my connected email (optional)']];
const DEFAULT_TEMPLATES = [
  ['Inquiry - availability & rates', 'Inquiry for our wedding on {date}', 'Hi {name},\n\nWe\'re {couple} and we\'re getting married on {date} at {venue} with around {guests} guests.\n\nAre you available on that date? Could you send us your packages, rates and what\'s included?\n\nThank you!\n{couple}'],
  ['Request a quotation', 'Quotation request - {couple} wedding, {date}', 'Hi {name},\n\nThank you for the information. Could you send us a formal quotation for {date} ({guests} guests) including inclusions, add-ons, payment schedule and terms?\n\nBest,\n{couple}'],
  ['Friendly follow-up', 'Following up - {couple} wedding, {date}', 'Hi {name},\n\nJust following up on our message about our wedding on {date}. We\'d love to hear from you when you have a moment.\n\nThank you!\n{couple}'],
  ['Booking confirmation', 'Booking confirmed - {couple}, {date}', 'Hi {name},\n\nWe\'re happy to confirm our booking with you for {date} at {venue}. Please send the contract and the details for the booking fee.\n\nWe\'re excited to work with you!\n{couple}'],
  ['Final details before the wedding', 'Final details for {date} - {couple}', 'Hi {name},\n\nOur wedding is coming up on {date} at {venue}. Here are the final details:\n\n• Arrival / call time: \n• Contact person on the day: \n• Final head count: {guests}\n\nPlease let us know if you need anything else from us.\n\nThank you!\n{couple}'],
  ['Sponsorship / brand collaboration', 'A wedding collaboration with {name}?', 'Hi {name} team,\n\nWe\'re {couple}, getting married on {date} with about {guests} guests. We love your brand and would be honored to feature it at our wedding - on our signage, socials and thank-you notes.\n\nWould you be open to a small sponsorship or product collaboration?\n\nWarmly,\n{couple}'],
  ['Thank you after the wedding', 'Thank you from {couple}!', 'Hi {name},\n\nThank you so much for being part of our wedding day. Everything was beautiful and we\'re so grateful.\n\nWe\'ll gladly leave you a review!\n{couple}']
];
let EMAIL_ACCT = { connected: false };
let CRM_SEL = null;
const contactById = (id) => S.crm.contacts.find(c => c.id === id);
const msgsFor = (cid) => S.crm.messages.filter(m => m.contactId === cid).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
const unreadCount = () => S.crm.messages.filter(m => m.unread).length;
const followUpsDue = () => S.crm.contacts.filter(c => c.followUp && daysUntil(c.followUp) <= 0 && !['Booked', 'Declined', 'Done'].includes(c.status));
function ensureTemplates() { if (!S.crm.templates.length) S.crm.templates = DEFAULT_TEMPLATES.map(([name, subject, body]) => ({ id: uid('tp'), name, subject, body })); }
function merge(text, c) {
  return String(text || '').replace(/\{name\}/g, (c && (c.name.split(' ')[0] || c.company)) || 'there').replace(/\{company\}/g, (c && c.company) || '')
    .replace(/\{date\}/g, fmtDate(S.setup.weddingDate, { month: 'long', day: 'numeric', year: 'numeric' }) || 'our wedding day').replace(/\{venue\}/g, S.setup.venue || 'our venue')
    .replace(/\{couple\}/g, coupleNames()).replace(/\{guests\}/g, S.setup.guestTarget || '');
}
async function refreshEmailStatus() { if (IS_APP && window.vow.emailStatus) EMAIL_ACCT = await window.vow.emailStatus(); }

function viewOutreach(embed) {
  ensureTemplates();
  const q = fval('c_q').toLowerCase(), kind = fval('c_kind'), st = fval('c_status');
  let list = S.crm.contacts.slice();
  if (kind) list = list.filter(c => c.kind === kind);
  if (st === '__due') list = followUpsDue(); else if (st === '__unread') list = list.filter(c => S.crm.messages.some(m => m.contactId === c.id && m.unread)); else if (st) list = list.filter(c => c.status === st);
  if (q) list = list.filter(c => [c.name, c.company, c.email, c.notes].join(' ').toLowerCase().includes(q));
  const lastAt = (c) => (msgsFor(c.id).slice(-1)[0] || {}).date || c.created || '';
  list.sort((a, b) => lastAt(b).localeCompare(lastAt(a)));
  if (!CRM_SEL || !contactById(CRM_SEL)) CRM_SEL = list[0] && list[0].id;
  const sel = contactById(CRM_SEL);
  const method = S.email.method;
  const methodLabel = method === 'connected' ? (EMAIL_ACCT.connected ? 'Connected: ' + EMAIL_ACCT.email : 'Connected email (not set up)') : method ? (SEND_METHODS.find(m => m[0] === method) || [, ''])[1].split(' (')[0] : 'Not set';
  const actions = `<button class="btn" data-act="emailSettings">${ic('gear')} Email: ${esc(methodLabel)}</button>${method === 'connected' && EMAIL_ACCT.connected ? `<button class="btn" data-act="crmSync">${ic('refresh')} Check for replies</button>` : ''}<button class="btn primary" data-act="crmAddContact">${ic('plus')} Add contact</button>`;
  return (embed ? `<div class="row" style="justify-content:flex-end;gap:6px;margin-bottom:12px;flex-wrap:wrap">${actions}</div>` : `<div class="page-head"><div class="grow"><h1>Outreach ${help('Every conversation with suppliers, venues, sponsors and guests in one place. Send emails from your preferred email and Wedstra keeps the history. With a connected email, replies come in automatically - Wedstra only reads conversations you started with people saved here.')}</h1>
    <p>Your email history with every supplier, venue and sponsor - like a mini CRM. Send from your preferred email, set follow-up reminders, and never lose a quote in your inbox again.</p></div>${actions}</div>`)
  + `${IS_APP && !EMAIL_ACCT.connected ? `<div class="notice info" style="margin-bottom:14px">${ic('info')}<div style="flex:1"><b>Connect your wedding email to send and track replies.</b> Tip: create a dedicated Gmail just for your wedding (e.g. <i>elyandjon.wedding@gmail.com</i>) so supplier emails don't get lost among personal mail.</div><button class="btn sm primary" data-act="emailSettings">Connect email</button></div>` : ''}
  <div class="chips" style="margin-bottom:10px">
    <button class="chip ${!st ? 'on' : ''}" data-act="filter" data-key="c_status" data-val="">All<span class="n">${S.crm.contacts.length}</span></button>
    <button class="chip ${st === '__unread' ? 'on' : ''}" data-act="filter" data-key="c_status" data-val="__unread">New replies<span class="n">${unreadCount()}</span></button>
    <button class="chip ${st === '__due' ? 'on' : ''}" data-act="filter" data-key="c_status" data-val="__due">Follow-up due<span class="n">${followUpsDue().length}</span></button>
    ${CRM_STATUS.map(x => `<button class="chip ${st === x ? 'on' : ''}" data-act="filter" data-key="c_status" data-val="${x}">${x}<span class="n">${S.crm.contacts.filter(c => c.status === x).length}</span></button>`).join('')}
  </div>
  <div class="crm">
    <div class="crm-list">
      <div style="padding:10px;border-bottom:1px solid var(--line);display:grid;gap:8px"><input type="search" placeholder="Search contacts…" value="${esc(fval('c_q'))}" data-chg="filterText" data-key="c_q"><div class="row" style="gap:6px;flex-wrap:nowrap"><select data-chg="filterSel" data-key="c_kind" style="flex:1"><option value="">All types</option>${opt(CRM_KINDS, kind)}</select><button class="btn sm" data-act="crmFromSuppliers" title="Add suppliers that have an email">${ic('store')} From suppliers</button></div></div>
      <div class="crm-items">${list.map(c => { const last = msgsFor(c.id).slice(-1)[0]; const un = S.crm.messages.some(m => m.contactId === c.id && m.unread); const due = c.followUp && daysUntil(c.followUp) <= 0 && !['Booked', 'Declined', 'Done'].includes(c.status); return `<button class="crm-item ${c.id === CRM_SEL ? 'on' : ''}" data-act="crmSelect" data-id="${c.id}">
        <div class="row" style="flex-wrap:nowrap;gap:8px"><b class="crm-name">${esc(c.name || c.email || '(no name)')}</b>${un ? '<span class="dot"></span>' : ''}<span class="tiny muted" style="margin-left:auto;white-space:nowrap">${last ? fmtDate(last.date.slice(0, 10), { month: 'short', day: 'numeric' }) : ''}</span></div>
        <div class="tiny muted crm-sub">${esc(c.company || c.kind)}${last ? ' · ' + esc((last.dir === 'out' ? 'You: ' : '') + (last.subject || last.body || '').slice(0, 60)) : ''}</div>
        <div class="row" style="gap:5px;margin-top:5px"><span class="pill ${STATUS_CLS[c.status] || ''}" style="font-size:10.5px;padding:2px 8px">${esc(c.status)}</span>${due ? '<span class="pill bad" style="font-size:10.5px;padding:2px 8px">Follow up</span>' : ''}</div></button>`; }).join('') || `<div class="empty" style="padding:30px 14px"><div class="big" style="font-size:16px">${S.crm.contacts.length ? 'No match' : 'No contacts yet'}</div><p class="small">Add a supplier, venue or sponsor you want to email.</p></div>`}</div>
    </div>
    <div class="crm-detail">${sel ? contactDetail(sel) : '<div class="empty"><div class="big">Pick a contact</div><p>Or add your first one - e.g. the venue you want to inquire with.</p></div>'}</div>
  </div>`;
}
function contactDetail(c) {
  const msgs = msgsFor(c.id);
  return `<div class="crm-head">
      <div style="flex:1;min-width:0"><h2 style="margin-bottom:4px">${esc(c.name || c.email)}</h2><div class="small muted">${esc(c.company || '')}${c.company ? ' · ' : ''}${esc(c.kind)}${c.email ? ' · ' + esc(c.email) : ''}${c.phone ? ' · ' + esc(c.phone) : ''}</div></div>
      <button class="icon-btn" data-act="crmEditContact" data-id="${c.id}" title="Edit">${ic('edit')}</button><button class="icon-btn del" data-act="crmDelContact" data-id="${c.id}" title="Delete">${ic('trash')}</button>
    </div>
    <div class="row" style="padding:0 18px 12px;gap:8px">
      <label class="field" style="width:170px">Status<select data-chg="crmField" data-field="status" data-id="${c.id}">${opt(CRM_STATUS, c.status)}</select></label>
      <label class="field" style="width:160px">Follow up on<input type="date" value="${esc(c.followUp || '')}" data-chg="crmField" data-field="followUp" data-id="${c.id}"></label>
      <div style="flex:1"></div>
      <button class="btn primary" data-act="crmCompose" data-id="${c.id}">${ic('chat')} Write email</button>
      <button class="btn" data-act="crmLog" data-id="${c.id}">${ic('plus')} Log reply / call / note</button>
    </div>
    ${c.notes ? `<div class="notice info" style="margin:0 18px 12px">${ic('info')}<div>${esc(c.notes)}</div></div>` : ''}
    <div class="crm-thread">${msgs.map(m => `<div class="msg ${m.dir}">
      <div class="msg-meta">${m.dir === 'out' ? 'You' : m.dir === 'in' ? esc(c.name || c.email) : 'Note'} · ${esc(m.channel === 'email' ? 'Email' : m.channel || 'Note')}${m.via && m.via !== 'manual' ? ' · ' + esc({ wedstra: 'sent from Wedstra', sync: 'synced from your inbox', gmail: 'opened in Gmail', outlook: 'opened in Outlook', yahoo: 'opened in Yahoo', mailto: 'opened in mail app' }[m.via] || m.via) : ''} · ${new Date(m.date).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}${m.unread ? ' <span class="pill accent" style="font-size:10px;padding:1px 6px">New</span>' : ''}</div>
      ${m.subject ? `<div class="msg-sub">${esc(m.subject)}</div>` : ''}<div class="msg-body">${esc(m.body || '').replace(/\n/g, '<br>')}</div>
      <div class="msg-act">${m.dir === 'in' && m.channel === 'email' ? `<button class="btn sm ghost" data-act="crmReply" data-id="${m.id}">Reply</button>` : ''}<button class="btn sm ghost" data-act="crmDelMsg" data-id="${m.id}">Delete</button></div></div>`).join('') || '<div class="empty" style="padding:30px"><div class="big" style="font-size:16px">No messages yet</div><p class="small">Write your first email - pick a ready-made template like “Inquiry - availability & rates”.</p></div>'}</div>`;
}
function contactForm(c = {}) {
  return `<div class="modal-head"><h2>${c.id ? 'Edit contact' : 'New contact'}</h2><button class="icon-btn" data-act="closeModal">${ic('x')}</button></div>
  <div class="modal-body grid g2">
    <label class="field">Name<input type="text" name="name" value="${esc(c.name)}" placeholder="e.g., Reymon Quillao"></label>
    <label class="field">Business / company<input type="text" name="company" value="${esc(c.company)}" placeholder="e.g., The Events Experts"></label>
    <label class="field">Email<input type="email" name="email" value="${esc(c.email)}"></label>
    <label class="field">Phone / Viber<input type="tel" name="phone" value="${esc(c.phone)}"></label>
    <label class="field">Type<select name="kind">${opt(CRM_KINDS, c.kind || 'Supplier')}</select></label>
    <label class="field">Status<select name="status">${opt(CRM_STATUS, c.status || 'To contact')}</select></label>
    <label class="field">Follow up on<input type="date" name="followUp" value="${esc(c.followUp)}"></label>
    <label class="field">Linked supplier<select name="supplierId"><option value=""> - </option>${S.suppliers.map(s => `<option value="${s.id}" ${s.id === c.supplierId ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
    <label class="field spanall">Notes<textarea name="notes">${esc(c.notes)}</textarea></label>
  </div><div class="modal-foot"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="crmSaveContact" data-id="${c.id || ''}">Save</button></div>`;
}
function composeModal(c, replyTo) {
  ensureTemplates();
  if (!(IS_APP && EMAIL_ACCT.connected)) { toast('Connect your wedding email first'); return emailSettingsModal(); }
  const subj = replyTo ? (/^re:/i.test(replyTo.subject) ? replyTo.subject : 'Re: ' + replyTo.subject) : '';
  const canAttach = true;
  const boards = (S.boards || []).filter(b => b.items.some(i => i.type === 'image'));
  openModal(`<div class="modal-head"><div style="flex:1"><h2>${replyTo ? 'Reply' : 'Write email'} to ${esc(c.name || c.email)}</h2><p class="small muted" style="margin:6px 0 0">Sends from ${esc(EMAIL_ACCT.email)} and saves it here.</p></div><button class="icon-btn" data-act="closeModal">${ic('x')}</button></div>
  <div class="modal-body grid">
    ${replyTo ? '' : `<label class="field">Start from a template<select id="cmpTpl"><option value=""> - blank email - </option>${S.crm.templates.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select><span class="hint"><a href="#" data-act="crmTemplates">Edit templates</a></span></label>`}
    <div class="grid g2"><label class="field">To<input type="email" id="cmpTo" value="${esc(c.email)}"></label><label class="field">Cc<input type="text" id="cmpCc" placeholder="Optional - e.g. your partner"></label></div>
    <label class="field">Subject<input type="text" id="cmpSub" value="${esc(subj)}"></label>
    <label class="field">Message<textarea id="cmpBody" style="min-height:220px">${replyTo ? '\n\n' + (S.email.signature || coupleNames()) : ''}</textarea></label>
    ${canAttach && boards.length ? `<label class="field">Attach a moodboard (optional)<select id="cmpBoard"><option value=""> - none - </option>${boards.map(b => `<option value="${b.id}">${esc(b.name)} (${b.items.filter(i => i.type === 'image').length} images)</option>`).join('')}</select></label>` : ''}
    <label class="check small"><input type="checkbox" id="cmpFollow" checked> Remind me to follow up in 3 days if they don't reply</label>
  </div>
  <div class="modal-foot"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" id="cmpSend">${ic('chat')} ${canAttach ? 'Send' : 'Open & save'}</button></div>`, {
    wide: true, onMount: (m) => {
      const tpl = $('#cmpTpl', m);
      tpl && tpl.addEventListener('change', () => { const t = S.crm.templates.find(x => x.id === tpl.value); if (!t) return; $('#cmpSub', m).value = merge(t.subject, c); $('#cmpBody', m).value = merge(t.body, c); });
      $('#cmpSend', m).onclick = () => sendFromCompose(c, replyTo, m);
    }
  });
}
async function sendFromCompose(c, replyTo, m) {
  const to = $('#cmpTo', m).value.trim(), cc = $('#cmpCc', m).value.trim(), subject = $('#cmpSub', m).value.trim(), body = $('#cmpBody', m).value;
  if (!to || !/@/.test(to)) return toast('Please enter an email address');
  if (!subject) return toast('Please add a subject');
  if (!(IS_APP && EMAIL_ACCT.connected)) { toast('Connect your wedding email first'); return emailSettingsModal(); }
  const follow = $('#cmpFollow', m).checked;
  let entry = { id: uid('m'), contactId: c.id, dir: 'out', channel: 'email', subject, body, date: new Date().toISOString(), via: 'wedstra', to, cc };
  const btn = $('#cmpSend', m); btn.disabled = true; btn.textContent = 'Sending…';
  const boardSel = $('#cmpBoard', m); const board = boardSel && S.boards.find(b => b.id === boardSel.value);
  const attachments = board ? board.items.filter(i => i.type === 'image').slice(0, 15).map((i, n) => ({ filename: `${board.name.replace(/[^\w -]/g, '')} ${n + 1}.jpg`, dataUrl: i.src })) : [];
  const thread = replyTo ? S.crm.messages.filter(x => x.threadKey && x.threadKey === replyTo.threadKey) : [];
  const r = await window.vow.emailSend({ to, cc, subject, text: body, inReplyTo: replyTo ? replyTo.messageId : undefined, references: replyTo ? [...new Set([replyTo.threadKey, ...thread.map(x => x.messageId)].filter(Boolean))].join(' ') : undefined, attachments });
  if (!r.ok) { btn.disabled = false; btn.textContent = 'Send'; return toast(r.error, 5000); }
  entry = { ...entry, messageId: r.messageId, threadKey: replyTo ? (replyTo.threadKey || replyTo.messageId) : r.messageId, attachments: attachments.length };
  toast('Sent ✓');
  S.crm.messages.push(entry);
  if (replyTo) S.crm.messages.forEach(x => { if (x.contactId === c.id) x.unread = false; });
  if (!c.email) c.email = to;
  if (['To contact', 'Replied'].includes(c.status) || !c.status) c.status = 'Waiting for reply';
  if (follow) { const d = new Date(); d.setDate(d.getDate() + 3); c.followUp = d.toISOString().slice(0, 10); }
  save(); closeModal(); render();
}
async function syncReplies(silent) {
  if (!(IS_APP && S.email.method === 'connected' && EMAIL_ACCT.connected)) return;
  const emails = [...new Set([...S.crm.contacts.map(c => (c.email || '').toLowerCase()), ...(S.campaigns || []).flatMap(c => c.recipients.filter(r => r.messageId).map(r => (r.email || '').toLowerCase()))].filter(Boolean))];
  if (!emails.length) { if (!silent) toast('Add contacts with an email first'); return; }
  if (!silent) toast('Checking for replies…', 8000);
  const since = new Date(Date.now() - 400 * 86400000).toISOString();
  const r = await window.vow.emailSync({ contacts: emails, since, knownIds: S.crm.messages.map(m => m.messageId).filter(Boolean) });
  if (!r.ok) { if (!silent) toast(r.error, 6000); return; }
  let added = 0;
  r.messages.forEach(m => {
    if (S.crm.messages.some(x => x.messageId === m.messageId)) return;
    const other = m.dir === 'out' ? [...m.to, ...m.cc] : [m.from];
    const c = S.crm.contacts.find(x => x.email && other.includes(x.email.toLowerCase()));
    if (!c) return;
    S.crm.messages.push({ id: uid('m'), contactId: c.id, dir: m.dir, channel: 'email', subject: m.subject, body: m.body, date: m.date, via: 'sync', messageId: m.messageId, threadKey: m.threadKey, unread: m.dir === 'in' });
    if (m.dir === 'in') { if (['Waiting for reply', 'To contact'].includes(c.status)) c.status = 'Replied'; c.followUp = ''; }
    added++;
  });
  if (typeof markCampaignReplies === 'function') added += markCampaignReplies(r.messages);
  S.crm.lastSync = new Date().toISOString(); save(); render();
  if (!silent || added) toast(added ? `${added} new message${added > 1 ? 's' : ''} synced 📬` : 'No new replies yet');
}
function emailSettingsModal() {
  const m = S.email.method;
  openModal(`<div class="modal-head"><div style="flex:1"><h2>Your wedding email</h2><p class="small muted" style="margin:6px 0 0">Connect a free email so Wedstra can send messages for you and spot replies automatically. Every email is also saved here in Outreach.</p></div><button class="icon-btn" data-act="closeModalRender">${ic('x')}</button></div>
  <div class="modal-body grid">
    ${connectedBox()}
    <label class="field">Email signature<textarea id="sigTxt" style="min-height:60px" placeholder="${esc(coupleNames())}">${esc(S.email.signature || '')}</textarea></label>
  </div>
  <div class="modal-foot"><button class="btn primary" id="emSave">Save</button></div>`, {
    wide: true, onMount: (md) => {
      md.addEventListener('change', (e) => { if (e.target.id === 'acProv') { const v = e.target.value; const cs = $('#customHosts', md); if (cs) cs.classList.toggle('hidden', v !== 'custom'); const g = $('#gmailSteps', md); if (g) g.classList.toggle('hidden', v !== 'gmail'); const o = $('#otherSteps', md); if (o) o.classList.toggle('hidden', v === 'gmail'); } });
      $('#emSave', md).onclick = () => { S.email.method = 'connected'; S.email.signature = $('#sigTxt', md).value; save(); closeModal(); render(); toast('Saved'); };
    }
  });
}
function connectedBox() {
  if (!IS_APP) return `<div class="notice warn">${ic('info')}<div><b>This works in the installed Wedstra app.</b> Open Wedstra on your computer to connect your email. Everything else works here in the preview.</div></div>`;
  if (EMAIL_ACCT.connected) return `<div class="notice good">${ic('check')}<div style="flex:1"><b>Connected: ${esc(EMAIL_ACCT.email)}</b><br>You're all set. Wedstra only reads conversations you started with your Outreach contacts - never the rest of your inbox.</div><button class="btn sm" data-act="emailDisconnect">Disconnect</button></div>`;
  return `<div class="card" style="box-shadow:none;background:var(--surface-2)">
    <div class="notice info" style="margin-bottom:12px">${ic('heart')}<div><b>Tip: make one Gmail just for the wedding</b> (e.g. <i>elyandjon.wedding@gmail.com</i>). Suppliers email there, your personal inbox stays private, and your partner can sign in too.</div></div>
    <b style="font-size:14px">Follow these steps - about 3 minutes</b>
    <div id="gmailSteps" class="steps-box">
      <ol class="step-list">
        <li>Open your Google security page: <a href="#" data-act="openLink" data-url="https://myaccount.google.com/security">myaccount.google.com/security</a></li>
        <li>Turn on <b>2-Step Verification</b>. (You need this first. If it's already on, skip to the next step.)</li>
        <li>Open the app-passwords page: <a href="#" data-act="openLink" data-url="https://myaccount.google.com/apppasswords">myaccount.google.com/apppasswords</a></li>
        <li>Type a name like <b>Wedstra</b>, then click <b>Create</b>.</li>
        <li>Google shows a <b>16-letter password</b> (4 blocks of 4 letters). Copy it - spaces don't matter.</li>
        <li>Below, type your Gmail address and paste that 16-letter password, then click <b>Connect &amp; test</b>.</li>
      </ol>
      <div class="tiny muted">This 16-letter password is <b>not</b> your normal Gmail password. You can delete it anytime on that same page to cut Wedstra off.</div>
    </div>
    <div id="otherSteps" class="steps-box hidden">
      <ol class="step-list">
        <li>Open your email account's <b>security settings</b> and turn on 2-step verification.</li>
        <li>Find <b>App password</b> (Yahoo and iCloud both have this) and create one named <b>Wedstra</b>.</li>
        <li>Copy the password it gives you.</li>
        <li>Below, type your email address and paste that password, then click <b>Connect &amp; test</b>.</li>
      </ol>
      <div class="tiny muted">Picked "Other (IMAP/SMTP)"? Ask your email provider for their IMAP and SMTP server names and ports, and fill them in below.</div>
    </div>
    <div class="grid g2" style="margin-top:12px">
      <label class="field">Email provider<select id="acProv">${opt([['gmail', 'Gmail'], ['yahoo', 'Yahoo Mail'], ['icloud', 'iCloud Mail'], ['custom', 'Other (IMAP/SMTP)']], 'gmail')}</select></label>
      <label class="field">Your name (shown to suppliers)<input type="text" id="acName" value="${esc(coupleNames())}"></label>
      <label class="field">Email address<input type="email" id="acEmail" placeholder="elyandjon.wedding@gmail.com"></label>
      <label class="field">App password<input type="password" id="acPass" placeholder="16-letter app password"><span class="hint">The one from the steps above - not your normal password.</span></label>
      <div id="customHosts" class="hidden spanall grid g2"><label class="field">IMAP server<input type="text" id="acImap" placeholder="imap.example.com"></label><label class="field">IMAP port<input type="number" id="acImapPort" value="993"></label><label class="field">SMTP server<input type="text" id="acSmtp" placeholder="smtp.example.com"></label><label class="field">SMTP port<input type="number" id="acSmtpPort" value="465"></label></div>
    </div>
    <div class="small muted" style="margin:10px 0;line-height:1.5">🔒 Your app password is encrypted by your computer and stays on this computer. Wedstra only looks at emails <b>you sent</b> to your Outreach contacts and their replies - never anything else in your mailbox.</div>
    <div class="row"><button class="btn primary" data-act="emailConnect">Connect &amp; test</button><span id="acMsg" class="small"></span></div></div>`;
}
Object.assign(ACTIONS, {
  crmSelect: (el) => { CRM_SEL = el.dataset.id; S.crm.messages.forEach(m => { if (m.contactId === CRM_SEL && m.unread) m.unread = false; }); save(); render(); },
  crmAddContact: () => openModal(contactForm()),
  crmEditContact: (el) => openModal(contactForm(contactById(el.dataset.id))),
  crmSaveContact: (el) => {
    const f = readForm($('#overlay .modal-body'));
    if (!f.name && !f.email) return toast('Add a name or email');
    let c = el.dataset.id ? contactById(el.dataset.id) : null;
    if (c) Object.assign(c, f); else { c = { id: uid('ct'), created: new Date().toISOString(), ...f }; S.crm.contacts.push(c); }
    CRM_SEL = c.id; save(); closeModal(); render();
  },
  crmDelContact: async (el) => { const c = contactById(el.dataset.id); if (!(await confirmBox('Delete ' + (c.name || c.email) + '?', 'Their saved message history in Wedstra is deleted too. Nothing is deleted from your email account.', 'Delete'))) return; S.crm.contacts = S.crm.contacts.filter(x => x !== c); S.crm.messages = S.crm.messages.filter(m => m.contactId !== c.id); CRM_SEL = null; save(); render(); },
  crmCompose: (el) => composeModal(contactById(el.dataset.id)),
  crmReply: (el) => { const m = S.crm.messages.find(x => x.id === el.dataset.id); composeModal(contactById(m.contactId), m); },
  crmDelMsg: async (el) => { if (!(await confirmBox('Delete this entry?', 'It is removed from Wedstra only - not from your email account.', 'Delete'))) return; S.crm.messages = S.crm.messages.filter(x => x.id !== el.dataset.id); save(); render(); },
  crmLog: (el) => { const c = contactById(el.dataset.id); openModal(`<div class="modal-head"><h2>Log a reply, call or note</h2><button class="icon-btn" data-act="closeModal">${ic('x')}</button></div><div class="modal-body grid g2"><label class="field">What is it?<select name="kind">${opt([['in-email', 'Their email reply (paste it)'], ['in-call', 'A call or chat with them'], ['out-call', 'I called / messaged them'], ['note', 'Private note']], 'in-email')}</select></label><label class="field">Date<input type="date" name="date" value="${todayISO()}"></label><label class="field spanall">Subject (optional)<input type="text" name="subject"></label><label class="field spanall">What did they say?<textarea name="body" style="min-height:140px" placeholder="Paste their reply or write a summary, e.g. 'Available on our date, ₱45k for 6 hours'"></textarea></label><label class="field">Change status to<select name="status">${opt(CRM_STATUS, c.status === 'Waiting for reply' ? 'Replied' : c.status)}</select></label></div><div class="modal-foot"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="crmSaveLog" data-id="${c.id}">Save</button></div>`); },
  crmSaveLog: (el) => {
    const c = contactById(el.dataset.id), f = readForm($('#overlay .modal-body'));
    if (!f.body) return toast('Write what happened');
    const [dir, ch] = f.kind === 'note' ? ['note', 'note'] : f.kind.split('-');
    const now = new Date(); const d = new Date(f.date + 'T' + now.toTimeString().slice(0, 8));
    S.crm.messages.push({ id: uid('m'), contactId: c.id, dir, channel: ch === 'email' ? 'email' : ch === 'call' ? 'call' : 'note', subject: f.subject, body: f.body, date: d.toISOString(), via: 'manual' });
    c.status = f.status; if (dir === 'in') c.followUp = '';
    save(); closeModal(); render();
  },
  crmFromSuppliers: () => {
    let n = 0;
    S.suppliers.filter(s => s.email && /@/.test(s.email)).forEach(s => { if (S.crm.contacts.some(c => c.supplierId === s.id || (c.email || '').toLowerCase() === s.email.toLowerCase())) return; S.crm.contacts.push({ id: uid('ct'), created: new Date().toISOString(), name: s.contactPerson || s.name, company: s.name, email: s.email.trim(), phone: s.phone || '', kind: s.type === 'Venue' ? 'Venue' : 'Supplier', status: s.status === 'Booked' ? 'Booked' : 'To contact', supplierId: s.id, notes: '' }); n++; });
    save(); render(); toast(n ? `Added ${n} supplier${n > 1 ? 's' : ''}` : 'No new suppliers with an email address');
  },
  crmTemplates: () => {
    ensureTemplates();
    openModal(`<div class="modal-head"><div style="flex:1"><h2>Email templates</h2><p class="small muted" style="margin:6px 0 0">Use {name}, {company}, {date}, {venue}, {guests}, {couple} - they fill in automatically.</p></div><button class="icon-btn" data-act="closeModalRender">${ic('x')}</button></div>
    <div class="modal-body">${S.crm.templates.map(t => `<div class="card" style="box-shadow:none;margin-bottom:10px;padding:12px"><div class="row" style="flex-wrap:nowrap;margin-bottom:6px"><input type="text" value="${esc(t.name)}" data-chg="tplField" data-field="name" data-id="${t.id}" style="font-weight:600"><button class="icon-btn del" data-act="tplDel" data-id="${t.id}">${ic('trash')}</button></div><input type="text" value="${esc(t.subject)}" data-chg="tplField" data-field="subject" data-id="${t.id}" placeholder="Subject" style="margin-bottom:6px"><textarea data-chg="tplField" data-field="body" data-id="${t.id}" style="min-height:110px">${esc(t.body)}</textarea></div>`).join('')}
    <button class="btn" data-act="tplAdd">${ic('plus')} New template</button></div><div class="modal-foot"><button class="btn primary" data-act="closeModalRender">Done</button></div>`, { wide: true });
  },
  tplAdd: () => { S.crm.templates.push({ id: uid('tp'), name: 'New template', subject: '', body: '' }); save(); ACTIONS.crmTemplates(); },
  tplDel: (el) => { S.crm.templates = S.crm.templates.filter(t => t.id !== el.dataset.id); save(); ACTIONS.crmTemplates(); },
  emailSettings: () => emailSettingsModal(),
  emailConnect: async () => {
    const msg = $('#acMsg');
    const acc = { provider: $('#acProv').value, name: $('#acName').value.trim(), email: $('#acEmail').value.trim(), password: $('#acPass').value, imapHost: ($('#acImap') || {}).value, imapPort: ($('#acImapPort') || {}).value, smtpHost: ($('#acSmtp') || {}).value, smtpPort: ($('#acSmtpPort') || {}).value };
    if (!acc.email || !acc.password) { msg.innerHTML = '<span style="color:var(--bad)">Enter your email and app password.</span>'; return; }
    msg.textContent = 'Connecting… this can take a few seconds.';
    const r = await window.vow.emailConnect(acc);
    if (!r.ok) { msg.innerHTML = `<span style="color:var(--bad)">${esc(r.error)}</span>`; return; }
    EMAIL_ACCT = r.account; S.email.method = 'connected'; save();
    $('#connBox').innerHTML = connectedBox(); $$('[name=sendm]').forEach(x => { x.checked = x.value === 'connected'; });
    toast('Email connected ✓');
  },
  emailDisconnect: async () => { if (!(await confirmBox('Disconnect your email?', 'Wedstra forgets the app password. Your saved history in Outreach stays.', 'Disconnect'))) return; EMAIL_ACCT = await window.vow.emailDisconnect(); if (S.email.method === 'connected') S.email.method = ''; save(); render(); },
  crmSync: () => syncReplies(false)
});
Object.assign(CHANGES, {
  crmField: (el) => { contactById(el.dataset.id)[el.dataset.field] = el.value; save(); render(); },
  tplField: (el) => { S.crm.templates.find(t => t.id === el.dataset.id)[el.dataset.field] = el.value; save(); }
});

ACTIONS.emailSupplier = (el) => {
  const sup = S.suppliers.find(x => x.id === el.dataset.id);
  let c = S.crm.contacts.find(x => x.supplierId === sup.id || (sup.email && (x.email || '').toLowerCase() === sup.email.toLowerCase()));
  if (!c) { c = { id: uid('ct'), created: new Date().toISOString(), name: sup.contactPerson || sup.name, company: sup.name, email: (sup.email || '').trim(), phone: sup.phone || '', kind: sup.type === 'Venue' ? 'Venue' : 'Supplier', status: sup.status === 'Booked' ? 'Booked' : 'To contact', supplierId: sup.id, notes: '' }; S.crm.contacts.push(c); save(); }
  CRM_SEL = c.id; S.ui.filters.commsTab = 'outreach'; go('outreach');
  if (!S.email.method) { emailSettingsModal(); return; }
  composeModal(c);
};
