// PowerDeck for Desktop Mode: a window onto the running Decky plugin. It never
// touches the hardware itself.
const path = require("path");
const { app, BrowserWindow, ipcMain, Menu } = require("electron");

const { call } = require("./socket-client");

const SOCKET = process.env.POWERDECK_SOCKET || "/run/powerdeck-desktop.sock";

let window = null;

function open() {
  window = new BrowserWindow({
    width: 480,
    height: 820,
    minWidth: 360,
    title: "PowerDeck EX",
    backgroundColor: "#0e141b",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  // Only the bundled page ever runs here.
  window.webContents.on("will-navigate", (event) => event.preventDefault());
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.loadFile(path.join(__dirname, "index.html"));
  window.on("closed", () => (window = null));
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!window) return;
    window.restore();
    window.focus();
  });
  ipcMain.handle("powerdeck", (_event, method, args) => call(SOCKET, method, args));
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    open();
  });
  app.on("window-all-closed", () => app.quit());
}
