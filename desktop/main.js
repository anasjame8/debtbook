// Dukkani desktop app. Works fully offline. All data is saved automatically to a file in
// AppData\Roaming\Dukkani\dukkani-data.json, with a daily backup copy kept in the backups folder.
const { app, BrowserWindow, Menu, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');

if (!app.requestSingleInstanceLock()) { app.quit(); }
app.setName('Dukkani');
app.setPath('userData', path.join(app.getPath('appData'), 'Dukkani'));


const dir = app.getPath('userData');
const FILE = path.join(dir, 'dukkani-data.json');
const BK_DIR = path.join(dir, 'backups');
let store = {}, dirty = false, timer = null;

function load() {
  try { fs.mkdirSync(dir, { recursive: true }); store = JSON.parse(fs.readFileSync(FILE, 'utf8')) || {}; }
  catch (e) {
    // Damaged or missing file: restore the newest daily backup instead of starting empty.
    store = {};
    try {
      const newest = fs.readdirSync(BK_DIR).filter(f => /^dukkani-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().pop();
      if (newest) store = JSON.parse(fs.readFileSync(path.join(BK_DIR, newest), 'utf8')) || {};
    } catch (_) {}
  }
}
function flush() {
  clearTimeout(timer); timer = null;
  if (!dirty) return;
  try {
    backupDaily(); // copy the previous good file before it is replaced
    const tmp = FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(store));
    fs.renameSync(tmp, FILE);
    dirty = false;
  } catch (e) { /* keep dirty; retry on the next change */ }
}
function schedule() { dirty = true; clearTimeout(timer); timer = setTimeout(flush, 400); }
function backupDaily() {
  try {
    fs.mkdirSync(BK_DIR, { recursive: true });
    const d = new Date();
    const day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    if (!fs.existsSync(FILE)) return;
    const target = path.join(BK_DIR, 'dukkani-' + day + '.json');
    if (!fs.existsSync(target)) fs.copyFileSync(FILE, target);
    const files = fs.readdirSync(BK_DIR).filter(f => /^dukkani-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
    files.slice(0, Math.max(0, files.length - 60)).forEach(f => { try { fs.unlinkSync(path.join(BK_DIR, f)); } catch (e) {} });
  } catch (e) {}
}

ipcMain.on('dk-get', (e, k) => { e.returnValue = Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; });
ipcMain.on('dk-set', (e, k, v) => { store[k] = v; schedule(); });
ipcMain.on('dk-remove', (e, k) => { delete store[k]; schedule(); });

function createWindow() {
  const win = new BrowserWindow({
    width: 1200, height: 800, minWidth: 480, title: 'Dukkani', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false }
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.on('close', flush);
}

app.whenReady().then(() => { load(); createWindow(); });
app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
app.on('before-quit', flush);
app.on('window-all-closed', () => { flush(); app.quit(); });
