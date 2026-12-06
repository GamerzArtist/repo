// A real Electron process and window; intended for an isolated test profile.
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { _electron, expect } = require(process.env.PLAYWRIGHT_MODULE || "playwright/test");
const root=path.resolve(__dirname,"..");
const executablePath=process.env.ELECTRON_EXE||require("electron");
const packaged=process.env.NOTCH_PACKAGED==="1";
const appPath=process.env.NOTCH_APP_PATH||root;
const fail = [];
async function main(){
  const profile=await fs.mkdtemp(path.join(os.tmpdir(),"notch-profile-"));
  const diagnostics=[];
  async function boot(){
    const app=await _electron.launch({executablePath,cwd:root,args:[...(packaged?[]:[appPath]),`--user-data-dir=${profile}`,"--disable-gpu",...(process.env.ELECTRON_HEADLESS==="1"?["--ozone-platform=headless","--screen-info={1440x900}"]:[])],env:{...process.env}});
    try {
    const page=await app.firstWindow({timeout:12000});
    page.on("pageerror",error=>fail.push(String(error)));
    if(process.env.NOTCH_DIAGNOSTICS)app.process().stderr?.on("data",chunk=>diagnostics.push(String(chunk)));
    await expect(page.locator("#brief-list li").first()).toBeVisible({timeout:6000});
    return {app,page};
    }catch(error){await app.close().catch(()=>{});throw error;}
  }
  let host;
  try {
    host=await boot();
    let {app,page}=host;
    const bounds=()=>app.evaluate(({BrowserWindow})=>{
      const w=BrowserWindow.getAllWindows()[0];
      return {...w.getBounds(), top:w.isAlwaysOnTop()};
    });
    const expanded=await bounds();
    if(process.env.ELECTRON_HEADLESS!=="1")assert.equal(expanded.top,true);
    assert.equal(expanded.width,524);
    await expect(page.locator("html")).toHaveClass(/desktop/);
    await expect.poll(async()=>page.locator(".menu").evaluate(e=>getComputedStyle(e).display)).toBe("none");
    await page.locator("#notch-toggle").click();
    await expect(page.locator("#surface")).toBeHidden();
    await expect.poll(async()=>(await bounds()).width).toBe(228);
    await expect.poll(async()=>(await bounds()).height).toBe(44);
    await page.locator("#notch-toggle").press("Enter");
    await expect(page.locator("#surface")).toBeVisible();
    await expect.poll(async()=>(await bounds()).width).toBe(524);
    await page.locator('[data-view="tasks"]').click();
    await page.locator("#task-input").fill("Persist this native task");
    await page.locator("#task-input").press("Enter");
    await expect(page.getByText("Persist this native task",{exact:true})).toBeVisible();
    await page.locator('[data-view="command"]').click();
    await expect(page.locator('nav [aria-pressed="true"]')).toHaveCount(1);
    await expect(page.locator('[data-view="brief"]')).toHaveAttribute("aria-pressed","false");
    await expect.poll(()=>page.locator('[data-view="brief"]').evaluate(e=>getComputedStyle(e).backgroundColor)).toBe("rgba(0, 0, 0, 0)");
    await page.locator("#command-input").fill("open spotify");
    await page.locator("#command-input").press("Enter");
    await expect(page.locator("#consent")).toBeVisible();
    await page.locator("#deny").click();
    await expect(page.locator("#command-output")).toContainText("Nothing opened");
    assert.equal(app.windows().length,1);
    if(process.env.NATIVE_SCREEN)await page.screenshot({path:process.env.NATIVE_SCREEN});
    await app.close();host=null;
    host=await boot();({app,page}=host);
    await page.locator('[data-view="tasks"]').click();
    await expect(page.getByText("Persist this native task",{exact:true})).toBeVisible();
    assert.deepEqual(fail,[]);
    console.log(JSON.stringify({result:"pass",platform:process.platform,electron:await app.evaluate(()=>process.versions.electron),sourceType:packaged?"packaged-executable":process.env.NOTCH_APP_PATH?"app-archive":"source",expanded,collapsed:{width:228,height:44},checked:["actual Electron launch",...(process.env.ELECTRON_HEADLESS==="1"?[]:["always on top"]),"preview chrome hidden","exclusive visible nav selection","native collapse and reopen","declined action","profile persistence after process relaunch"]},null,2));
  } catch(e) {
    if(diagnostics.length)console.error(diagnostics.join("").slice(-6000));
    throw e;
  } finally{
    if(host)await host.app.close().catch(()=>{});
    await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
