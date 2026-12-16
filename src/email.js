// Wedstra email engine (main process only).
// Privacy rule: Wedstra only reads conversations that the couple STARTED with people saved in Outreach.
// It searches the Sent folder for messages the couple sent to those contacts, keeps only threads whose
// first message came from the couple, and then fetches replies inside those threads. Nothing else in
// the mailbox is downloaded.
const { ImapFlow } = require('imapflow');
const nodemailer = require('nodemailer');
const { simpleParser } = require('mailparser');

const PROVIDERS = {
  gmail: { label: 'Gmail', imap: { host: 'imap.gmail.com', port: 993, secure: true }, smtp: { host: 'smtp.gmail.com', port: 465, secure: true }, savesSent: true },
  yahoo: { label: 'Yahoo Mail', imap: { host: 'imap.mail.yahoo.com', port: 993, secure: true }, smtp: { host: 'smtp.mail.yahoo.com', port: 465, secure: true }, savesSent: false },
  icloud: { label: 'iCloud Mail', imap: { host: 'imap.mail.me.com', port: 993, secure: true }, smtp: { host: 'smtp.mail.me.com', port: 587, secure: false }, savesSent: false }
};

function settingsFor(acc) {
  if (acc.provider === 'custom') {
    return { imap: { host: acc.imapHost, port: Number(acc.imapPort) || 993, secure: Number(acc.imapPort || 993) === 993 }, smtp: { host: acc.smtpHost, port: Number(acc.smtpPort) || 465, secure: Number(acc.smtpPort || 465) === 465 }, savesSent: false };
  }
  return PROVIDERS[acc.provider] || PROVIDERS.gmail;
}
const lc = (s) => String(s || '').trim().toLowerCase();
const addrList = (env, key) => (env && env[key] || []).map(a => lc(a.address)).filter(Boolean);
const idList = (v) => String(v || '').match(/<[^>]+>/g) || [];

function imapClient(acc, password) {
  const s = settingsFor(acc);
  return new ImapFlow({ ...s.imap, auth: { user: acc.email, pass: password }, logger: process.env.WEDSTRA_IMAP_DEBUG ? undefined : false, emitLogs: false, socketTimeout: 60000 });
}

async function testAccount(acc, password) {
  const client = imapClient(acc, password);
  await client.connect();
  await client.logout();
  const s = settingsFor(acc);
  const t = nodemailer.createTransport({ ...s.smtp, auth: { user: acc.email, pass: password } });
  await t.verify();
  return true;
}

async function findBox(client, use) {
  const boxes = await client.list();
  const hit = boxes.find(b => b.specialUse === use);
  if (hit) return hit.path;
  if (use === '\\Sent') { const n = boxes.find(b => /^(sent|sent items|sent mail|\[gmail\]\/sent mail)$/i.test(b.path)); return n && n.path; }
  return null;
}

// Strip quoted history so the CRM shows only the new text of each message.
function cleanBody(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  const out = [];
  for (const line of lines) {
    if (/^On .{4,200}wrote:\s*$/.test(line) || /^-{2,}\s*Original Message/i.test(line) || /^From: .+/.test(line) && out.length > 2) break;
    if (/^>/.test(line)) continue;
    out.push(line);
  }
  return out.join('\n').trim().slice(0, 20000);
}

async function parse(msg, me) {
  let text = '', refs = [];
  try { const p = await simpleParser(msg.source); text = p.text || (p.html ? String(p.html).replace(/<[^>]+>/g, ' ') : ''); refs = [].concat(p.references || []).flatMap(r => idList(r)); } catch (e) { text = ''; }
  const env = msg.envelope || {};
  const from = addrList(env, 'from')[0] || '';
  return {
    messageId: env.messageId || '', inReplyTo: env.inReplyTo || '', subject: env.subject || '(no subject)',
    date: (env.date || msg.internalDate || new Date()).toISOString(), from, fromName: (env.from && env.from[0] && env.from[0].name) || '',
    to: addrList(env, 'to'), cc: addrList(env, 'cc'), refs: [...new Set([...refs, ...idList(env.inReplyTo)])], dir: from === me ? 'out' : 'in', body: cleanBody(text), threadId: msg.threadId || ''
  };
}

/**
 * opts: { contacts: [emails], since: ISO date, knownIds: [messageIds already in the CRM] }
 * returns { messages: [...], threads: n }
 */
async function syncAccount(acc, password, opts) {
  const me = lc(acc.email);
  const contacts = [...new Set((opts.contacts || []).map(lc).filter(e => e && e !== me))];
  if (!contacts.length) return { messages: [], threads: 0 };
  const since = opts.since ? new Date(opts.since) : new Date(Date.now() - 365 * 86400000);
  const known = new Set(opts.knownIds || []);
  const client = imapClient(acc, password);
  await client.connect();
  const out = [];
  try {
    const sentPath = await findBox(client, '\\Sent');
    const allPath = await findBox(client, '\\All'); // Gmail "All Mail"
    if (!sentPath) throw new Error('Could not find your Sent folder.');
    const isGmail = !!allPath && client.capabilities && client.capabilities.has('X-GM-EXT-1');

    // 1) messages the couple SENT to Outreach contacts
    const sent = [];
    let lock = await client.getMailboxLock(sentPath);
    try {
      for (const email of contacts) {
        const uids = await client.search({ to: email, since }, { uid: true });
        if (!uids || !uids.length) continue;
        for await (const m of client.fetch(uids.slice(-200), { envelope: true, internalDate: true, threadId: true, source: { maxLength: 400000 } }, { uid: true })) sent.push(m);
      }
    } finally { lock.release(); }
    const sentParsed = [];
    for (const m of sent) sentParsed.push(await parse(m, me));

    if (isGmail) {
      // 2a) Gmail: open each thread the couple sent in; keep it only if the FIRST message is from the couple
      const threadIds = [...new Set(sentParsed.map(m => m.threadId).filter(Boolean))];
      lock = await client.getMailboxLock(allPath);
      try {
        for (const tid of threadIds) {
          const uids = await client.search({ threadId: tid }, { uid: true });
          if (!uids || !uids.length) continue;
          const msgs = [];
          for await (const m of client.fetch(uids, { envelope: true, internalDate: true, threadId: true, source: { maxLength: 400000 } }, { uid: true })) msgs.push(m);
          msgs.sort((a, b) => new Date(a.envelope.date || a.internalDate) - new Date(b.envelope.date || b.internalDate));
          if (!msgs.length || addrList(msgs[0].envelope, 'from')[0] !== me) continue; // thread started by someone else -> skip
          const root = msgs[0].envelope.messageId;
          for (const m of msgs) {
            if (known.has(m.envelope.messageId)) continue;
            const p = await parse(m, me); p.threadKey = root; out.push(p);
          }
        }
      } finally { lock.release(); }
    } else {
      // 2b) Other providers: our threads = sent messages that are not replies to someone else's mail
      // a thread is ours when its first message (the root) is one the couple sent without replying to anyone
      const rootOf = new Map();
      sentParsed.filter(m => !m.refs.length).forEach(m => rootOf.set(m.messageId, m.messageId));
      let grew = true;
      while (grew) { grew = false; for (const m of sentParsed) { if (rootOf.has(m.messageId)) continue; const r = m.refs.find(x => rootOf.has(x)); if (r) { rootOf.set(m.messageId, rootOf.get(r)); grew = true; } } }
      const ourIds = new Set(rootOf.keys());
      sentParsed.filter(m => ourIds.has(m.messageId) && !known.has(m.messageId)).forEach(m => out.push({ ...m, threadKey: rootOf.get(m.messageId) }));
      lock = await client.getMailboxLock('INBOX');
      try {
        for (const email of contacts) {
          const uids = await client.search({ from: email, since }, { uid: true });
          if (!uids || !uids.length) continue;
          const wanted = [];
          for await (const m of client.fetch(uids.slice(-200), { envelope: true, internalDate: true, headers: ['references', 'in-reply-to'] }, { uid: true })) {
            const refs = idList(m.headers && m.headers.toString());
            const hit = refs.find(r => ourIds.has(r));
            if (hit && !known.has(m.envelope.messageId)) wanted.push({ uid: m.uid, hit: rootOf.get(hit) || hit }); // only replies inside threads the couple started
          }
          // (no other IMAP commands may run while a fetch is still streaming, so full bodies are loaded afterwards)
          for (const w of wanted) {
            const full = await client.fetchOne(w.uid, { envelope: true, internalDate: true, source: { maxLength: 400000 } }, { uid: true });
            const p = await parse(full, me); p.threadKey = w.hit; out.push(p);
          }
        }
      } finally { lock.release(); }
    }
  } finally { try { await client.logout(); } catch (e) { /* ignore */ } }
  const seen = new Set(); const uniq = out.filter(m => m.messageId && !seen.has(m.messageId) && seen.add(m.messageId));
  return { messages: uniq, threads: new Set(uniq.map(m => m.threadKey)).size };
}

/** mail: { to, cc, subject, text, inReplyTo, references, attachments: [{filename, dataUrl}] } */
async function sendMail(acc, password, mail) {
  const s = settingsFor(acc);
  const fromName = acc.name ? `"${acc.name.replace(/"/g, '')}" <${acc.email}>` : acc.email;
  const message = {
    from: fromName, to: mail.to, cc: mail.cc || undefined, subject: mail.subject, text: mail.text,
    inReplyTo: mail.inReplyTo || undefined, references: mail.references || undefined,
    attachments: (mail.attachments || []).map(a => ({ filename: a.filename, path: a.dataUrl }))
  };
  // build the raw message once so the same copy can be filed into Sent for providers that don't do it themselves
  const builder = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: 'unix' });
  const built = await builder.sendMail(message);
  const raw = built.message;
  const smtp = nodemailer.createTransport({ ...s.smtp, auth: { user: acc.email, pass: password } });
  const info = await smtp.sendMail({ envelope: built.envelope, raw });
  if (!s.savesSent) {
    try {
      const client = imapClient(acc, password); await client.connect();
      const sentPath = await findBox(client, '\\Sent'); if (sentPath) await client.append(sentPath, raw, ['\\Seen']);
      await client.logout();
    } catch (e) { /* sending worked; filing a copy is best-effort */ }
  }
  return { messageId: built.messageId || info.messageId, date: new Date().toISOString() };
}

module.exports = { PROVIDERS, testAccount, syncAccount, sendMail, cleanBody };
