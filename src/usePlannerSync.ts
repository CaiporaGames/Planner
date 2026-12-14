import {useCallback,useEffect,useRef,useState,type SetStateAction} from 'react';
import type {User} from 'firebase/auth';
import {initial,type State} from './domain';
import {loadSession,persistSession,type Session} from './storage';
import {mergeState,newBaseline,sameShared,shared,type Choice,type Conflict} from './syncModel';
import * as cloud from './cloud';
type Status='local'|'ready'|'pending'|'syncing'|'synced'|'offline'|'conflict'|'error'|'paused';
type Issue={remote:State;revision:number;conflicts:Conflict[];reset:boolean};
export const statusLabels:Record<Status,string>={local:'Modo local',ready:'Por ativar',pending:'Alterações por enviar',syncing:'A sincronizar…',synced:'Sincronizado',offline:'Offline · guardado localmente',conflict:'Conflito · revisão necessária',error:'Sincronização interrompida',paused:'Sincronização em pausa'};
export function usePlannerSync(){
 const [session,setSession]=useState<Session>(loadSession),current=useRef(session);
 const [user,setUser]=useState<User|null>(null),account=useRef<User|null>(null);
 const [status,setStatus]=useState<Status>('local'),[issue,setIssue]=useState<Issue|null>(null),blocked=useRef<Issue|null>(null);
 const [error,setError]=useState(''),[authBusy,setAuthBusy]=useState(false);
 const running=useRef(false),generation=useRef(0),saved=useRef(true);
 const commit=useCallback((next:Session)=>{
  current.current=next;setSession(next);
  try{persistSession(next);saved.current=true;return true}catch{saved.current=false;setError('Não foi possível guardar no navegador. Exporta um backup e liberta espaço.');setStatus('error');return false}
 },[]);
 const setS=useCallback((action:SetStateAction<State>)=>{
  const prev=current.current,next=typeof action==='function'?action(prev.state):action;
  if(next===prev.state)return;
  if(commit({...prev,state:next})&&prev.sync?.enabled&&prev.sync.uid===account.current?.uid&&!sameShared(prev.state,next)&&!blocked.current)setStatus(navigator.onLine?'pending':'offline');
 },[commit]);
 const clearIssue=useCallback(()=>{blocked.current=null;setIssue(null)},[]);
 useEffect(()=>cloud.observe(u=>{
  generation.current++;account.current=u;setUser(u);clearIssue();setError('');
  const m=current.current.sync;
  setStatus(!u?'local':m?.uid===u.uid?(m.enabled?'pending':'paused'):'ready');
 }),[clearIssue]);
 const run=useCallback(async()=>{
  const u=account.current,m=current.current.sync;
  if(!u||!m?.enabled||m.uid!==u.uid||running.current||blocked.current)return;
  if(!saved.current){setStatus('error');return}
  if(!navigator.onLine){setStatus('offline');return}
  const token=generation.current;const valid=()=>token===generation.current&&account.current?.uid===u.uid&&current.current.sync?.enabled;
  running.current=true;setStatus('syncing');
  try{
   const result=await cloud.pull(u);if(!valid())return;
   const remote=result?.state??structuredClone(initial),revision=result?.revision??0;
   const now=current.current,meta=now.sync!;
   const reset=revision<meta.revision;
   const merged=mergeState(meta.base,now.state,remote);
   if(reset||merged.conflicts.length){
    const conflict={remote,revision,reset,conflicts:reset?[{key:'reset',label:'A versão remota desapareceu ou foi restaurada.'}]:merged.conflicts};
    blocked.current=conflict;setIssue(conflict);setStatus('conflict');return;
   }
   const nextMeta={...meta,base:shared(remote),revision};
   const mergedState=sameShared(now.state,merged.state)?now.state:merged.state;
   if(!commit({state:mergedState,sync:nextMeta}))return;
   if(!sameShared(merged.state,remote)){
    const payload=shared(merged.state);
    const nextRevision=await cloud.push(u,payload,revision);if(!valid())return;
    const latest=current.current;
    if(!commit({...latest,sync:{...nextMeta,base:payload,revision:nextRevision,lastSync:new Date().toISOString()}}))return;
    setStatus(sameShared(latest.state,payload)?'synced':'pending');
   }else{
    const latest=current.current;
    if(!commit({...latest,sync:{...nextMeta,lastSync:new Date().toISOString()}}))return;
    setStatus(sameShared(latest.state,remote)?'synced':'pending');
   }
   setError('');
  }catch(e){if(!valid())return; if(e instanceof cloud.RevisionChanged){setStatus('pending');return}setError(e instanceof Error?e.message:String(e));setStatus(navigator.onLine?'error':'offline')}
  finally{running.current=false}
 },[commit]);
 // Debounce writes, poll only while visible, and retry after reconnection.
 useEffect(()=>{
  if(!user||!session.sync?.enabled||session.sync.uid!==user.uid)return;
  const timer=window.setTimeout(()=>void run(),750);
  return ()=>window.clearTimeout(timer);
 },[user,session.state,session.sync?.enabled,session.sync?.uid,run]);
 useEffect(()=>{
  if(!user)return;
  const wake=()=>{if(document.visibilityState==='visible')void run()};
  const offline=()=>{if(current.current.sync?.enabled&&!blocked.current)setStatus('offline')};
  const timer=window.setInterval(wake,15000);
  window.addEventListener('online',wake);window.addEventListener('offline',offline);window.addEventListener('focus',wake);document.addEventListener('visibilitychange',wake);
  return ()=>{window.clearInterval(timer);window.removeEventListener('online',wake);window.removeEventListener('offline',offline);window.removeEventListener('focus',wake);document.removeEventListener('visibilitychange',wake)};
 },[user,run]);
 const enable=()=>{
  const u=account.current;if(!u)return;
  const prev=current.current;
  if(prev.sync?.uid!==u.uid&&!confirm('Ativar a sincronização com esta conta? Os dados locais e remotos distintos serão combinados; conflitos serão apresentados para revisão. Exporta um backup antes se necessário.'))return;
  generation.current++;clearIssue();setError('');
  if(commit({...prev,sync:prev.sync?.uid===u.uid?{...prev.sync,enabled:true}:newBaseline(u.uid)}))setStatus('pending');
 };
 const pause=()=>{generation.current++;clearIssue();const prev=current.current;if(prev.sync)commit({...prev,sync:{...prev.sync,enabled:false}});setStatus('paused')};
 const resolve=(choice:Choice)=>{
  const problem=blocked.current,prev=current.current;if(!problem||!prev.sync)return;
  if(!confirm('Aplicar a versão '+(choice==='local'?'deste dispositivo':'da nuvem')+' aos registos em conflito? Exporta as duas versões antes se necessário.'))return;
  const result=problem.reset?(choice==='local'?prev.state:{...problem.remote,dark:prev.state.dark}):mergeState(prev.sync.base,prev.state,problem.remote,choice).state;
  clearIssue();
  if(commit({state:result,sync:{...prev.sync,revision:problem.revision,base:shared(problem.remote)}})){setStatus('pending');void run()}
 };
 const authAction=async(action:()=>Promise<unknown>)=>{setAuthBusy(true);setError('');try{await action()}catch(e){setError(e instanceof Error?e.message:String(e));setStatus('error')}finally{setAuthBusy(false)}};
 return {s:session.state,setS,user,status,issue,error,authBusy,enabled:!!user&&session.sync?.uid===user.uid&&session.sync.enabled,lastSync:session.sync?.uid===user?.uid?session.sync?.lastSync??'':'',enable,pause,resolve,run,connect:()=>authAction(cloud.connect),disconnect:()=>authAction(cloud.disconnect)};
}
