const { app, BrowserWindow, Menu } = require('electron');
const path = require('node:path');

// Enable WebGL hardware acceleration on Windows GPUs.
app.commandLine.appendSwitch('ignore-gpu-blocklist');

const isDev = process.argv.includes('--dev');

function createWindow() {
  Menu.setApplicationMenu(null);

  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 960,
    minHeight: 540,
    resizable: true,
    autoHideMenuBar: true,
    title: 'Sunleaf Isle',
    icon: path.join(__dirname, 'icon.png'),
    backgroundColor: '#bfe6f5',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
    },
  });

  win.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      event.preventDefault();
      win.setFullScreen(!win.isFullScreen());
    }
  });

  if (isDev) {
    void win.loadURL('http://localhost:5173');
  } else {
    void win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
