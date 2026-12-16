const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('vow', {
  loadData: () => ipcRenderer.invoke('data:load'),
  saveData: (d) => ipcRenderer.invoke('data:save', d),
  appInfo: () => ipcRenderer.invoke('app:info'),
  exportFile: (d, name) => ipcRenderer.invoke('file:export', d, name),
  importFile: () => ipcRenderer.invoke('file:import'),
  pendingFile: () => ipcRenderer.invoke('file:pending'),
  savePdf: (name) => ipcRenderer.invoke('file:savePdf', name),
  print: () => ipcRenderer.invoke('print'),
  saveText: (name, content, ext) => ipcRenderer.invoke('file:saveText', { name, content, ext }),
  fonts: () => ipcRenderer.invoke('asset:fonts'),
  licenseStatus: () => ipcRenderer.invoke('license:status'),
  activate: (email, code) => ipcRenderer.invoke('license:activate', { email, code }),
  deactivate: () => ipcRenderer.invoke('license:deactivate'),
  checkUpdates: () => ipcRenderer.invoke('update:check'),
  downloadUpdate: () => ipcRenderer.invoke('update:download'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  openExternal: (url) => ipcRenderer.invoke('open:external', url),
  emailStatus: () => ipcRenderer.invoke('email:status'),
  emailConnect: (acc) => ipcRenderer.invoke('email:connect', acc),
  emailDisconnect: () => ipcRenderer.invoke('email:disconnect'),
  emailSend: (m) => ipcRenderer.invoke('email:send', m),
  emailSync: (opts) => ipcRenderer.invoke('email:sync', opts),
  integrity: () => ipcRenderer.invoke('app:integrity'),
  syncInfo: () => ipcRenderer.invoke('sync:info'),
  syncPull: (room) => ipcRenderer.invoke('sync:pull', room),
  syncPush: (room, rev, payload) => ipcRenderer.invoke('sync:push', { room, rev, payload }),
  ownerList: (ownerKey) => ipcRenderer.invoke('backend:ownerList', ownerKey),
  ownerSet: (ownerKey, body) => ipcRenderer.invoke('backend:ownerSet', { ownerKey, body }),
  backendEvent: (body) => ipcRenderer.invoke('backend:event', body),
  on: (channel, cb) => {
    if (!['update:status', 'file:opened', 'menu'].includes(channel)) return;
    ipcRenderer.on(channel, (e, payload) => cb(payload));
  }
});
