// Wedstra backend client (main process). Talks to the Google Apps Script web app.
// If no backendUrl is configured, every call returns {offline:true} and the app falls back
// to the purely-local 5-day trial, so Wedstra still runs before you deploy the backend.
const https = require('https');
const http = require('http');
const { URL } = require('url');
const mod = (u) => (u.protocol === 'http:' ? http : https);

function post(url, payload, timeoutMs = 12000) {
  return new Promise((resolve) => {
    let u;
    try { u = new URL(url); } catch (e) { return resolve({ ok: false, offline: true, error: 'bad url' }); }
    const data = Buffer.from(JSON.stringify(payload));
    const req = mod(u).request({
      method: 'POST', hostname: u.hostname, path: u.pathname + u.search, port: u.port || (u.protocol === 'http:' ? 80 : 443),
      headers: { 'Content-Type': 'application/json', 'Content-Length': data.length }
    }, (res) => {
      // Apps Script answers with a 302 to script.googleusercontent.com; follow it
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(get(res.headers.location, timeoutMs));
      }
      let body = '';
      res.on('data', (c) => { body += c; });
      res.on('end', () => { try { resolve(JSON.parse(body)); } catch (e) { resolve({ ok: false, offline: true, error: 'bad response' }); } });
    });
    req.on('error', () => resolve({ ok: false, offline: true, error: 'network' }));
    req.setTimeout(timeoutMs, () => { req.destroy(); resolve({ ok: false, offline: true, error: 'timeout' }); });
    req.write(data); req.end();
  });
}
function get(url, timeoutMs = 12000) {
  return new Promise((resolve) => {
    let u;
    try { u = new URL(url); } catch (e) { return resolve({ ok: false, offline: true, error: 'bad url' }); }
    const req = mod(u).get({ hostname: u.hostname, path: u.pathname + u.search, port: u.port || (u.protocol === 'http:' ? 80 : 443) }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) { res.resume(); return resolve(get(res.headers.location, timeoutMs)); }
      let body = '';
      res.on('data', (c) => { body += c; });
      res.on('end', () => { try { resolve(JSON.parse(body)); } catch (e) { resolve({ ok: false, offline: true, error: 'bad response' }); } });
    });
    req.on('error', () => resolve({ ok: false, offline: true, error: 'network' }));
    req.setTimeout(timeoutMs, () => { req.destroy(); resolve({ ok: false, offline: true, error: 'timeout' }); });
  });
}

function make({ backendUrl, sharedSecret }) {
  const on = () => !!(backendUrl && /^https?:\/\//.test(backendUrl));
  const call = (action, extra) => on() ? post(backendUrl, Object.assign({ action, secret: sharedSecret }, extra)) : Promise.resolve({ ok: false, offline: true });
  return {
    configured: on,
    register: (p) => call('register', p),
    heartbeat: (p) => call('heartbeat', p),
    activate: (p) => call('activate', p),
    deactivate: (p) => call('deactivate', p),
    pullData: (p) => call('pullData', p),
    pushData: (p) => call('pushData', p),
    tamper: (p) => call('tamper', p),
    event: (p) => call('event', p),
    // owner-only (ownerKey never ships to couples; the owner types it in Owner Studio)
    ownerList: (ownerKey) => on() ? get(backendUrl + (backendUrl.includes('?') ? '&' : '?') + 'action=list&key=' + encodeURIComponent(ownerKey)) : Promise.resolve({ ok: false, offline: true }),
    ownerSet: (ownerKey, body) => on() ? post(backendUrl, Object.assign({ key: ownerKey }, body)) : Promise.resolve({ ok: false, offline: true })
  };
}
module.exports = { make };
