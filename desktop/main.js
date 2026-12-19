// Dukkani desktop shell: opens the offline app in its own window. No browser tabs, no address bar.
const { app, BrowserWindow, Menu } = require('electron');

// Data stays in AppData\Roaming\Dukkani, the same place whether started from the installer or this folder.
app.setName('Dukkani');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 480,
    title: 'Dukkani',
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false }
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  // Block navigation to outside pages; the app is fully local.
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => app.quit());
