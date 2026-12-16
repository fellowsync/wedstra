// Wedstra live sync - two devices on one activation code share one wedding file
// (stored in the owner's Google Drive via the Apps Script backend). Near-live:
// each device pulls every few seconds and pushes its own changes. Merge is
// per-section: two people editing different sections both keep their work; the
// same section edited at once resolves by newest.
/* global S, SYNC_KEYS, hashStr, _lastColHash, IS_APP, render */

let SYNC_ON = false, SYNC_ROOM = '', SYNC_BUSY = false, SYNC_TIMER = null;

function pickSync() { const o = {}; for (const k of SYNC_KEYS) o[k] = S[k]; return o; }
function remoteHasNewer(cols) { cols = cols || {}; return SYNC_KEYS.some(k => (cols[k] || 0) > ((S.sync.cols[k]) || 0)); }
function localDirty() { return SYNC_KEYS.some(k => ((S.sync.cols[k]) || 0) > ((S.sync.pushedCols[k]) || 0)); }
function mergeRemote(data, cols) {
  data = data || {}; cols = cols || {}; let changed = false;
  for (const k of SYNC_KEYS) {
    if ((cols[k] || 0) > ((S.sync.cols[k]) || 0) && data[k] !== undefined) {
      S[k] = data[k];
      S.sync.cols[k] = cols[k];
      _lastColHash[k] = hashStr(JSON.stringify(S[k] === undefined ? null : S[k]));
      changed = true;
    }
  }
  return changed;
}
function persistSync() {
  // save to disk without the debounce getting in the way of the next tick
  try { if (IS_APP) window.vow.saveData(S); else localStorage.setItem('wedstra-data', JSON.stringify(S)); } catch (e) { /* ignore */ }
}
function setSyncStatus(st) {
  if (!SYNC_ON) return;
  let el = document.getElementById('syncDot');
  if (!el) { el = document.createElement('div'); el.id = 'syncDot'; el.className = 'sync-dot'; document.body.appendChild(el); }
  const map = { ok: ['✓ Synced', 'ok'], syncing: ['Syncing…', 'syncing'], off: ['Offline - changes saved here', 'off'] };
  const m = map[st] || map.ok; el.textContent = m[0]; el.dataset.s = m[1];
}

async function syncTick() {
  if (!SYNC_ON || SYNC_BUSY) return;
  SYNC_BUSY = true;
  try {
    const pull = await window.vow.syncPull(SYNC_ROOM);
    if (pull && pull.ok && !pull.empty) {
      if (remoteHasNewer(pull.cols)) {
        const changed = mergeRemote(pull.data, pull.cols);
        S.sync.rev = pull.rev || S.sync.rev;
        if (changed) { persistSync(); render(); }
      } else {
        S.sync.rev = pull.rev || S.sync.rev; // we're current or ahead
      }
    }
    if (localDirty()) {
      setSyncStatus('syncing');
      const res = await window.vow.syncPush(SYNC_ROOM, S.sync.rev, { data: pickSync(), cols: S.sync.cols });
      if (res && res.ok) {
        S.sync.rev = res.rev; S.sync.pushedCols = Object.assign({}, S.sync.cols); persistSync(); setSyncStatus('ok');
      } else if (res && res.conflict) {
        // someone pushed first - take their newer sections, then we'll push ours next tick
        mergeRemote(res.data, res.cols); S.sync.rev = res.rev || S.sync.rev; persistSync(); render();
      } else { setSyncStatus('off'); }
    } else { setSyncStatus('ok'); }
  } catch (e) { setSyncStatus('off'); }
  finally { SYNC_BUSY = false; }
}

function adoptRemote(data, cols, rev) {
  data = data || {}; cols = cols || {};
  for (const k of SYNC_KEYS) { if (data[k] !== undefined) { S[k] = data[k]; _lastColHash[k] = hashStr(JSON.stringify(S[k] === undefined ? null : S[k])); } }
  S.sync.cols = Object.assign({}, cols);
  S.sync.pushedCols = Object.assign({}, cols);
  S.sync.rev = rev || 0;
}
function seedAll() {
  const now = Date.now();
  for (const k of SYNC_KEYS) { S.sync.cols[k] = now; _lastColHash[k] = hashStr(JSON.stringify(S[k] === undefined ? null : S[k])); }
}
// First time this device connects to a room: either take the shared plan (adopt)
// or, if the room is empty, become the one that seeds it. Prevents an empty new
// device from wiping the other's data.
async function bootstrapRoom() {
  const pull = await window.vow.syncPull(SYNC_ROOM);
  if (pull && pull.ok && !pull.empty && pull.data) {
    adoptRemote(pull.data, pull.cols, pull.rev);     // join the existing shared plan
  } else {
    seedAll();                                        // room is empty - publish ours as the shared plan
    const res = await window.vow.syncPush(SYNC_ROOM, 0, { data: pickSync(), cols: S.sync.cols });
    if (res && res.ok) { S.sync.rev = res.rev; S.sync.pushedCols = Object.assign({}, S.sync.cols); }
    else if (res && res.conflict) { adoptRemote(res.data, res.cols, res.rev); } // someone seeded a split-second earlier
  }
  S.sync.joinedRoom = SYNC_ROOM;
  persistSync();
}

async function startSync() {
  if (!IS_APP || !window.vow.syncInfo) return;
  let info; try { info = await window.vow.syncInfo(); } catch (e) { return; }
  if (!info || !info.enabled || !info.room) return;
  SYNC_ON = true; SYNC_ROOM = info.room; S.sync.room = info.room;
  setSyncStatus('syncing');
  try {
    if (S.sync.joinedRoom !== SYNC_ROOM) { await bootstrapRoom(); render(); }
    await syncTick();
  } catch (e) { setSyncStatus('off'); }
  if (SYNC_TIMER) clearInterval(SYNC_TIMER);
  SYNC_TIMER = setInterval(syncTick, 9000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncTick(); });
}
