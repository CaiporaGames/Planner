import {initial,type State,type Product,type Item,type Person,type Tag,type Goal,type Contribution,type Bill,type BillPayment,type Income} from './domain';
import {shared,sameShared} from './syncModel';
export type Role='owner'|'member'|'shopper';
export type Group={id:string;name:string;role:Role};
export type Catalog={products:Product[];tags:Tag[];stores:string[];people:Person[];budget:State['budget']};
export type Shopping={items:Item[]};
export type Finance={goals:Goal[];contributions:Contribution[];bills:Bill[];billPayments:BillPayment[];incomes:Income[]};
export type Private={goals:Goal[];contributions:Contribution[]};
export type Parts={catalog:Catalog;shopping:Shopping;finance:Finance;private:Private};
export type Revisions=Record<keyof Parts,number>;
export const zeroRevisions=():Revisions=>({catalog:0,shopping:0,finance:0,private:0});
export const canFinance=(role:Role)=>role!=='shopper';
export const readable=(role:Role):(keyof Parts)[]=>role==='shopper'?['catalog','shopping']:['catalog','shopping','finance','private'];
export const writable=(role:Role):(keyof Parts)[]=>role==='shopper'?['shopping']:readable(role);
export function split(s:State):Parts{
 const x=shared(s),goals=x.goals??[],contributions=x.contributions??[],privateIds=new Set(goals.filter(g=>g.private).map(g=>g.id)),sharedIds=new Set(goals.filter(g=>!g.private).map(g=>g.id));
 return {catalog:{products:x.products,tags:x.tags,stores:x.stores,people:x.people??[],budget:x.budget},shopping:{items:x.items},finance:{goals:goals.filter(g=>!g.private),contributions:contributions.filter(c=>sharedIds.has(c.goalId)),bills:x.bills??[],billPayments:x.billPayments??[],incomes:x.incomes??[]},private:{goals:goals.filter(g=>g.private),contributions:contributions.filter(c=>privateIds.has(c.goalId))}};
}
export function combine(parts:Partial<Parts>):State{
 const empty=split(initial),c=parts.catalog??empty.catalog,s=parts.shopping??empty.shopping,f=parts.finance??empty.finance,p=parts.private??empty.private;
 return {...initial,...c,...s,...f,goals:[...f.goals.map(g=>({...g,private:false})),...p.goals.map(g=>({...g,private:true}))],contributions:[...f.contributions,...p.contributions]};
}
export function visibleState(s:State,role:Role):State{
 const p=split(s);return {...combine(role==='shopper'?{catalog:p.catalog,shopping:p.shopping}:p),dark:s.dark};
}
export function restrictEdit(before:State,after:State,role:Role):State{
 if(role!=='shopper')return after;
 return {...before,items:after.items,dark:after.dark};
}
export function normalizeGroup(s:State):State{return combine(split(s))}
export function changedParts(before:State,after:State,role:Role){
 const a=split(normalizeGroup(before)),b=split(normalizeGroup(after));
 return writable(role).filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k]));
}
export function sameGroup(a:State,b:State){return sameShared(normalizeGroup(a),normalizeGroup(b))}
