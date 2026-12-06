"use strict";
const {contextBridge,ipcRenderer}=require("electron");
contextBridge.exposeInMainWorld("notchDesktop",Object.freeze({
  resize(value){if(typeof value==="boolean")ipcRenderer.send("notch:resize",value);},
  spotify(){ipcRenderer.send("notch:spotify");},
  quit(){ipcRenderer.send("notch:quit");}
}));
