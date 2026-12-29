const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("powerdeck", {
  call: (method, args) => ipcRenderer.invoke("powerdeck", method, args),
});
