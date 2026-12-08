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
    const header = await page.locator(".speech-row").boundingBox();
    const avatar = await page.locator(".speech-row .avatar").boundingBox();
    const heading = await page.locator("#greeting").boundingBox();
    const main = await page.locator("#surface").boundingBox();
    assert.ok(Math.abs((header.x + header.width / 2) - (main.x + main.width / 2)) <= 1,
      "the Brief header should be centered as a group");
    assert.ok(Math.abs(heading.x - (avatar.x + avatar.width) - 16) <= 1,
      "the greeting should remain anchored next to its avatar");
    if(process.env.BRIEF_SCREEN)await page.screenshot({path:process.env.BRIEF_SCREEN,animations:"disabled"});
    await expect.poll(async()=>page.locator(".menu").evaluate(e=>getComputedStyle(e).display)).toBe("none");
    await page.locator("#notch-toggle").click();
    await expect(page.locator("#surface")).toBeHidden();
    await expect.poll(async()=>(await bounds()).width).toBe(228);
    await expect.poll(async()=>(await bounds()).height).toBe(44);
    await page.locator("#notch-toggle").press("Enter");
    await expect(page.locator("#surface")).toBeVisible();
    await expect.poll(async()=>(await bounds()).width).toBe(524);
    await page.locator('[data-view="tasks"]').click();
    const surface=page.locator("#surface");
    const panelBox=await surface.boundingBox();
    await page.mouse.move(panelBox.x+panelBox.width/2,panelBox.y+panelBox.height/2);
    await page.mouse.wheel(0,800);
    await expect.poll(()=>surface.evaluate(e=>e.scrollTop)).toBeGreaterThan(0);
    assert.deepEqual(await page.evaluate(()=>[
      document.documentElement.scrollTop,
      document.documentElement.clientWidth===window.innerWidth,
      getComputedStyle(document.documentElement).overflowY,
    ]),[0,true,"clip"],"only the native panel should scroll");
    await page.locator('[data-view="command"]').focus();
    await page.keyboard.press("Tab");
    await expect(page.locator('[data-view="settings"]')).toBeFocused();
    await page.locator("#task-input").fill("Persist this native task");
    await page.locator("#task-input").press("Enter");
    await expect(page.getByText("Persist this native task",{exact:true})).toBeVisible();
    const reminderTimes=await page.evaluate(()=>[60,90].map(minutes=>{
      const d=new Date(Date.now()+minutes*60000);
      return [d.getHours(),d.getMinutes()].map(x=>String(x).padStart(2,"0")).join(":");
    }));
    for(const [index,name] of ["First planner reminder","Second planner reminder"].entries()){
      await page.locator("#reminder-input").fill(name);
      await page.locator("#reminder-time").fill(reminderTimes[index]);
      await page.locator("#reminder-form button").click();
    }
    const firstRemove=page.getByRole("button",{name:"Remove First planner reminder"});
    const secondRemove=page.getByRole("button",{name:"Remove Second planner reminder"});
    await firstRemove.focus();
    await page.keyboard.press("Enter");
    await expect(firstRemove).toHaveCount(0);
    await expect(secondRemove).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(secondRemove).toHaveCount(0);
    await expect(page.locator("#reminder-input")).toBeFocused();
    const deadline=await page.evaluate(()=>{const d=new Date(Date.now()+20*60000);return [d.getHours(),d.getMinutes()].map(x=>String(x).padStart(2,"0")).join(":");});
    const tomorrow=(await page.evaluate(()=>new Date(Date.now()+20*60000).getDate()!==new Date().getDate()))?"tomorrow":"today";
    await page.locator("#task-input").fill("Review private draft "+tomorrow+" at "+deadline);
    await page.locator("#task-input").press("Enter");
    await page.locator("#notch-toggle").click();
    await expect(page.locator("#notch-toggle")).toHaveAccessibleName("Open notch: due soon");
    await expect(page.locator("#compact-due")).toBeVisible();
    await expect(page.locator("#notch-toggle")).not.toContainText("Review private draft");
    await expect(page.locator("#surface")).toBeHidden();
    if(process.env.DUE_SCREEN){
      await expect.poll(async()=>(await bounds()).height).toBe(44);
      await page.screenshot({path:process.env.DUE_SCREEN,animations:"disabled"});
    }
    await page.locator("#notch-toggle").press("Enter");
    await expect(page.locator("#brief-summary")).toContainText("Review private draft");
    await expect(page.getByRole("button",{name:"Complete Review private draft"})).toBeFocused();
    await page.keyboard.press("Space");
    await expect(page.locator("#brief-list button").first()).toBeFocused();
    await page.locator("#notch-toggle").click();
    await expect(page.locator("#compact-due")).toBeHidden();
    await page.locator("#notch-toggle").press("Enter");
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
    await page.locator("#command-input").fill("remind me in three seconds to Review the draft");
    await page.locator("#command-input").press("Enter");
    await page.locator("#notch-toggle").click();
    await expect.poll(async()=>(await bounds()).height).toBe(44);
    await expect(page.locator("#reminder-alert-text")).toHaveText("Review the draft",{timeout:8000});
    await expect.poll(async()=>(await bounds()).width).toBe(524);
    if(process.env.REMINDER_SCREEN)await page.screenshot({path:process.env.REMINDER_SCREEN,animations:"disabled"});
    await page.locator("#reminder-snooze").click();
    await expect(page.locator("#reminder-alert")).toBeHidden();
    await app.close();host=null;
    host=await boot();({app,page}=host);
    await page.locator('[data-view="tasks"]').click();
    await expect(page.getByText("Persist this native task",{exact:true})).toBeVisible();
    await expect(page.locator("#reminder-alert")).toBeHidden();
    await expect(page.locator("#reminder-list li").filter({hasText:"Review the draft"})).not.toContainText("Done");
    await page.locator('[data-view="settings"]').click();
    await page.locator("#compact-setting").check();
    await page.locator('[data-view="controls"]').click();
    await page.locator("#focus-toggle").click();
    await page.locator('[data-view="command"]').click();
    await page.locator("#command-input").fill("remind me in three seconds to Check compact layout");
    await page.locator("#command-input").press("Enter");
    await page.locator("#notch-toggle").click();
    await expect.poll(async()=>(await bounds()).width).toBe(228);
    await expect(page.locator("#compact-time")).toHaveText(/24:[0-5][0-9]|25:00/);
    await expect(page.locator("#compact-reminders")).toHaveText("1",{timeout:8000});
    await expect(page.locator("#compact-reminders")).toBeVisible();
    assert.equal((await bounds()).height,44);
    await expect(page.locator("#surface")).toBeHidden();
    await expect(page.locator("#notch-toggle")).toHaveAccessibleName("Open notch: focus timer, 1 unread reminder");
    if(process.env.COMPACT_SCREEN)await page.screenshot({path:process.env.COMPACT_SCREEN,animations:"disabled"});
    await page.locator("#notch-toggle").press("Enter");
    await expect(page.locator("#reminder-alert-text")).toHaveText("Check compact layout");
    await page.locator("#reminder-dismiss").click();
    await page.locator("#notch-toggle").click();
    await expect(page.locator("#compact-reminders")).toBeHidden();
    await expect(page.locator("#compact-time")).toBeVisible();
    await page.locator("#notch-toggle").press("Enter");
    await page.locator('[data-view="command"]').click();
    await page.locator("#command-input").fill("stop focus");
    await page.locator("#command-input").press("Enter");
    await page.locator("#command-input").fill("start focus for three seconds");
    await page.locator("#command-input").press("Enter");
    await page.locator("#notch-toggle").click();
    await expect(page.locator("#compact-label")).toHaveText("Focus done",{timeout:6500});
    await expect(page.locator("#surface")).toBeHidden();
    await page.locator("#notch-toggle").press("Enter");
    await expect(page.locator("#notice")).toHaveText("Focus complete");
    await page.locator("#notch-toggle").click();
    await expect(page.locator("#compact-label")).toHaveText("Enoch");
    await page.locator("#notch-toggle").press("Enter");
    await expect.poll(async()=>(await bounds()).width).toBe(524);
    const p=page;
    await p.evaluate(()=>localStorage.removeItem("notch-study-v1"));
    await p.clock.install({time:new Date("2026-12-07T23:59:40")});await p.reload();
    await p.locator('[data-view="tasks"]').click();
    await p.locator("#task-input").fill("Review draft today at 23:59");await p.locator("#task-input").press("Enter");
    await p.locator("#target-input").fill("Daily review");await p.locator("#target-goal").fill("4");await p.locator("#target-goal").press("Enter");
    await p.locator('[data-view="command"]').click();
    await p.locator("#command-input").fill("remind me in 2 minutes to Check tomorrow");
    await p.locator("#command-input").press("Enter");
    await p.locator('[data-view="tasks"]').click();
    const plus=p.getByRole("button",{name:"Count one Daily review"});
    await plus.click();await expect(plus).toBeFocused();
    await expect(p.locator("#target-list li").filter({hasText:"Daily review"})).toContainText("1 / 4");
    await p.clock.fastForward(30_000);
    await expect(p.locator("#target-list li").filter({hasText:"Daily review"})).toContainText("0 / 4");
    await expect(p.locator("#task-list").getByText("Review draft",{exact:true})).toBeVisible();
    await expect(plus).toBeFocused();
    const s=await p.evaluate(()=>JSON.parse(localStorage.getItem("notch-study-v1")));
    assert.equal(s.day,"2026-12-8");
    assert.equal(s.reminders.find(r=>r.text==="Check tomorrow")?.fired,false);
    await p.clock.fastForward(150_000);
    await expect(p.locator("#reminder-alert-text")).toHaveText("Check tomorrow");
    await expect(plus).toBeFocused();
    await p.locator("#reminder-dismiss").click();
    await p.clock.fastForward(150_000);
    await expect(p.locator("#reminder-alert")).toBeHidden();
    assert.deepEqual(fail,[]);
    console.log(JSON.stringify({result:"pass",platform:process.platform,electron:await app.evaluate(()=>process.versions.electron),sourceType:packaged?"packaged-executable":process.env.NOTCH_APP_PATH?"app-archive":"source",expanded,collapsed:{width:228,height:44},checked:["actual Electron launch",...(process.env.ELECTRON_HEADLESS==="1"?[]:["always on top"]),"preview chrome hidden","exclusive visible nav selection","native collapse and reopen","declined action","due reminder reopens native notch","snooze survives relaunch","focus and reminder visible together in compact mode","compact mode does not reopen on reminder","profile persistence after process relaunch","private deadline cue routes to brief and clears on completion","focus completion honors compact mode and clears after opening","midnight rollover and reminder refresh retain keyboard focus"]},null,2));
  } catch(e) {
    if(diagnostics.length)console.error(diagnostics.join("").slice(-6000));
    throw e;
  } finally{
    if(host)await host.app.close().catch(()=>{});
    await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
