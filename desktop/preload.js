// Bridge between the page and the saved data file. The page uses it in place of localStorage.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('dukkaniStore', {
  getItem: (k) => ipcRenderer.sendSync('dk-get', String(k)),
  setItem: (k, v) => ipcRenderer.send('dk-set', String(k), String(v)),
  removeItem: (k) => ipcRenderer.send('dk-remove', String(k))
});
