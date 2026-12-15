import {initial,type State} from './domain';
export type Baseline={uid:string;enabled:boolean;revision:number;base:State;lastSync:string};
export type Choice='local'|'remote';
export type Conflict={key:string;label:string};
function canonical(v:unknown):unknown{
 if(Array.isArray(v))return v.map(canonical);
 if(v!==null&&typeof v==='object')return Object.fromEntries(Object.entries(v).filter(([,x])=>x!==undefined).sort(([a],[b])=>a.localeCompare(b)).map(([k,x])=>[k,canonical(x)]));
 return v;
}
const equal=(a:unknown,b:unknown)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const sortId=<T extends {id:string}>(xs:T[])=>[...xs].sort((a,b)=>a.id.localeCompare(b.id));
export function shared(s:State):State{return {...s,dark:false,incomes:sortId(s.incomes??[]),people:sortId(s.people??[]),goals:sortId(s.goals??[]),contributions:sortId(s.contributions??[]),bills:sortId(s.bills??[]),billPayments:sortId(s.billPayments??[]),products:sortId(s.products),items:sortId(s.items),tags:sortId(s.tags),stores:[...s.stores].sort()}}
export function sameShared(a:State,b:State){return equal(shared(a),shared(b))}
export const newBaseline=(uid:string):Baseline=>({uid,enabled:true,revision:0,base:structuredClone(initial),lastSync:''});
export function mergeState(base:State,local:State,remote:State,choice?:Choice){
 const conflicts:Conflict[]=[];
 function pick<T>(key:string,label:string,b:T,l:T,r:T):T{
  if(equal(l,r))return l;
  if(equal(l,b))return r;
  if(equal(r,b))return l;
  conflicts.push({key,label});return choice==='remote'?r:l;
 }
 function records<T extends {id:string;name:string}>(key:string,label:string,b:T[],l:T[],r:T[]):T[]{
  const bm=new Map(b.map(x=>[x.id,x])),lm=new Map(l.map(x=>[x.id,x])),rm=new Map(r.map(x=>[x.id,x]));
  return [...new Set([...bm.keys(),...lm.keys(),...rm.keys()])].sort().flatMap(id=>{
   const name=lm.get(id)?.name??rm.get(id)?.name??bm.get(id)?.name??id;
   const val=pick(key+':'+id,label+': '+name,bm.get(id),lm.get(id),rm.get(id));
   return val?[val]:[];
  });
 }
 const stores=[...new Set([...base.stores,...local.stores,...remote.stores])].sort().filter(n=>pick('store:'+n,'Mercado: '+n,base.stores.includes(n),local.stores.includes(n),remote.stores.includes(n)));
 const state:State={version:1,dark:local.dark,incomes:records('income','Rendimento',base.incomes??[],local.incomes??[],remote.incomes??[]),people:records('person','Pessoa',base.people??[],local.people??[],remote.people??[]),goals:records('goal','Objetivo',base.goals??[],local.goals??[],remote.goals??[]),contributions:records('contribution','Contribuição',base.contributions??[],local.contributions??[],remote.contributions??[]),bills:records('bill','Despesa',base.bills??[],local.bills??[],remote.bills??[]),billPayments:records('payment','Pagamento',base.billPayments??[],local.billPayments??[],remote.billPayments??[]),products:records('product','Produto',base.products,local.products,remote.products),items:records('item','Compra',base.items,local.items,remote.items),tags:records('tag','Tag',base.tags,local.tags,remote.tags),stores,budget:{weekly:pick('weekly','Limite semanal',base.budget.weekly,local.budget.weekly,remote.budget.weekly),monthly:pick('monthly','Limite mensal',base.budget.monthly,local.budget.monthly,remote.budget.monthly)}};
 return {state,conflicts};
}
