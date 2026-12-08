"use strict";
const {app,BrowserWindow,Menu,Tray,nativeImage,ipcMain,screen,shell} = require("electron");
const path = require("node:path");
const {existsSync} = require("node:fs");
// Keep existing local tasks available after the rename. Do not override a supplied profile.
if (!process.argv.some(arg => arg === "--user-data-dir" || arg.startsWith("--user-data-dir="))) {
  const previousProfile = path.join(app.getPath("appData"), "Notch Study");
  if (!existsSync(app.getPath("userData")) && existsSync(previousProfile)) app.setPath("userData", previousProfile);
}
const {pathToFileURL} = require("node:url");
const localPage=path.join(__dirname,"index.html");
const trustedPage=pathToFileURL(localPage).href;
let notch, statusItem, expanded=true, quitting=false;
const isMac=process.platform==="darwin";
function showPanel(panel){
  if(!notch || notch.isDestroyed())return;
  if(notch.webContents.getURL()!==trustedPage)return;
  if(isMac)app.show();
  notch.show();
  notch.focus();
  notch.webContents.send("notch:show-panel",panel);
}
function macMenus(){
  const item=(label,panel,accelerator)=>({label,...(accelerator?{accelerator}:{}),click:()=>showPanel(panel)});
  const settings=item("Settings…","settings","Command+,");
  const panels=[item("Brief","brief","Command+1"),item("Planner","tasks","Command+2"),item("Controls","controls","Command+3"),item("Ask","command","Command+4")];
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {label:"EnochEvilClone",submenu:[{role:"about"},{type:"separator"},settings,{type:"separator"},{role:"services"},{type:"separator"},{role:"hide"},{role:"hideOthers"},{role:"unhide"},{type:"separator"},{role:"quit"}]},
    {role:"editMenu"},
    {label:"View",submenu:panels},
    {role:"windowMenu"}
  ]));
  // Original 18 pt monochrome template rendered at 2x; the system supplies contrast.
  const icon=nativeImage.createFromBuffer(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAACQAAAAkCAYAAADhAJiYAAAAoklEQVR4nO2W2wnAIAwAM0pGc5Rs4GiO0hHaFBSK1Bc1aT5ycD+1j0OkCuA4jmMXZCOb2HOTKb8TV2MCe2wMqT3yN6ZjpEJqh1EoPDNvM4W9oKgYU4y9oJ0LeNbUC9KOKS4HUR6nxvUZ6mc/BbXuWUU8iBZiSCPotzVkLojyOFkJkraJuR+jua0DwdjmehMUg8Io5hll5oBWQDB0hHUcx9HiAmeM+pbu+L9/AAAAAElFTkSuQmCC","base64"),{scaleFactor:2});
  icon.setTemplateImage(true);
  statusItem=new Tray(icon);
  statusItem.setToolTip("EnochEvilClone");
  statusItem.setContextMenu(Menu.buildFromTemplate([
    item("Open Brief","brief"),item("Add a task…","tasks"),item("Ask…","command"),
    {type:"separator"},item("Settings…","settings"),{role:"quit"}
  ]));
}
function bounds(open) {
  const display=screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  const area=display.workArea;
  const width=Math.min(area.width,open?524:228),height=Math.min(area.height,open?625:44);
  return {x:area.x+Math.round((area.width-width)/2),y:area.y,width,height};
}
function trusted(event) {
  return notch && event.sender===notch.webContents && event.senderFrame===notch.webContents.mainFrame && event.senderFrame.url===trustedPage;
}
function create(){
  notch=new BrowserWindow({
    ...bounds(true), transparent:true, frame:false, resizable:false, minimizable:false,
    alwaysOnTop:true, movable:false, fullscreenable:false, show:false, backgroundColor:"#00000000",
    webPreferences:{ preload:path.join(__dirname,"preload.cjs"),sandbox:true,contextIsolation:true,nodeIntegration:false }
  });
  notch.webContents.setWindowOpenHandler(()=>({action:"deny"}));
  notch.webContents.on("will-navigate",e=>e.preventDefault());
  const ses=notch.webContents.session;
  // The desktop runner does not enable the mic, remote services, or browser automation.
  ses.setPermissionCheckHandler(()=>false);
  ses.setPermissionRequestHandler((_wc,_p,cb)=>cb(false));
  ses.webRequest.onBeforeRequest((details,cb)=>cb({cancel:/^(https?|wss?):\/\//i.test(details.url)}));
  notch.on("closed",()=>{notch=null;});
  notch.once("ready-to-show",()=>notch?.showInactive());
  notch.loadFile(localPage);
}
app.whenReady().then(()=>{
  if(isMac)macMenus();
  else Menu.setApplicationMenu(Menu.buildFromTemplate([{label:"EnochEvilClone",submenu:[{role:"quit"}]}]));
  ipcMain.on("notch:resize",(event,open)=>{
    if(!trusted(event)||typeof open!=="boolean")return;
    expanded=open;
    // Allow the CSS collapse to settle before tightening the transparent desktop window.
    if(open)notch.setBounds(bounds(true));
    else setTimeout(()=>{if(notch&&!expanded)notch.setBounds(bounds(false));},300);
  });
  ipcMain.on("notch:spotify",event=>{
    if(trusted(event)) shell.openExternal("https://open.spotify.com/").catch(()=>{});
  });
  ipcMain.on("notch:quit",event=>{if(trusted(event))app.quit();});
  screen.on("display-metrics-changed",()=>{if(notch)notch.setBounds(bounds(expanded));});
  create();
});
app.on("activate",()=>{
  if(quitting)return;
  if(!notch){create();return;}
  if(isMac&&!notch.isVisible())showPanel("brief");
});
app.on("before-quit",()=>{quitting=true;});
app.on("window-all-closed",()=>app.quit());
