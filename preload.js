const { contextBridge, ipcRenderer, webUtils } = require("electron");
const path = require("path");
const fs = require("fs");

contextBridge.exposeInMainWorld("desktopAPI", {
  getAppVersion: () => ipcRenderer.invoke("app:version"),
  openPath: (targetPath) => ipcRenderer.invoke("shell:open-path", targetPath),
  minimizeWindow: () => ipcRenderer.invoke("window:minimize"),
  closeWindow: () => ipcRenderer.invoke("window:close"),
  pickFiles: () => ipcRenderer.invoke("dialog:pick-files"),
  pickOutputFolder: () => ipcRenderer.invoke("dialog:pick-output"),
  convertBatch: (payload) => ipcRenderer.invoke("convert:batch", payload),
  checkForUpdates: () => ipcRenderer.invoke("updates:check"),
  checkForUpdatesSilently: () => ipcRenderer.invoke("updates:check-silent"),
  installUpdateNow: () => ipcRenderer.invoke("updates:install"),
  onConvertProgress: (callback) => {
    const listener = (_event, progress) => callback(progress);
    ipcRenderer.on("convert:progress", listener);

    return () => {
      ipcRenderer.removeListener("convert:progress", listener);
    };
  },
  onUpdateStatus: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on("updates:status", listener);

    return () => {
      ipcRenderer.removeListener("updates:status", listener);
    };
  },
  getDroppedFilePath: (file) => webUtils.getPathForFile(file),
  statFile: (filePath) => {
    const stats = fs.statSync(filePath);
    return {
      size: stats.size,
      name: path.basename(filePath),
      path: filePath
    };
  }
});
