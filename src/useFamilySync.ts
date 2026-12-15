import {useCallback,useEffect,useRef,useState,type SetStateAction} from 'react';
import type {User} from 'firebase/auth';
import {initial,isState,type State} from './domain';
import {loadSession,persistSession} from './storage';
import {mergeState,type Choice,type Conflict} from './syncModel';
import {sameGroup,restrictEdit,visibleState,zeroRevisions,type Group,type Revisions} from './groupModel';
import * as cloud from './cloud';
import * as gc from './groupCloud';
export type Status='local'|'ready'|'pending'|'syncing'|'synced'|'offline'|'conflict'|'error'|'paused';
export const statusLabels:Record<Status,string>={local:'Modo local',ready:'Escolher grupo',pending:'Alterações por enviar',syncing:'A sincronizar…',synced:'Sincronizado',offline:'Offline · guardado localmente',conflict:'Conflito · revisão necessária',error:'Sincronização interrompida',paused:'Sincronização em pausa'};
type Cache={group:Group;state:State;base:State;revisions:Revisions;lastSync:string;enabled:boolean};
type Issue={remote:State;revisions:Revisions;conflicts:Conflict[];reset:boolean};
const key=(u:string,g:string)=>'planner-group-v1:'+u+':'+g;
const selection=(u:string)=>'planner-group-selected:'+u;
function readCache(u:string,g:Group):Cache|null{
 try{const x=JSON.parse(localStorage.getItem(key(u,g.id))??'null');if(x&&x.group?.id===g.id&&x.group.role===g.role&&isState(x.state)&&isState(x.base)&&['catalog','shopping','finance','private'].every(k=>Number.isInteger(x.revisions?.[k])&&x.revisions[k]>=0))return {...x,group:g,state:visibleState(x.state,g.role),base:visibleState(x.base,g.role)}}catch{/* unavailable */}return null;
}
export function useFamilySync(){
 const [local,setLocal]=useState(()=>loadSession().state),localRef=useRef(local);
 const [cache,setCache]=useState<Cache|null>(null),current=useRef<Cache|null>(null);
 const [user,setUser]=useState<User|null>(null),account=useRef<User|null>(null);
 const [status,setStatus]=useState<Status>('local'),[error,setError]=useState(''),[authBusy,setAuthBusy]=useState(false),[issue,setIssue]=useState<Issue|null>(null),blocked=useRef<Issue|null>(null);
 const generation=useRef(0),running=useRef(false),saved=useRef(true);
 const clearIssue=()=>{blocked.current=null;setIssue(null)};
 const detach=useCallback(()=>{generation.current++;current.current=null;setCache(null);blocked.current=null;setIssue(null);saved.current=true},[]);
 const commit=useCallback((c:Cache,u:User)=>{
  current.current=c;setCache(c);
  try{localStorage.setItem(key(u.uid,c.group.id),JSON.stringify(c));saved.current=true;return true}catch{saved.current=false;setError('Armazenamento local cheio. Exporta um backup antes de continuar.');setStatus('error');return false}
 },[]);
 const attach=useCallback(async(u:User,id:string)=>{
  const token=++generation.current;current.current=null;setCache(null);clearIssue();setStatus('syncing');
  const g=await gc.access(u,id);const remote=await gc.pullGroup(u,g);
  if(token!==generation.current||account.current?.uid!==u.uid)return;
  const cached=readCache(u.uid,g);
  const c:Cache=cached??{group:g,state:remote.state,base:remote.state,revisions:remote.revisions,lastSync:new Date().toISOString(),enabled:true};
  if(commit(c,u)){try{localStorage.setItem(selection(u.uid),g.id)}catch{/* optional */}setStatus(c.enabled?'pending':'paused')}
 },[commit]);
 useEffect(()=>cloud.observe(u=>{
  detach();account.current=u;setUser(u);setError('');setStatus(u?'ready':'local');
  if(u){let id='';try{id=localStorage.getItem(selection(u.uid))??''}catch{/* optional */}
   if(id)void attach(u,id).catch(e=>{if(account.current?.uid===u.uid){setError(e instanceof Error?e.message:String(e));setStatus('error')}})
  }
 }),[attach,detach]);
 const setS=useCallback((action:SetStateAction<State>)=>{
  const c=current.current,u=account.current;
  if(c&&u){const raw=typeof action==='function'?action(c.state):action;const next=restrictEdit(c.state,raw,c.group.role);if(commit({...c,state:next},u)&&c.enabled&&!blocked.current&&!sameGroup(c.state,next))setStatus(navigator.onLine?'pending':'offline');return}
  const next=typeof action==='function'?action(localRef.current):action;localRef.current=next;setLocal(next);
  try{persistSession({state:next,sync:null})}catch{setError('Não foi possível guardar os dados locais. Exporta um backup.');setStatus('error')}
 },[commit]);
 const run=useCallback(async()=>{
  const c=current.current,u=account.current;
  if(!c?.enabled||!u||running.current||blocked.current||!saved.current)return;
  if(!navigator.onLine){setStatus('offline');return}
  const token=generation.current,valid=()=>token===generation.current&&account.current?.uid===u.uid&&current.current?.enabled;
  running.current=true;setStatus('syncing');
  try{
   const r=await gc.pullGroup(u,c.group);if(!valid())return;
   const now=current.current!;
   const reset=Object.keys(now.revisions).some(k=>r.revisions[k as keyof Revisions]<now.revisions[k as keyof Revisions]);
   const merged=mergeState(now.base,now.state,r.state);
   if(reset||merged.conflicts.length){const problem={remote:r.state,revisions:r.revisions,reset,conflicts:reset?[{key:'reset',label:'Um módulo remoto foi restaurado.'}]:merged.conflicts};blocked.current=problem;setIssue(problem);setStatus('conflict');return}
   const state=sameGroup(now.state,merged.state)?now.state:visibleState(merged.state,c.group.role);
   if(!commit({...now,state,base:r.state,revisions:r.revisions},u))return;
   const revisions=await gc.pushGroup(u,c.group,r.state,state,r.revisions);if(!valid())return;
   const latest=current.current!;
   if(commit({...latest,base:state,revisions,lastSync:new Date().toISOString()},u)){setStatus(sameGroup(latest.state,state)?'synced':'pending');setError('')}
  }catch(e){if(!valid())return;if(e instanceof cloud.RevisionChanged){setStatus('pending');return}
   const code=(e as {code?:string})?.code;
   if(e instanceof gc.AccessChanged||code==='permission-denied'){detach();try{localStorage.removeItem(selection(u.uid))}catch{/* optional */}setError('Acesso alterado ou negado. Entra novamente no grupo para verificar a tua permissão.');setStatus('error');return}
   setError(e instanceof Error?e.message:String(e));setStatus(navigator.onLine?'error':'offline')
  }finally{running.current=false}
 },[commit,detach]);
 useEffect(()=>{if(!cache?.enabled)return;const id=window.setTimeout(()=>void run(),750);return()=>window.clearTimeout(id)},[cache?.state,cache?.enabled,cache?.group.id,run]);
 useEffect(()=>{const wake=()=>{if(document.visibilityState==='visible')void run()};const offline=()=>{if(current.current?.enabled&&!blocked.current)setStatus('offline')};const id=window.setInterval(wake,15000);window.addEventListener('online',wake);window.addEventListener('offline',offline);window.addEventListener('focus',wake);document.addEventListener('visibilitychange',wake);return()=>{window.clearInterval(id);window.removeEventListener('online',wake);window.removeEventListener('offline',offline);window.removeEventListener('focus',wake);document.removeEventListener('visibilitychange',wake)}},[run]);
 const action=async(fn:()=>Promise<unknown>)=>{setAuthBusy(true);setError('');try{await fn()}catch(e){setError(e instanceof Error?e.message:String(e));setStatus('error')}finally{setAuthBusy(false)}};
 const join=(id:string)=>action(async()=>{const u=account.current;if(!u)throw Error('Autoriza a conta Google.');if(current.current&&!confirm('Mudar de grupo? Os dados por enviar ficam guardados neste navegador.'))return;await attach(u,id.trim())});
 const create=(name:string,include:boolean)=>action(async()=>{const u=account.current;if(!u)throw Error('Autoriza a conta Google.');if(!name.trim()||name.trim().length>100)throw Error('Nome do grupo inválido.');if(include&&!confirm('Copiar dados locais para o novo grupo? Objetivos não marcados como privados, contas e rendimentos ficarão visíveis aos membros familiares.'))return;const g=await gc.createGroup(u,name.trim(),include?localRef.current:initial);if(account.current?.uid===u.uid)await attach(u,g.id)});
 const leave=()=>{const u=account.current;if(current.current&&!confirm('Voltar ao modo local? Os dados por enviar permanecem neste navegador.'))return;detach();if(u)try{localStorage.removeItem(selection(u.uid))}catch{/* optional */}setStatus(u?'ready':'local')};
 const pause=()=>{const c=current.current,u=account.current;if(!c||!u)return;generation.current++;clearIssue();commit({...c,enabled:false},u);setStatus('paused')};
 const enable=()=>{const c=current.current,u=account.current;if(!c||!u)return;generation.current++;clearIssue();if(commit({...c,enabled:true},u))setStatus('pending')};
 const resolve=(choice:Choice)=>{const c=current.current,u=account.current,p=blocked.current;if(!c||!u||!p)return;if(!confirm('Aplicar a versão escolhida aos registos em conflito?'))return;const next=p.reset?(choice==='local'?c.state:p.remote):mergeState(c.base,c.state,p.remote,choice).state;clearIssue();if(commit({...c,state:visibleState(next,c.group.role),base:p.remote,revisions:p.revisions},u)){setStatus('pending');void run()}};
 return {s:cache?.state??local,setS,user,group:cache?.group??null,status,error,issue,authBusy,enabled:cache?.enabled??false,lastSync:cache?.lastSync??'',run,join,create,leave,pause,enable,resolve,connect:()=>action(cloud.connect),disconnect:()=>action(async()=>{if(current.current&&!confirm('Desligar a conta? Os dados por enviar ficam guardados localmente.'))return;detach();await cloud.disconnect()})};
}
export type FamilySync=ReturnType<typeof useFamilySync>;
