"use strict";
const $=id=>document.getElementById(id);
const island=$("island"), toggle=$("toggle"), panel=$("panel"), primary=$("primary"), secondary=$("secondary");
const alternate=$("alternate"),scene=$("demo").querySelector(".stage");
const DURATION=25000,SNOOZE=5000;
let timer="idle", remaining=DURATION, expires=0, notice="none", snoozeAt=0, open=false, selected="timer";
let statusRevision=0, dayStep=0;
const dayScenes=[
  {time:"09:00",title:"One thing to start",copy:"Your first task: review the launch draft by 11:00.",action:"Jump to 10:30"},
  {time:"11:00",title:"Review the launch draft",copy:"Due at 11:00. The compact notch only shows the time, not the task name.",action:"Mark done"},
  {time:"",title:"You’re clear",copy:"Task complete. The notch goes quiet until there’s something else to act on.",action:"End demo"}
];
function announce(message){
  const revision=++statusRevision;
  $("status").textContent="";
  queueMicrotask(()=>{if(revision===statusRevision)$("status").textContent=message;});
}
const updateText=(id,value)=>{const el=$(id);if(el.textContent!==value)el.textContent=value;};
const fmt = ms=>`0:${String(Math.ceil(ms/1000)).padStart(2,"0")}`;
const other=()=>selected==="timer"?"reminder":"timer";
const hasSecond=()=>notice==="ready"&&timer!=="idle";
function renderClock(){
  const visible=timer!=="idle"&&timer!=="done";
  updateText("readout",selected==="day"?dayScenes[dayStep].time:selected==="timer"&&visible?fmt(remaining):"");
  updateText("alternate-time",other()==="timer"&&visible?fmt(remaining):"");
  scene.dataset.timer=timer;
  scene.style.setProperty("--progress",String(timer==="idle"?0:1-remaining/DURATION));
}
function render(){
  if(selected==="day"){
    const step=dayScenes[dayStep];
    const label=["Morning brief","Due soon","All clear"][dayStep];
    island.dataset.state="day";
    $("readout").removeAttribute("role");
    updateText("summary-text",label);
    toggle.setAttribute("aria-label",`${open?"Collapse":"Expand"} demo: ${label}`);
    updateText("panel-kicker","Sample day");
    updateText("panel-title",step.title);
    updateText("panel-copy",step.copy);
    primary.textContent=step.action;
    secondary.hidden=true;
    alternate.hidden=true;
    renderClock();
    return;
  }
  $("readout").setAttribute("role","timer");
  const reminder=selected==="reminder"&&notice==="ready";
  const label=reminder?"Reminder":timer==="running"?"Focus timer":timer==="paused"?"Timer paused":timer==="done"?"Timer complete":"Ready";
  island.dataset.state=reminder?"reminder":timer;
  $("summary-text").textContent=label;
  toggle.setAttribute("aria-label",`${open?"Collapse":"Expand"} demo: ${label}`);
  $("panel-kicker").textContent=reminder?"Sample reminder":"Focus timer";
  $("panel-title").textContent=reminder?"Review the draft":timer==="running"?"Focus session in progress":timer==="paused"?"Focus session paused":timer==="done"?"Focus session complete":"Try a 25-second focus session";
  $("panel-copy").textContent=reminder?"Sample reminder in this tab.":timer==="running"||timer==="paused"?"Time left is shown above.":"A short timer in this tab.";
  primary.textContent=reminder?"Snooze 5 sec":timer==="running"?"Pause":timer==="paused"?"Resume":"Start timer";
  secondary.hidden=!reminder&&timer==="idle";
  secondary.textContent=reminder?"Dismiss":"Reset";
  $("timer").querySelector("span").textContent=timer==="idle"||timer==="done"?"Start timer":"Show timer";
  if(!hasSecond()&&alternate===document.activeElement)toggle.focus({preventScroll:true});
  alternate.hidden=!hasSecond();
  alternate.dataset.kind=other();
  alternate.setAttribute("aria-label",other()==="reminder"?"Open pending reminder":"Open focus timer");
  $("alternate-glyph").textContent=other()==="reminder"?"":timer==="done"?"✓":"";
  renderClock();
}
function show(value){
  if(!value&&panel.contains(document.activeElement))toggle.focus({preventScroll:true});
  open=value; island.dataset.open=String(open);
  toggle.setAttribute("aria-expanded",String(open));panel.hidden=!open;
  render();
}
function select(kind,focus){
  selected=kind;
  show(true);
  if(focus)toggle.focus({preventScroll:true});
}
function start(){
  if(timer!=="paused")remaining=DURATION;
  timer="running";expires=Date.now()+remaining;
  render();announce("Focus timer started.");
}
function reminderAction(snooze){
  notice=snooze?"snoozed":"none";
  snoozeAt=snooze?Date.now()+SNOOZE:0;
  selected="timer";show(false);
  announce(snooze?"Sample reminder snoozed for five seconds.":"Reminder dismissed.");
}
toggle.addEventListener("click",()=>show(!open));
alternate.addEventListener("click",()=>select(other(),true));
$("reminder").addEventListener("click",()=>{notice="ready";snoozeAt=0;select("reminder",true);announce("Sample reminder: Review the draft.");});
$("day").addEventListener("click",()=>{
  dayStep=0;select("day",true);announce("Sample day, nine A.M. One task to start.");
});
$("timer").addEventListener("click",()=>{selected="timer";if(timer==="idle"||timer==="done")start();select("timer",true);});
primary.addEventListener("click",()=>{
  if(selected==="day"){
    if(dayStep===2){
      selected=notice==="ready"?"reminder":"timer";
      show(false);announce("Sample day ended.");
    } else {
      dayStep++;
      if(dayStep===1){show(false);}
      else render();
      announce(dayStep===1?"Sample clock: 10:30. A task is due soon.":"Sample task completed.");
    }
    return;
  }
  if(selected==="reminder"){reminderAction(true);return;}
  if(timer==="running"){remaining=Math.max(0,expires-Date.now());timer="paused";render();announce(`Focus timer paused. ${Math.ceil(remaining/1000)} seconds left.`);}
  else start();
});
secondary.addEventListener("click",()=>{
  if(selected==="reminder"){reminderAction(false);return;}
  timer="idle";remaining=DURATION;render();primary.focus({preventScroll:true});announce("Focus timer reset.");
});
$("island-frame").addEventListener("keydown",e=>{if(e.key==="Escape"&&open){e.preventDefault();show(false);toggle.focus({preventScroll:true});}});
setInterval(()=>{
  if(timer==="running"){
    remaining=Math.max(0,expires-Date.now());
    if(!remaining){timer="done";render();announce("Focus timer complete.");}
    else renderClock();
  }
  if(snoozeAt&&Date.now()>=snoozeAt){
    snoozeAt=0;notice="ready";
    if(!open&&timer==="idle")selected="reminder";
    render();announce("Sample reminder ready again: Review the draft.");
  }
},180);
render();
$("fallback").hidden=true;
$("island-frame").hidden=false;
$("demo-tools").hidden=false;
$("demo").dataset.enhanced="true";
const platformMedia=matchMedia("(max-width:600px)");
function syncPlatform(){
  const demo=$("demo");
  demo.dataset.platform=demo.dataset.platformChoice&&demo.dataset.platformChoice!=="auto"
    ? demo.dataset.platformChoice : platformMedia.matches?"ios":"mac";
}
platformMedia.addEventListener("change",syncPlatform);
$("demo").addEventListener("enoch-platform",syncPlatform);
syncPlatform();

// Preserve an activity in progress; first-time visitors land on an actionable preview.
for(const link of document.querySelectorAll('a[href="#demo"]'))link.addEventListener("click",event=>{
 if(event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
 event.preventDefault();
 $("demo").scrollIntoView({block:"start"});
 show(true);
 toggle.focus({preventScroll:true});
});
