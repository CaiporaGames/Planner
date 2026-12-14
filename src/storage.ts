import {initial,isState,type State} from './domain';
import type {Baseline} from './syncModel';
const KEY='planner-v1';
export type Session={state:State;sync:Baseline|null};
export function loadSession():Session{
 try{const raw=localStorage.getItem(KEY);if(raw){const parsed=JSON.parse(raw);
 if(isState(parsed)){const { _sync,...state }=parsed as State&{_sync?:Baseline};
 const sync=_sync&&typeof _sync.uid==='string'&&typeof _sync.enabled==='boolean'&&Number.isInteger(_sync.revision)&&_sync.revision>=0&&isState(_sync.base)?_sync:null;
 return {state,sync}}}}catch{/* storage unavailable */}
 return {state:structuredClone(initial),sync:null};
}
export function load():State{return loadSession().state}
export function persistSession(session:Session){localStorage.setItem(KEY,JSON.stringify({...session.state,_sync:session.sync}))}
export function persist(s:State){persistSession({state:s,sync:loadSession().sync})}
export function exportData(s:State,label='backup'){const url=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='planner-'+label+'-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
