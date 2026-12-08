// Runs actual menu actions on macOS. Linux only checks the shared desktop receiver.
const assert=require("node:assert/strict");
const fs=require("node:fs/promises");
const os=require("node:os");
const path=require("node:path");
const {_electron,expect}=require(process.env.PLAYWRIGHT_MODULE||"playwright/test");
const root=path.resolve(__dirname,"..");
(async()=>{
  const profile=await fs.mkdtemp(path.join(os.tmpdir(),"enoch-menu-"));
  let app;
  try{
    app=await _electron.launch({
      executablePath:process.env.ELECTRON_EXE||require("electron"),cwd:root,
      args:[...(process.env.NOTCH_PACKAGED==="1"?[]:[process.env.NOTCH_APP_PATH||root]),"--user-data-dir="+profile,
        ...(process.env.ELECTRON_HEADLESS==="1"?["--disable-gpu","--ozone-platform=headless","--screen-info={1440x900}"]:[])],
      env:{...process.env}
    });
    const w=await app.firstWindow(); const platform=await app.evaluate(()=>process.platform);
    await expect(w.locator("#notch")).toHaveAttribute("data-open","true");
    await w.locator("#notch-toggle").click();
    async function panel(key,label){
      await app.evaluate(({BrowserWindow,Menu},[key,label])=>{
        const menu=Menu.getApplicationMenu();
        const item=menu?.items.flatMap(x=>x.submenu?.items||[]).find(x=>x.label===label);
        if(process.platform==="darwin"){if(!item)throw Error("Missing menu: "+label);item.click(item,BrowserWindow.getAllWindows()[0]);}
        else BrowserWindow.getAllWindows()[0].webContents.send("notch:show-panel",key);
      },[key,label]);
    }
    await panel("tasks","Planner");
    await expect(w.locator("#task-input")).toBeFocused();
    await expect(w.locator("#notch")).toHaveAttribute("data-open","true");
    await panel("settings","Settings…"); await expect(w.locator("#name-input")).toBeFocused();
    await panel("controls","Controls");
    await w.getByRole("button",{name:"Type a command"}).click();
    await expect(w.locator("#command-input")).toBeFocused();
    await expect(w.locator("#voice-toggle")).toBeHidden();
    await panel("controls","Controls"); await w.locator("#open-music").click();
    await expect(w.locator("#consent")).toBeVisible();
    await panel("settings","Settings…");
    await expect(w.locator("#consent")).toBeVisible();
    await expect(w.locator("#deny")).toBeFocused(); await w.locator("#deny").click();
    await panel("command","Ask"); await expect(w.locator("#command-input")).toBeFocused();
    if(platform==="darwin") assert.equal(await w.evaluate(()=>document.documentElement.classList.contains("macos")),true);
    console.log(JSON.stringify({platform,result:"pass",menuCoverage:platform==="darwin"?"native menu dispatch":"renderer command dispatch only",verified:["expand from compact","Planner task-entry focus","Settings name focus","desktop typed input without mic permission","consent remains in control","Ask command focus"]}));
  }finally{if(app)await app.close();await fs.rm(profile,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
