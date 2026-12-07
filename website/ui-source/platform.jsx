import React,{useState,useSyncExternalStore} from 'react';
import {createRoot} from 'react-dom/client';
import SegmentedControl from './arc/segmented-control/segmented-control';
const choices=[{value:'auto',label:'Auto'},{value:'mac',label:'macOS'},{value:'ios',label:'iOS'}];
const demo=document.getElementById('demo');
const narrow=matchMedia('(max-width:680px)');
const subscribe=fn=>{narrow.addEventListener('change',fn);return ()=>narrow.removeEventListener('change',fn);};
function Platform(){
  const [choice,setChoice]=useState('auto');
  const fullWidth=useSyncExternalStore(subscribe,()=>narrow.matches);
  function update(value){
    setChoice(value);
    demo.dataset.platformChoice=value;
    demo.dispatchEvent(new Event('enoch-platform'));
  }
  return <SegmentedControl options={choices} value={choice} onValueChange={update} label="Platform preview" fullWidth={fullWidth} className="arc-platform-theme" />;
}
if(demo){createRoot(document.getElementById('arc-platform')).render(<Platform/>); document.getElementById('compare')?.removeAttribute('hidden');}
