const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // File dialogs
  openImage:   ()       => ipcRenderer.invoke('dialog:openImage'),
  saveProject: (data)   => ipcRenderer.invoke('dialog:saveProject', data),
  openProject: ()       => ipcRenderer.invoke('dialog:openProject'),
  exportPNG:   (url)    => ipcRenderer.invoke('dialog:exportPNG', url),
  print:       ()       => ipcRenderer.invoke('print'),

  // Menu → renderer events
  onMenu: (channel, cb) => {
    const valid = [
      'menu:loadPlan','menu:openProject','menu:saveProject',
      'menu:exportPNG','menu:print','menu:undo','menu:deleteSelected',
      'menu:clearMeasurements','menu:clearWalls',
      'menu:zoomIn','menu:zoomOut','menu:fitWindow',
      'menu:generateHeatmap','menu:shortcuts',
    ];
    if (valid.includes(channel)) {
      ipcRenderer.on(channel, cb);
    }
  },
});
