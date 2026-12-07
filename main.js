const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const path = require('path');
const fs   = require('fs');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    title: 'WiFi HeatMapper',
    backgroundColor: '#1a1d26',
    show: false,
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  mainWindow.once('ready-to-show', () => mainWindow.show());

  const isDev = process.argv.includes('--dev');
  if (isDev) mainWindow.webContents.openDevTools();

  buildMenu();
}

function buildMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        { label: 'Load Floor Plan…', accelerator: 'CmdOrCtrl+O', click: () => mainWindow.webContents.send('menu:loadPlan') },
        { label: 'Open Project…',    accelerator: 'CmdOrCtrl+Shift+O', click: () => mainWindow.webContents.send('menu:openProject') },
        { label: 'Save Project',     accelerator: 'CmdOrCtrl+S', click: () => mainWindow.webContents.send('menu:saveProject') },
        { type: 'separator' },
        { label: 'Export PDF…',      accelerator: 'CmdOrCtrl+E', click: () => mainWindow.webContents.send('menu:exportPDF') },
        { label: 'Print…',           accelerator: 'CmdOrCtrl+P', click: () => mainWindow.webContents.send('menu:print') },
        { type: 'separator' },
        { label: 'Quit', accelerator: 'CmdOrCtrl+Q', click: () => app.quit() },
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { label: 'Delete Selected', accelerator: 'Delete', registerAccelerator: false, click: () => mainWindow.webContents.send('menu:deleteSelected') },
        { type: 'separator' },
        { label: 'Clear All Measurements', click: () => mainWindow.webContents.send('menu:clearMeasurements') },
        { label: 'Clear All Walls',        click: () => mainWindow.webContents.send('menu:clearWalls') },
      ]
    },
    {
      label: 'View',
      submenu: [
        { label: 'Zoom In',       accelerator: 'CmdOrCtrl+=', click: () => mainWindow.webContents.send('menu:zoomIn') },
        { label: 'Zoom Out',      accelerator: 'CmdOrCtrl+-', click: () => mainWindow.webContents.send('menu:zoomOut') },
        { label: 'Fit to Window', accelerator: 'CmdOrCtrl+0', click: () => mainWindow.webContents.send('menu:fitWindow') },
        { type: 'separator' },
        { label: 'Generate Heat Map', accelerator: 'F5', click: () => mainWindow.webContents.send('menu:generateHeatmap') },
        { type: 'separator' },
        { role: 'reload' },
        { role: 'toggleDevTools' },
      ]
    },
    {
      label: 'Help',
      submenu: [
        { label: 'Keyboard Shortcuts', click: () => mainWindow.webContents.send('menu:shortcuts') },
        { label: 'About WiFi HeatMapper', click: () => {
          dialog.showMessageBox(mainWindow, {
            type: 'info',
            title: 'About WiFi HeatMapper',
            message: 'WiFi HeatMapper v1.0',
            detail: 'Field survey tool for Wi-Fi signal strength heat maps.\n\nSupports 2.4 GHz, 5 GHz, and 6 GHz bands.\nUse with Trend Networks AirMapper or any Wi-Fi analyzer.\n\nEnter RSSI readings in dBm per grid square.'
          });
        }}
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// ── IPC handlers ────────────────────────────────────────

ipcMain.handle('dialog:openImage', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Load Floor Plan',
    filters: [
      { name: 'Floor Plans', extensions: ['pdf','png','jpg','jpeg','gif','bmp','webp'] },
      { name: 'All Files', extensions: ['*'] }
    ],
    properties: ['openFile']
  });
  if (result.canceled || !result.filePaths.length) return null;
  const filePath = result.filePaths[0];
  const data = fs.readFileSync(filePath);
  const ext = path.extname(filePath).slice(1).toLowerCase().replace('jpg','jpeg');
  // PDFs are turned into an image by the page
  if (ext === 'pdf') return { pdf: new Uint8Array(data), filePath };
  return { dataUrl: `data:image/${ext};base64,${data.toString('base64')}`, filePath };
});

ipcMain.handle('dialog:saveProject', async (event, data) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Save Project',
    defaultPath: 'heatmap-project.wfhm',
    filters: [{ name: 'WiFi HeatMapper Project', extensions: ['wfhm'] }]
  });
  if (result.canceled) return false;
  fs.writeFileSync(result.filePath, JSON.stringify(data, null, 2), 'utf8');
  return true;
});

ipcMain.handle('dialog:openProject', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Open Project',
    filters: [
      { name: 'WiFi HeatMapper Project', extensions: ['wfhm'] },
      { name: 'JSON', extensions: ['json'] }
    ],
    properties: ['openFile']
  });
  if (result.canceled || !result.filePaths.length) return null;
  try {
    return JSON.parse(fs.readFileSync(result.filePaths[0], 'utf8'));
  } catch (e) {
    dialog.showErrorBox('Error', 'Could not read project file: ' + e.message);
    return null;
  }
});

ipcMain.handle('dialog:exportPDF', async (event, bytes) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Export PDF',
    defaultPath: 'wifi-heatmap.pdf',
    filters: [{ name: 'PDF Document', extensions: ['pdf'] }]
  });
  if (result.canceled) return false;
  try {
    fs.writeFileSync(result.filePath, Buffer.from(bytes));
  } catch (e) {
    dialog.showErrorBox('Export failed', e.message + '\n\nIs the PDF open in another program?');
    return false;
  }
  return true;
});

ipcMain.handle('print', async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  return new Promise(resolve => {
    win.webContents.print({ silent: false, printBackground: true }, (success) => resolve(success));
  });
});

app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
