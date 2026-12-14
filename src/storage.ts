import {initial,isState,type State} from './domain';
const KEY='planner-v1';
export function load():State{
 try{const raw=localStorage.getItem(KEY);if(raw){const parsed:unknown=JSON.parse(raw);if(isState(parsed))return parsed}}catch{ /* storage may be unavailable */ }
 return structuredClone(initial);
}
export function persist(s:State){localStorage.setItem(KEY,JSON.stringify(s))}
export function exportData(s:State){const url=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='planner-backup-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
