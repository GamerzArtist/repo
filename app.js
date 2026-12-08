"use strict";
(() => {
  const C = window.NotchCore;
  const $ = id => document.getElementById(id);
  const $$ = sel => [...document.querySelectorAll(sel)];
  const state=C.read(localStorage);
  if(window.notchDesktop){
    document.documentElement.classList.add("desktop");
    if(window.notchDesktop.macOS)document.documentElement.classList.add("macos");
    const link=document.createElement("link"); link.rel="stylesheet";link.href="desktop.css";document.head.append(link);
    document.addEventListener("keydown",e=>{
      if(e.ctrlKey&&e.shiftKey&&e.key.toLowerCase()==="q"){e.preventDefault();window.notchDesktop.quit();}
    });
  }
  const text=(key,value)=>{ if($(key))$(key).textContent=value; };
  const save=()=>{try{localStorage.setItem(C.STORAGE_KEY,JSON.stringify(state));}catch{}};
  const on=(key,event,fn)=>$(key)?.addEventListener(event,fn);
  const chars=[
    ["sprout","Sprout","🌱"],["orbit","Orbit","✦"],["amber","Amber","◆"],
    ["ember","Ember","◈"],["moth","Moth","✿"],["pebble","Pebble","●"]
  ];
  let active="brief", microphone=null, pending=null, micPending=false, micGeneration=0, focusDone=false;
  const fmt=(time,options={hour:"numeric",minute:"2-digit"})=>new Intl.DateTimeFormat(undefined,options).format(time);
  function open(value){
    $("notch").dataset.open=String(value);
    $("notch-toggle").setAttribute("aria-expanded",String(value));
    window.notchDesktop?.resize(value);
    renderCompact();
    if(!value){
      if($("notice").textContent==="Focus complete"){
        text("notice","");$("notice").hidden=true;
      }
      $("notch-toggle").focus({preventScroll:true});
    }
  }
  function view(key){
    active=key;
    $$("[data-view]").forEach(e=>{e.setAttribute("aria-pressed",String(e.dataset.view===key));e.classList.toggle("active",e.dataset.view===key);});
    $$("[data-panel]").forEach(e=>{e.hidden=e.dataset.panel!==key;});
  }
  function button(label, name, fn) {
    const b=document.createElement("button"); b.type="button"; b.textContent=label;
    if(name)b.setAttribute("aria-label",name); b.addEventListener("click",fn);return b;
  }
  function el(tag,value,cls){
    const e=document.createElement(tag);
    if(value!==undefined)e.textContent=value;
    if(cls)e.className=cls;
    return e;
  }
  function fill(key, data, fn, empty){
    const list=$(key);if(!list)return;
    list.replaceChildren(...(data.length?data.map(fn):[el("li",empty,"empty")]));
  }
  function commit(){save();render();}
  function say(message){
    if(!window.speechSynthesis||state.muted)return false;
    const local=window.speechSynthesis.getVoices().find(v=>v.localService&&v.lang.toLowerCase().startsWith("en"));
    if(!local)return false;
    const u=new SpeechSynthesisUtterance(message);u.voice=local;u.volume=state.volume/100;
    window.speechSynthesis.cancel();window.speechSynthesis.speak(u);return true;
  }
  function nextBrief(){
    const tasks=state.tasks.filter(t=>!t.done);
    if(!tasks.length)return "You’re all caught up. No open tasks.";
    const {ordered,overdue,reminders}=C.upcoming(state);
    if(overdue.length) return `${overdue.length} overdue. Start with ${overdue[0].text}. ${reminders.length?"Next reminder: "+reminders[0].text+".":""}`.trim();
    if(ordered[0]?.due) return `${ordered[0].text} is due ${fmt(ordered[0].due,{weekday:"short",hour:"numeric",minute:"2-digit"})}. ${tasks.length} open in total.`;
    return `${tasks.length} open ${tasks.length===1?"task":"tasks"}. ${tasks.map(t=>t.text).join("; ")}.`;
  }
  function renderCompact(now=Date.now()){
    const count=C.unreadReminders(state).length;
    const seconds=state.focusUntil?Math.max(0,Math.ceil((state.focusUntil-now)/1000)):null;
    const active=seconds!==null;
    const formatted=active?`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,"0")}`:"";
    const task=state.taskCues!==false ? C.attentionTask(state,now) : null;
    const taskCue=task ? (task.due<=now?"Overdue":"Due soon") : "";
    const label=active?"Focus":focusDone?"Focus done":count?"Reminder":taskCue||state.name;
    const shown=$("notch").dataset.open!=="true";
    $("notch").dataset.live=active?"focus":focusDone?"focus-done":count?"reminder":task?"task":"idle";
    text("compact-label",label);
    const time=$("compact-time"),badge=$("compact-reminders");
    if(time.textContent!==formatted)time.textContent=formatted;
    const dueTime=$("compact-due"), dueText=task?fmt(task.due):"";
    if(dueTime.textContent!==dueText)dueTime.textContent=dueText;
    dueTime.hidden=!task||active||focusDone||!!count;
    time.hidden=!active;
    badge.hidden=!count;
    if(badge.textContent!==String(count))badge.textContent=String(count);
    // Keep the accessible name stable while seconds tick; time is separately readable.
    const cue=[active?"focus timer":focusDone?"focus complete":"",count?`${count} unread ${count===1?"reminder":"reminders"}`:"",!active&&!focusDone&&!count?taskCue.toLowerCase():""].filter(Boolean).join(", ");
    const name=shown?`Open notch${cue?": "+cue:""}`:"Close notch";
    const toggle=$("notch-toggle");
    if(toggle.getAttribute("aria-label")!==name)toggle.setAttribute("aria-label",name);
    if(shown&&active){if(toggle.getAttribute("aria-describedby")!=="compact-time")toggle.setAttribute("aria-describedby","compact-time");}
    else if(shown&&task&&!focusDone&&!count)toggle.setAttribute("aria-describedby","compact-due");
    else toggle.removeAttribute("aria-describedby");
  }
  function renderReminder(){
    const reminders=C.unreadReminders(state);
    const r=reminders[0];
    $("reminder-alert").hidden=!r;
    text("reminder-alert-text",r?r.text:"");
    text("reminder-alert-count",reminders.length>1?`1 of ${reminders.length} reminders`:"Reminder");
  }
  function handleReminder(action){
    const r=C.unreadReminders(state)[0];
    if(!r||!C.resolveReminder(state,r.id,action))return;
    const hadAlertFocus=$("reminder-alert").contains(document.activeElement);
    commit();
    if(hadAlertFocus&&!C.unreadReminders(state).length) {
      document.querySelector('nav [aria-pressed="true"]')?.focus({preventScroll:true});
    }
  }
  function render(){
    const urgent=state.taskCues!==false ? C.attentionTask(state) : null;
    const openTasks=C.upcoming(state).ordered;
    const hit=state.targets.filter(t=>t.count>=t.goal).length;
    text("task-count",`${openTasks.length} open`);
    text("target-count",`${hit}/${state.targets.length} hit`);
    text("assistant-name",state.name);
    $("compact-setting").checked=state.compactReminders===true;
    $("task-cues-setting").checked=state.taskCues!==false;
    if($("volume"))$("volume").value=state.volume;
    text("volume-label",`${state.volume}%`);
    if($("mute-toggle")){$("mute-toggle").setAttribute("aria-pressed",String(state.muted));text("mute-toggle",state.muted?"Unmute":"Mute");}
    if($("focus-toggle")){$("focus-toggle").setAttribute("aria-pressed",String(!!state.focusUntil));text("focus-toggle",state.focusUntil?"Stop focus":"Start focus");}
    if($("name-input") && document.activeElement!==$("name-input"))$("name-input").value=state.name;
    const briefTasks=urgent ? [urgent,...openTasks.filter(t=>t.id!==urgent.id)] : openTasks;
    fill("brief-list",briefTasks.slice(0,3),t=>{
      const label=el("span",t.text);
      if(t.due)label.title="Due "+fmt(t.due,{weekday:"short",hour:"numeric",minute:"2-digit"});
      const row=el("li");
      const b=button("○","Complete "+t.text,()=>{
        const restore=document.activeElement===b;
        t.done=true;commit();
        if(restore) ($("brief-list").querySelector("button")||$("notch-toggle")).focus({preventScroll:true});
      });
      b.id="_brief_task_"+t.id;
      b.dataset.taskId=t.id;
      if(t===urgent)row.classList.add("brief-priority");
      row.append(b,label);return row;
    },"No open tasks.");
    fill("task-list",state.tasks,t=>{
      const row=el("li",undefined,t.done?"done":"");
      const label=el("label");const box=el("input");box.type="checkbox";box.checked=t.done;
      box.onchange=()=>{t.done=box.checked;commit();$("_task_"+t.id)?.focus();};box.id="_task_"+t.id;
      label.append(box,el("span",t.text));
      row.append(label);
      if(t.due){const due=el("time",fmt(t.due,{weekday:"short",hour:"numeric",minute:"2-digit"}));due.dateTime=new Date(t.due).toISOString();row.append(due);}
      const remove=button("×","Remove "+t.text,()=>{state.tasks=state.tasks.filter(x=>x.id!==t.id);commit();$("task-input")?.focus();});
      remove.id="_remove_task_"+t.id;row.append(remove);
      return row;
    },"No tasks yet.");
    fill("target-list",state.targets,t=>{
      const row=el("li"); const v=el("span",`${t.count} / ${t.goal}`,"count");
      const bar=el("progress");bar.max=t.goal;bar.value=t.count;bar.setAttribute("aria-label",t.label+" progress");
      const detail=el("div",undefined,"target-detail");detail.append(el("span",t.label),v,bar);
      const plus=button("+","Count one "+t.label,()=>{C.increment(t);commit();$(plus.id)?.focus();});plus.id="_plus_"+t.id;
      const minus=button("−","Subtract one "+t.label,()=>{C.increment(t,-1);commit();$(minus.id)?.focus();});minus.id="_minus_"+t.id;
      row.append(detail,minus,plus);return row;
    },"No targets yet.");
    fill("reminder-list",state.reminders,(t,index)=>{
      const row=el("li",undefined,t.fired?"done":"");
      const remove=button("×","Remove "+t.text,()=>{
        const restore=document.activeElement===remove;
        state.reminders=state.reminders.filter(x=>x.id!==t.id);commit();
        if(restore){
          const neighbor=state.reminders[index]||state.reminders[index-1];
          const next=(neighbor && $("_remove_reminder_"+neighbor.id))||$("reminder-input");
          next?.focus();
        }
      });
      remove.id="_remove_reminder_"+t.id;
      row.append(el("span",t.text),el("time",t.fired?"Done":fmt(t.at)),remove);
      return row;
    },"No reminders.");
    const avatar=$("character-list");
    if(avatar)avatar.replaceChildren(...chars.map(([key,label,glyph])=>{
      const b=button("",label,()=>{state.character=key;commit();$(b.id)?.focus();});
      b.id="_character_"+key;b.dataset.character=key;b.setAttribute("aria-pressed",String(key===state.character));
      b.title=label;b.append(el("span",glyph,"character-glyph"));return b;
    }));
    $("notch").dataset.character=state.character;
    text("character-glyph",chars.find(a=>a[0]===state.character)?.[2]??"✦");
    fill("brief-targets",state.targets.slice(0,3),t=>{
      const row=el("li");const detail=el("div",undefined,"target-detail");
      const bar=el("progress");bar.max=t.goal;bar.value=t.count;bar.setAttribute("aria-label",t.label+" progress");
      detail.append(el("span",t.label),el("strong",t.count+"/"+t.goal),bar);row.append(detail);return row;
    },"No targets yet.");
    if($("clear-samples"))$("clear-samples").hidden=!state.tasks.some(t=>t.sample===true);
    renderReminder();
    tick(false);
  }
  function updateBrief(now=Date.now()){
    const openTasks=C.upcoming(state,now).ordered;
    const n=openTasks.length;
    const first=openTasks[0];
    const brief=first?.due ? (first.due<=now?"Start here. Overdue: ":"Up next: ")+first.text
      : n ? `${n} open ${n===1?"task":"tasks"}.` : "You’re all caught up.";
    text("brief-summary",brief);
  }
  function tick(allowEvents=true){
    const now=Date.now(), d=new Date(now), h=d.getHours();
    renderCompact(now);
    if($("notch").dataset.open==="true"&&active==="brief")updateBrief(now);
    text("clock",fmt(d));text("date",fmt(d,{weekday:"long",month:"short",day:"numeric"}));
    text("greeting", h<12?"Good morning.":h<17?"Good afternoon.":"Good evening.");
    if(state.focusUntil){
      const secs=Math.max(0,Math.ceil((state.focusUntil-now)/1000));
      text("focus-state",`${Math.floor(secs/60)}:${String(secs%60).padStart(2,"0")}`);
    } else text("focus-state","Start 25 min");
    if(allowEvents){
      const prior=state.day, focusCompleted=!!state.focusUntil&&state.focusUntil<=now; C.rollover(state,now);const due=C.takeDue(state,now);
      if(focusCompleted&&$("notch").dataset.open!=="true"&&state.compactReminders===true)focusDone=true;
      if(due.length || prior!==state.day) {
        // Auto-refresh must not drop a keyboard user back to the document body.
        const focused=document.activeElement;
        commit();
        if(focused?.id&&!focused.isConnected) $(focused.id)?.focus({preventScroll:true});
      }
      if(due.length) {
        if($("notch").dataset.open!=="true"&&state.compactReminders!==true){open(true);view("brief");}
        if(focusCompleted){text("notice","Focus complete");$("notice")?.removeAttribute("hidden");}
        say(due.join(". "));
      }
    }
  }
  const form=(id,fn)=>on(id,"submit",e=>{e.preventDefault();fn();});
  const addTask=(value)=>{ const val=C.normalize(value); if(!val)return false;
    state.tasks.push({id:C.id(),...C.taskWithDue(val),done:false});return true; };
  const addReminder=(value,at)=>{ const val=C.normalize(value); if(!val||!at)return false;
    state.reminders.push({id:C.id(),text:val,at,fired:false});return true; };
  const result=(message)=>text("command-output",message);
  function ask(action){
    pending=action;
    text("consent-title","Open Spotify?");
    text("consent-detail","Opens the official Spotify player in your browser. No playback starts automatically.");
    $("consent").showModal();
  }
  function command(line, speak=false){
    const cmd=C.parse(line,state.name);let msg;
    switch(cmd.type){
      case "brief":msg=nextBrief();break;
      case "next":{
        const {ordered,overdue}=C.upcoming(state);
        const t=ordered[0];
        msg=t?(overdue.length?"Overdue: ":"Next: ")+t.text+(t.due?" · "+fmt(t.due,{weekday:"short",hour:"numeric",minute:"2-digit"}):""):"No open tasks.";
        break;
      }
      case "next-reminder":{
        const r=C.upcoming(state).reminders[0];
        msg=r?`${r.text} · ${fmt(r.at,{weekday:"short",hour:"numeric",minute:"2-digit"})}`:"No upcoming reminders.";
        break;
      }
      case "progress":{
        const {unfinished}=C.upcoming(state);
        msg=unfinished.length?unfinished.map(t=>`${t.label}: ${t.goal-t.count} to go`).join(" · "):state.targets.length?"You’ve reached all your targets today.":"No targets set.";
        break;
      }
      case "complete":{
        const matches=C.completeMatch(state,cmd.label);
        if(matches.length===1){matches[0].done=true;commit();msg="Done: "+matches[0].text+"."; }
        else if(matches.length>1)msg="Which task? "+matches.slice(0,4).map(t=>t.text).join(" · ");
        else msg="No open task matches that.";
        break;
      }
      case "clock":msg="It’s "+fmt(Date.now())+".";break;
      case "task":addTask(cmd.text);commit();msg="Added: "+cmd.text;break;
      case "inc":{
        const t=C.target(state,cmd.label);
        if(!t){msg="No target called “"+cmd.label+"”.";break;}
        C.increment(t,cmd.count);commit();msg=`${t.label}: ${t.count} of ${t.goal}.`;break;
      }
      case "focus":
        if(state.focusUntil){msg="Focus is already running. Say “stop focus” to end it first.";break;}
        state.focusUntil=Date.now()+cmd.ms;commit();msg="Focus started.";break;
      case "stop-focus":state.focusUntil=null;commit();msg="Focus stopped.";break;
      case "timer":case "remind":
        addReminder(cmd.text,Date.now()+cmd.ms);commit();msg="Set for "+fmt(Date.now()+cmd.ms,{hour:"numeric",minute:"2-digit",second:"2-digit"})+".";break;
      case "volume":
        state.volume=Math.min(100,Math.max(0,cmd.value==="up"?state.volume+10:cmd.value==="down"?state.volume-10:Number(cmd.value)));
        commit();msg="Assistant voice volume: "+state.volume+"%.";break;
      case "mute":state.muted=cmd.muted;commit();msg=cmd.muted?"Assistant voice muted.":"Assistant voice unmuted.";break;
      case "mic-off":stopMic();msg="Microphone off.";break;
      case "consent":ask(cmd.action);msg="Waiting for your approval.";break;
      default:msg="Try “add task review notes”, “what’s left today?”, or “set a timer for 10 minutes”.";
    }
    result(msg);if(speak&&cmd.type!=="consent")say(msg);
  }
  function micText(message, compact="Off"){
    text("voice-status",message);text("control-voice",compact);
  }
  function stopMic(){
    ++micGeneration;micPending=false;
    const current=microphone;microphone=null;
    if(current)try{current.abort();}catch{}
    micText("Mic off");
  }
  async function listen(){
    if(microphone||micPending){stopMic();return;}
    const ctor=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!ctor||!ctor.available){text("voice-status","On-device recognition unavailable. Type a command instead.");view("command");return;}
    const generation=++micGeneration;micPending=true;
    micText("Checking on-device voice…","Checking");
    try{
      const available=await ctor.available({langs:["en-US"],processLocally:true});
      if(generation!==micGeneration)return;
      micPending=false;
      if(available!=="available") {
        micText("No local English voice model. Type a command instead.");view("command");return;
      }
      const r=new ctor();r.processLocally=true;r.lang="en-US";r.continuous=false;microphone=r;
      r.onstart=()=>{if(microphone===r)micText("Listening on this device…","Listening");};
      r.onresult=e=>{if(microphone!==r)return;const line=e.results[0][0].transcript;$("command-input").value=line;command(line,true);};
      r.onerror=()=>{if(microphone===r){micText("Mic unavailable. Type a command instead.");microphone=null;}};
      r.onend=()=>{if(microphone===r){microphone=null;micText("Mic off");}};
      view("command");r.start();
    }catch{if(generation===micGeneration){micPending=false;microphone=null;micText("Mic unavailable. Type a command instead.");view("command");}}
  }
  on("reminder-snooze","click",()=>handleReminder("snooze"));
  on("reminder-dismiss","click",()=>handleReminder("dismiss"));
  on("compact-setting","change",e=>{state.compactReminders=e.target.checked;save();});
  on("task-cues-setting","change",e=>{state.taskCues=e.target.checked;commit();});
  on("notch-toggle","click",()=>{
    const opening=$("notch").dataset.open!=="true";
    const task=opening&&$("notch").dataset.live==="task" ? C.attentionTask(state) : null;
    if(opening&&focusDone){
      focusDone=false;
      view("brief");
    }
    if(task){view("brief");render();}
    open(opening);
    if(task){
      const action=[...$("brief-list").querySelectorAll("button")].find(b=>b.dataset.taskId===task.id);
      action?.focus({preventScroll:true});
    }
  });
  $$("[data-view]").forEach(b=>b.addEventListener("click",()=>view(b.dataset.view)));
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&!$("consent").open&&$("notch").dataset.open==="true")open(false);
  });
  on("desktop","click",e=>{if(e.target===$("desktop")&&$("notch").dataset.open==="true")open(false);});
  form("task-form",()=>{if(addTask($("task-input").value)){$("task-input").value="";commit();}});
  form("target-form",()=>{
    const label=C.normalize($("target-input").value,35);
    const goal=Number($("target-goal").value);
    if(!label||!Number.isInteger(goal)||goal<1||goal>9999)return;
    const existing=state.targets.find(t=>t.label.toLowerCase()===label.toLowerCase());
    if(existing)existing.goal=goal;else state.targets.push({id:C.id(),label,goal,count:0});
    $("target-input").value="";$("target-goal").value="";commit();
  });
  form("reminder-form",()=>{if(addReminder($("reminder-input").value,C.timeToday($("reminder-time").value))){
    $("reminder-input").value="";$("reminder-time").value="";commit();
  }});
  form("command-form",()=>{const value=$("command-input").value;if(C.normalize(value)){command(value);$("command-input").value="";}});
  form("settings-form",()=>{const name=C.normalize($("name-input").value,22);if(name){state.name=name;commit();text("setting-status","Name saved.");}});
  on("clear-samples","click",()=>{
    state.tasks=state.tasks.filter(t=>t.sample!==true);commit();
    text("setting-status","Sample tasks cleared. Your own tasks are still there.");
    $("name-input")?.focus();
  });
  on("voice-toggle","click",listen);
  on("control-mic","click",()=>{if(window.notchDesktop){view("command");$("command-input").focus();}else listen();});
  on("open-music","click",()=>{view("command");command("open Spotify");});
  on("read-brief","click",()=>{
    const brief=nextBrief();text("notice",brief);$("notice")?.removeAttribute("hidden");say(brief);
  });
  on("focus-toggle","click",()=>{state.focusUntil=state.focusUntil?null:Date.now()+25*60000;commit();});
  on("mute-toggle","click",()=>{state.muted=!state.muted;commit();});
  on("volume","input",e=>{state.volume=Number(e.target.value);text("volume-label",`${state.volume}%`);save();});
  on("allow","click",()=>{
    if (pending === "spotify") {
      if(window.notchDesktop)window.notchDesktop.spotify();else window.open("https://open.spotify.com/","_blank","noopener,noreferrer");
      result("Spotify approved and opened in the browser.");
    }
    pending=null;$("consent").close();
  });
  on("deny","click",()=>{pending=null;$("consent").close();result("Cancelled. Nothing opened.");});
  on("consent","cancel",()=>{pending=null;result("Cancelled. Nothing opened.");});
  if(window.notchDesktop){
    // Native desktop sessions deliberately deny recording permissions. Do not
    // offer an unusable mic control or ask for an unavailable permission.
    $("voice-toggle").hidden=true;
    $("control-mic").textContent="Type";
    $("control-mic").setAttribute("aria-label","Type a command");
    micText("Type a command. This desktop app does not access your microphone.","Typed commands");
    if(window.notchDesktop.macOS)$("mac-settings-tip").hidden=false;
  }
  window.notchDesktop?.onShowPanel?.(key=>{
    if($("consent").open){$("deny").focus();return;}
    open(true);view(key);
    const input={brief:"notch-toggle",tasks:"task-input",controls:"focus-toggle",command:"command-input",settings:"name-input"}[key];
    $(input)?.focus({preventScroll:false});
  });
  view(active);render();tick();setInterval(tick,500);
})();
