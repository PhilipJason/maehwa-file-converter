const { app, BrowserWindow, dialog, ipcMain, shell } = require("electron");
const path = require("path");
const fs = require("fs");
const { convertBatch, supportedInputFormats } = require("./src/converter");

let mainWindow;

const runtimeFolderName = app.isPackaged ? "MaeHwaFileConverter" : "MaeHwaFileConverter-dev";
const runtimeRoot = path.join(app.getPath("temp"), runtimeFolderName);
const userDataPath = path.join(runtimeRoot, "user-data");
const sessionDataPath = path.join(runtimeRoot, "session-data");
const diskCachePath = path.join(runtimeRoot, "disk-cache");

[runtimeRoot, userDataPath, sessionDataPath, diskCachePath].forEach((targetPath) => {
  fs.mkdirSync(targetPath, { recursive: true });
});

app.setPath("userData", userDataPath);
app.setPath("sessionData", sessionDataPath);
app.commandLine.appendSwitch("disk-cache-dir", diskCachePath);

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 980,
    height: 760,
    minWidth: 980,
    minHeight: 760,
    maxWidth: 980,
    maxHeight: 760,
    center: true,
    resizable: false,
    maximizable: false,
    fullscreen: false,
    fullscreenable: false,
    frame: false,
    title: "MaeHwa File Converter",
    icon: path.join(__dirname, "build", "maehwaS.ico"),
    backgroundColor: "#08111d",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  mainWindow.removeMenu();
  mainWindow.loadFile(path.join(__dirname, "public", "index.html"));
}

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

ipcMain.handle("dialog:pick-files", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: "변환할 이미지 파일 선택",
    properties: ["openFile", "multiSelections"],
    filters: [
      {
        name: "Image",
        extensions: supportedInputFormats
      }
    ]
  });

  if (result.canceled) {
    return [];
  }

  return result.filePaths;
});

ipcMain.handle("dialog:pick-output", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: "변환 결과를 저장할 폴더 선택",
    properties: ["openDirectory", "createDirectory"]
  });

  if (result.canceled) {
    return null;
  }

  return result.filePaths[0];
});

ipcMain.handle("convert:batch", async (_event, payload) => {
  return convertBatch({
    files: payload.files,
    targetFormat: payload.targetFormat,
    outputDir: payload.outputDir,
    onProgress: (progress) => {
      if (!mainWindow || mainWindow.isDestroyed()) {
        return;
      }

      mainWindow.webContents.send("convert:progress", progress);
    }
  });
});

ipcMain.handle("updates:check", async () => {
  mainWindow?.webContents.send("updates:status", {
    state: "dev",
    message: "자동 업데이트는 나중에 연결할 수 있습니다."
  });
  return { ok: true, skipped: true };
});

ipcMain.handle("updates:check-silent", async () => {
  return { ok: true, skipped: true };
});

ipcMain.handle("updates:install", async () => {
  return { ok: true, skipped: true };
});

ipcMain.handle("app:version", async () => {
  return app.getVersion();
});

ipcMain.handle("shell:open-path", async (_event, targetPath) => {
  if (!targetPath || typeof targetPath !== "string") {
    return { ok: false };
  }

  const error = await shell.openPath(targetPath);
  return { ok: !error, error };
});

ipcMain.handle("window:minimize", async () => {
  mainWindow?.minimize();
  return { ok: true };
});

ipcMain.handle("window:close", async () => {
  mainWindow?.close();
  return { ok: true };
});
