// Wedstra licensing — offline, tamper-proof activation codes.
// Codes are signed with YOUR private Ed25519 key (kept on your computer only, see scripts/keygen.js).
// The app only contains the public key, so nobody can generate valid codes without the private key.
const crypto = require('crypto');
const { PUBLIC_KEY_PEM } = require('./license-public');

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // Crockford base32 (no I, L, O, U)
const EDITIONS = { 1: 'standard', 2: 'premium', 3: 'owner' };
const EDITION_CODES = { standard: 1, premium: 2, owner: 3 };
const PREFIX = 'WS1';

function b32encode(buf) {
  let bits = 0, value = 0, out = '';
  for (const byte of buf) {
    value = (value << 8) | byte; bits += 8;
    while (bits >= 5) { out += ALPHABET[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}
function b32decode(str) {
  const clean = str.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');
  let bits = 0, value = 0; const out = [];
  for (const ch of clean) {
    const idx = ALPHABET.indexOf(ch);
    if (idx < 0) throw new Error('bad char');
    value = (value << 5) | idx; bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(out);
}
function emailHash(email) {
  return crypto.createHash('sha256').update(String(email || '').trim().toLowerCase()).digest().subarray(0, 4);
}
// payload: [version(1) edition(1) issuedDay(4) emailHash(4) licenseId(4)] = 14 bytes, + 64 byte signature
function buildPayload({ edition, email, issued = new Date(), id }) {
  const p = Buffer.alloc(14);
  p.writeUInt8(1, 0);
  p.writeUInt8(EDITION_CODES[edition] || 1, 1);
  p.writeUInt32BE(Math.floor(issued.getTime() / 86400000), 2);
  emailHash(email).copy(p, 6);
  (id || crypto.randomBytes(4)).copy(p, 10);
  return p;
}
function formatCode(buf) {
  const body = b32encode(buf);
  return PREFIX + '-' + body.match(/.{1,6}/g).join('-');
}
function signCode(privateKeyPem, opts) {
  const payload = buildPayload(opts);
  const sig = crypto.sign(null, payload, crypto.createPrivateKey(privateKeyPem));
  return formatCode(Buffer.concat([payload, sig]));
}
function verifyCode(code, email) {
  try {
    if (!PUBLIC_KEY_PEM || PUBLIC_KEY_PEM.includes('REPLACE')) return { ok: false, reason: 'This copy of Wedstra has no license key configured yet.' };
    const raw = String(code || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!raw.startsWith(PREFIX)) return { ok: false, reason: 'That doesn\'t look like a Wedstra activation code. It should start with WS1-.' };
    const buf = b32decode(raw.slice(PREFIX.length));
    if (buf.length < 78) return { ok: false, reason: 'The code looks incomplete. Please copy the whole code from your email.' };
    const payload = buf.subarray(0, 14), sig = buf.subarray(14, 78);
    const valid = crypto.verify(null, payload, crypto.createPublicKey(PUBLIC_KEY_PEM), sig);
    if (!valid) return { ok: false, reason: 'This activation code is not valid. Please check for typos.' };
    if (!emailHash(email).equals(payload.subarray(6, 10))) return { ok: false, reason: 'This code belongs to a different email address. Use the email you bought with.' };
    return {
      ok: true,
      edition: EDITIONS[payload.readUInt8(1)] || 'standard',
      issued: new Date(payload.readUInt32BE(2) * 86400000).toISOString().slice(0, 10),
      licenseId: payload.subarray(10, 14).toString('hex').toUpperCase()
    };
  } catch (e) {
    return { ok: false, reason: 'This activation code is not valid. Please check for typos.' };
  }
}

module.exports = { signCode, verifyCode, b32encode, b32decode };
