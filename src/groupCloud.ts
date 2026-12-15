import {getApp} from 'firebase/app';
import {getFirestore,doc,collection,getDocsFromServer,getDocFromServer,runTransaction,setDoc,deleteDoc,type DocumentReference} from 'firebase/firestore';
import type {User} from 'firebase/auth';
import {initial,type State} from './domain';
import {configured,RevisionChanged} from './cloud';
import {type Group,type Role,type Parts,type Revisions,split,combine,readable,writable,zeroRevisions,changedParts} from './groupModel';
const database=()=>{if(!configured)throw new Error('Configura o Firebase primeiro.');return getFirestore(getApp())};
const groupRef=(id:string)=>doc(database(),'groups',id);
const memberRef=(id:string,uid:string)=>doc(database(),'groups',id,'members',uid);
const partRef=(g:Group,u:User,k:keyof Parts)=>k==='private'?doc(database(),'groups',g.id,'privateGoals',u.uid):doc(database(),'groups',g.id,'modules',k);
export function validId(id:string){return /^[A-Za-z0-9_-]{1,128}$/.test(id)}
export class AccessChanged extends Error{constructor(){super('O acesso ao grupo mudou ou foi removido.');this.name='AccessChanged'}}
export async function access(u:User,id:string):Promise<Group>{
 if(!validId(id))throw new Error('Código de grupo inválido.');
 let role:Role='owner';
 if(id!==u.uid){const m=await getDocFromServer(memberRef(id,u.uid));const r=m.data()?.role;if(!m.exists()||!(r==='member'||r==='shopper'))throw new AccessChanged();role=r}
 const s=await getDocFromServer(groupRef(id));if(!s.exists())throw new Error('Grupo não encontrado.');
 return {id,name:String(s.data().name),role};
}
function checkSize(payload:unknown){if(new TextEncoder().encode(JSON.stringify(payload)).length>700000)throw new Error('Módulo próximo do limite do Firestore. Exporta um backup e migra para documentos menores.')}
export async function createGroup(u:User,name:string,state:State):Promise<Group>{
 const g:Group={id:u.uid,name,role:'owner'},parts=split(state);
 for(const p of Object.values(parts))checkSize(p);
 await runTransaction(database(),async tx=>{
  const root=await tx.get(groupRef(g.id));if(root.exists())throw new Error('Já tens um grupo. Entra utilizando o teu UID como código.');
  tx.set(groupRef(g.id),{name,ownerUid:u.uid,version:1});
  for(const k of readable('owner'))tx.set(partRef(g,u,k),{revision:1,data:parts[k]});
 });
 return g;
}
export async function pullGroup(u:User,g:Group):Promise<{group:Group;state:State;revisions:Revisions}>{
 const live=await access(u,g.id);if(live.role!==g.role)throw new AccessChanged();
 const keys=readable(g.role),snaps=await Promise.all(keys.map(k=>getDocFromServer(partRef(g,u,k))));
 const parts:Partial<Parts>={},revisions=zeroRevisions();
 keys.forEach((k,i)=>{const snap=snaps[i];if(!snap.exists()){if(k==='private')return;throw new Error('Módulo em falta: '+k)}const v=snap.data();if(!Number.isInteger(v.revision)||!v.data)throw new Error('Módulo incompatível: '+k);Object.assign(parts,{[k]:v.data});revisions[k]=v.revision});
 return {group:live,state:combine(parts),revisions};
}
export async function pushGroup(u:User,g:Group,remote:State,state:State,expected:Revisions):Promise<Revisions>{
 const keys=readable(g.role),changed=changedParts(remote,state,g.role),parts=split(state);
 for(const k of changed)checkSize(parts[k]);
 if(!changed.length)return expected;
 return runTransaction(database(),async tx=>{
  const refs=keys.map(k=>partRef(g,u,k)),snaps=await Promise.all(refs.map(r=>tx.get(r)));
  const next={...expected};
  keys.forEach((k,i)=>{if((snaps[i].exists()?snaps[i].data()?.revision:0)!==expected[k])throw new RevisionChanged()});
  for(const k of changed){next[k]++;tx.set(partRef(g,u,k),{revision:next[k],data:parts[k]})}
  return next;
 });
}
export type Member={uid:string;name:string;role:'member'|'shopper'};
export async function listMembers(g:Group):Promise<Member[]>{
 if(g.role!=='owner')throw new Error('Apenas o administrador pode gerir convites.');
 const s=await getDocsFromServer(collection(database(),'groups',g.id,'members'));
 return s.docs.map(d=>({uid:d.id,name:String(d.data().name),role:d.data().role as Member['role']}));
}
export async function grant(g:Group,m:Member){
 if(g.role!=='owner'||!validId(m.uid)||m.uid===g.id||!m.name.trim()||!['member','shopper'].includes(m.role))throw new Error('Convite inválido.');
 await setDoc(memberRef(g.id,m.uid),{name:m.name.trim(),role:m.role});
}
export async function revoke(g:Group,uid:string){if(g.role!=='owner'||!validId(uid))throw new Error('Operação inválida.');await deleteDoc(memberRef(g.id,uid))}
