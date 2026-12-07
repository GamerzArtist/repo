"use strict";
(function (global) {
  const STORAGE_KEY = "notch-study-v1";
  const id = () => global.crypto.randomUUID();
  const dateKey = (time = Date.now()) => {
    const d = new Date(time);
    return [d.getFullYear(), d.getMonth()+1, d.getDate()].join("-");
  };
  const normalize = (s, n = 120) => String(s ?? "").trim().replace(/\s+/g, " ").slice(0,n);
  const initial = (now) => ({name:"Enoch", character:"sprout", tasks:[
    {id:id(), text:"Finish the pricing page", done:false, sample:true},
    {id:id(), text:"Review this week’s notes", done:false, sample:true},
    {id:id(), text:"Book the dentist", done:false, sample:true}
  ], targets:[{id:id(), label:"Outreach", goal:30, count:12},{id:id(),label:"Tasks",goal:3,count:2},{id:id(),label:"Stand breaks",goal:5,count:3}],
    reminders:[], focusUntil:null, volume:62, muted:false, day:dateKey(now)});
  function rollover(s, now) {
    if (s.day !== dateKey(now)) {s.day=dateKey(now); for(const t of s.targets)t.count=0;}
    return s;
  }
  function read(storage, now = Date.now()) {
    try {
      const s=JSON.parse(storage.getItem(STORAGE_KEY));
      if(s && typeof s.name==="string" && [s.tasks,s.targets,s.reminders].every(Array.isArray)) return rollover(s,now);
    } catch {}
    return initial(now);
  }
  function target(s, name){
    const key=normalize(name).toLowerCase();
    return s.targets.find(t=>t.label.toLowerCase()===key)
      || (key==="replies"?s.targets.find(t=>t.label.toLowerCase()==="outreach"):null);
  }
  function increment(t, change = 1) {t.count=Math.max(0,Math.min(999999,t.count+change));return t.count;}
  function timeValue(num, unit){
    const scale = unit.startsWith("hour")?3600000:unit.startsWith("sec")?1000:60000;
    return Math.min(86400000, Number(num)*scale);
  }
  function timeToday(hhmm, now=Date.now()) {
    const m=/^(\d{2}):(\d{2})$/.exec(hhmm);
    if(!m || +m[1]>23 || +m[2]>59) return null;
    const d=new Date(now);d.setHours(+m[1],+m[2],0,0);
    if(d.getTime()<=now)d.setDate(d.getDate()+1);
    return d.getTime();
  }
  function taskWithDue(value, now = Date.now()) {
    const raw=normalize(value);
    const m=/^(.+?)\s+(?:(today|tomorrow)(?:\s+at\s+(\d{1,2}:\d{2}))?|due\s+(\d{4}-\d{2}-\d{2})(?:\s+at\s+(\d{1,2}:\d{2}))?)$/i.exec(raw);
    if(!m) return {text:raw, due:null};
    const d=new Date(now);
    if(m[4]){
      const [y,month,day]=m[4].split("-").map(Number);
      d.setFullYear(y,month-1,day);
      if(d.getFullYear()!==y||d.getMonth()!==month-1||d.getDate()!==day)return {text:raw,due:null};
    } else if(m[2].toLowerCase()==="tomorrow")d.setDate(d.getDate()+1);
    const clock=(m[3]||m[5])?.split(":").map(Number);
    if(clock&&(clock[0]>23||clock[1]>59))return {text:raw,due:null};
    d.setHours(clock?.[0]??23,clock?.[1]??59,clock?0:59,0);
    return {text:m[1],due:d.getTime()};
  }
  function upcoming(s, now=Date.now()) {
    const open=s.tasks.filter(t=>!t.done);
    const ordered=open.slice().sort((a,b)=>(a.due??Infinity)-(b.due??Infinity));
    const reminders=s.reminders.filter(r=>!r.fired&&r.at>now).slice().sort((a,b)=>a.at-b.at);
    const unfinished=s.targets.filter(t=>t.count<t.goal);
    return {ordered,reminders,unfinished,overdue:ordered.filter(t=>Number.isFinite(t.due)&&t.due<now)};
  }
  function attentionTask(s, now=Date.now()) {
    return s.tasks.reduce((best,t)=>{
      if(t.done || t.sample || !Number.isFinite(t.due) || t.due-now>30*60*1000)return best;
      return !best || t.due<best.due ? t : best;
    },null);
  }
  function completeMatch(s, label) {
    const key=normalize(label).toLowerCase();
    if(!key)return [];
    const open=s.tasks.filter(t=>!t.done);
    const exact=open.filter(t=>t.text.toLowerCase()===key);
    return exact.length?exact:open.filter(t=>t.text.toLowerCase().includes(key));
  }
  function parse(line, name="Enoch") {
    let raw = normalize(line, 200), q=raw.toLowerCase();
    const prefix="hey "+name.toLowerCase();
    if(q===prefix || q.startsWith(prefix+" ") || q.startsWith(prefix+",")) {raw=raw.slice(prefix.length).replace(/^[ ,]+/,"");q=raw.toLowerCase();}
    const nums={"one":1,"two":2,"three":3,"five":5,"ten":10,"fifteen":15,"twenty":20,"twenty five":25,"thirty":30,"sixty":60,"an":1,"a":1};
    const number=v=>nums[v]??Number(v);
    let m;
    if (/^(what should i (do|work on)( next)?|what('?s| is) next|next task|prioritise my day)\??$/.test(q)) return {type:"next"};
    if (/^(when is my next reminder|what('?s| is) my next reminder|next reminder)\??$/.test(q)) return {type:"next-reminder"};
    if (/^(how am i doing|target progress|what targets are left)\??$/.test(q)) return {type:"progress"};
    if ((m=/^(?:finish|complete|mark done)\s+(.+)$/.exec(q))) return {type:"complete",label:m[1]};
    if (/^(what('?s| is) left( today)?|morning brief|what is on today)\??$/.test(q)) return {type:"brief"};
    if (/^(what('?s| is) the time|time)\??$/.test(q)) return {type:"clock"};
    if (/^(turn off voice wake|turn off mic|mic off)$/.test(q)) return {type:"mic-off"};
    if ((m=/^add(?: a)? task[ :]+(.+)$/.exec(raw.toLowerCase()))) return {type:"task", text:normalize(raw.slice(raw.length-m[1].length))};
    if ((m=/^(?:plus|count|increment)\s+(\d+|one|two|three|five)\s+(.+)$/.exec(q))) return {type:"inc", count:number(m[1]), label:m[2]};
    if ((m=/^(?:set(?: a)? timer(?: for)?|start focus(?: for)?)\s+([\w ]+?)\s+(seconds?|minutes?|hours?)\b\s*$/.exec(q))) {
      const ms=timeValue(number(m[1]),m[2]); if(ms>0) return q.startsWith("start focus")?{type:"focus",ms}:{type:"timer",ms,text:"Timer finished"};
    }
    if (/^(stop|cancel|end) focus$/.test(q)) return {type:"stop-focus"};
    if ((m=/^remind me in\s+([\w ]+?)\s+(seconds?|minutes?|hours?)\s+to\s+(.+)$/.exec(q))) {
      const ms=timeValue(number(m[1]),m[2]); if(ms>0) return {type:"remind",ms,text:normalize(raw.slice(raw.length-m[3].length))};
    }
    if (["open spotify","put something on","play music"].includes(q)) return {type:"consent",action:"spotify"};
    if ((m=/^volume\s+(up|down|\d{1,3})$/.exec(q))) return {type:"volume",value:m[1]};
    if (q==="mute" || q==="unmute") return {type:"mute",muted:q==="mute"};
    return {type:"unknown"};
  }
  function takeDue(s, now=Date.now()){
    const due=[];
    if (s.focusUntil&&s.focusUntil<=now) {s.focusUntil=null;due.push("Focus complete");}
    for(const r of s.reminders){if(!r.fired && r.at<=now){r.fired=true;r.seen=false;due.push(r.text);}}
    return due;
  }
  // Older completed reminders don't become new notifications after an upgrade.
  function unreadReminders(s){
    return s.reminders.filter(r=>r.fired&&r.seen===false).sort((a,b)=>a.at-b.at);
  }
  function resolveReminder(s, id, action, now=Date.now()){
    const r=unreadReminders(s).find(reminder=>reminder.id===id);
    if(!r || (action!=="dismiss" && action!=="snooze"))return false;
    r.seen=true;
    if(action==="snooze"){r.fired=false;r.at=now+5*60*1000;}
    return true;
  }
  const core={STORAGE_KEY,id,dateKey,normalize,initial,rollover,read,target,increment,timeToday,parse,takeDue,taskWithDue,upcoming,attentionTask,completeMatch,unreadReminders,resolveReminder};
  if(typeof module==="object"&&module.exports) module.exports=core; else global.NotchCore=core;
})(globalThis);
