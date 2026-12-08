"use strict";
const {contextBridge,ipcRenderer}=require("electron");
contextBridge.exposeInMainWorld("notchDesktop",Object.freeze({
  macOS:process.platform==="darwin",
  onShowPanel(callback){
    if(typeof callback!=="function")return;
    ipcRenderer.on("notch:show-panel",(_event,panel)=>{
      if(["brief","tasks","controls","command","settings"].includes(panel))callback(panel);
    });
  },
  resize(value){if(typeof value==="boolean")ipcRenderer.send("notch:resize",value);},
  spotify(){ipcRenderer.send("notch:spotify");},
  quit(){ipcRenderer.send("notch:quit");}
}));
