// Bridge between the page and the saved data file. The page uses it in place of localStorage.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('dukkaniStore', {
  getItem: (k) => ipcRenderer.sendSync('dk-get', String(k)),
  setItem: (k, v) => ipcRenderer.send('dk-set', String(k), String(v)),
  removeItem: (k) => ipcRenderer.send('dk-remove', String(k)),
  chooseBackupFolder: () => ipcRenderer.invoke('dk-choose-backup-folder'),
  backupFolder: () => ipcRenderer.invoke('dk-backup-folder')
});
// Small button in the corner: pick the folder where daily backups are saved.
window.addEventListener('DOMContentLoaded', () => {
  const b = document.createElement('button');
  b.textContent = 'Backup folder · مجلد النسخ';
  b.title = 'Choose where daily backups are saved';
  b.style.cssText = 'position:fixed;bottom:10px;inset-inline-start:10px;z-index:99;font:13px system-ui;padding:6px 10px;border:1px solid #888;border-radius:8px;background:#fff;color:#111;cursor:pointer;opacity:.85';
  b.onclick = async () => { await window.dukkaniStore.chooseBackupFolder(); };
  document.body.appendChild(b);
});
