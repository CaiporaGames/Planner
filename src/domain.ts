export type Frequency = 'weekly'|'fortnightly'|'monthly'|'quarterly'|'yearly'|'once'|'custom';
export type Priority = 'essential'|'high'|'normal'|'low'|'optional';
export type Pricing = {priceUnit?:string; size?:number; sizeUnit?:string};
export type Product = Pricing & {id:string; name:string; category:string; unit:string; quantity:number; estimate:number|null; priority:Priority; tags:string[]; frequency:Frequency; start:string; end:string; weekday:number; day:number; interval:number; archived:boolean};
export type Tag = {id:string; name:string; end:string};
export type Item = Pricing & {actualPriceUnit?:string; actualMeasure?:number|null; buyerId?:string;buyerUid?:string;buyerName?:string;id:string; productId:string; date:string; name:string; category:string; unit:string; planned:number; stock:number; quantity:number; estimate:number|null; price:number|null; store:string; status:'pending'|'bought'|'skipped'; boughtDate:string; priority:Priority};
export type Person = {id:string;name:string;archived:boolean};
export type Goal = {private?:boolean;id:string;name:string;personId:string;target:number;deadline:string;priority:Priority;note:string;archived:boolean};
export type Contribution = {id:string;name:string;goalId:string;amount:number;date:string;note:string};
export type Bill = {id:string;name:string;category:string;amount:number;day:number;start:string;end:string;monthly:boolean;personId:string;archived:boolean};
export type BillPayment = {settled?:boolean;id:string;name:string;billId:string;month:string;category:string;due:string;expected:number;amount:number;date:string;personId:string};
export type Income = {id:string;name:string;personId:string;amount:number;date:string;category:string};
export type State = {incomes?:Income[];people?:Person[];goals?:Goal[];contributions?:Contribution[];bills?:Bill[];billPayments?:BillPayment[];version:1; products:Product[]; items:Item[]; tags:Tag[]; stores:string[]; budget:{weekly:number;monthly:number}; dark:boolean};
export const initial:State={version:1,products:[],items:[],tags:[],stores:[],budget:{weekly:7500,monthly:30000},dark:false};
export const uid=()=>crypto.randomUUID();
export const dateKey=(d:Date)=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export const today=()=>dateKey(new Date());
export const parse=(s:string)=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
export const addDays=(s:string,n:number)=>{const d=parse(s);d.setDate(d.getDate()+n);return dateKey(d)};
export const weekStart=(s:string)=>addDays(s,-((parse(s).getDay()+6)%7));
const dayIndex=(s:string)=>{const d=parse(s);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000};
export const cents=(n:number)=>Math.round(n*100);
export const money=(n:number)=>new Intl.NumberFormat('pt-PT',{style:'currency',currency:'EUR'}).format(n/100);
export const euro=(n:number|null)=>n===null?'':String(n/100);
export const fmt=(s:string)=>parse(s).toLocaleDateString('pt-PT',{day:'numeric',month:'short'});
export const priorities:Record<Priority,string>={essential:'Essencial',high:'Alta',normal:'Normal',low:'Baixa',optional:'Opcional'};
export const priorityHelp:Record<Priority,string>={essential:'Não deve faltar. Nunca é sugerido para adiamento.',high:'Importante. Aparece antes dos produtos normais da categoria.',normal:'Compra habitual.',low:'Pode esperar. Candidato a adiamento se o orçamento estiver apertado.',optional:'Comprar se houver margem. Primeiro candidato a adiamento.'};
export const frequencies:Record<Frequency,string>={weekly:'Semanal',fortnightly:'Quinzenal',monthly:'Mensal',quarterly:'Trimestral',yearly:'Anual',once:'Pontual',custom:'Personalizada'};
export function due(p:Product,s:string):boolean{
 if(p.archived||s<p.start||(p.end&&s>p.end))return false;
 const d=parse(s),a=parse(p.start),delta=dayIndex(s)-dayIndex(p.start);
 if(p.frequency==='once')return s===p.start;
 if(p.frequency==='custom')return delta%Math.max(1,p.interval)===0;
 if(p.frequency==='weekly'||p.frequency==='fortnightly'){
 const first=addDays(p.start,(p.weekday-a.getDay()+7)%7);
 return s>=first&&(dayIndex(s)-dayIndex(first))%(p.frequency==='weekly'?7:14)===0;
 }
 const months=(d.getFullYear()-a.getFullYear())*12+d.getMonth()-a.getMonth();
 const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
 const period=p.frequency==='monthly'?1:p.frequency==='quarterly'?3:12;
 return months%period===0&&d.getDate()===Math.min(p.day,last);
}
export function fromProduct(p:Product,date:string):Item{
 return {id:p.id+'_'+date,productId:p.id,date,name:p.name,category:p.category,unit:p.unit,planned:p.quantity,stock:0,quantity:p.quantity,estimate:p.estimate,priceUnit:p.priceUnit??p.unit,...(p.size?{size:p.size,sizeUnit:p.sizeUnit??'g'}:{}),price:null,store:'',status:'pending',boughtDate:'',priority:p.priority};
}
export function itemsFor(s:State,from:string,to:string):Item[]{
 const map=new Map(s.items.filter(i=>i.date>=from&&i.date<=to).map(i=>[i.id,i]));
 for(let d=from;d<=to;d=addDays(d,1))for(const p of s.products)if(due(p,d)){
  const item=fromProduct(p,d);if(!map.has(item.id))map.set(item.id,item);
 }
 return [...map.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.name.localeCompare(b.name,'pt'));
}
export function saveItem(s:State,item:Item):State{return {...s,items:[...s.items.filter(i=>i.id!==item.id),item]}}
export function setStock(i:Item,stock:number):Item{return {...i,stock,quantity:Math.max(0,i.planned-stock)}}
export const units=['un','dúzia','kg','g','L','mL','embalagem'];
const scale:Record<string,[string,number]>={un:['count',1],'dúzia':['count',12],kg:['mass',1000],g:['mass',1],L:['volume',1000],mL:['volume',1],embalagem:['pack',1]};
export function convert(q:number,from:string,to:string,p:Pricing&{unit:string}):number|null{
 if(from===to)return q;
 const a=scale[from],b=scale[to];if(!a||!b)return null;
 if(a[0]===b[0])return q*a[1]/b[1];
 const base=scale[p.unit],size=scale[p.sizeUnit??''];if(!base||!size||!p.size||p.size<=0)return null;
 if(a[0]===base[0]&&b[0]===size[0])return q*a[1]/base[1]*p.size*size[1]/b[1];
 if(a[0]===size[0]&&b[0]===base[0])return q*a[1]/(p.size*size[1])*base[1]/b[1];
 return null;
}
export function priceUnits(p:Pricing&{unit:string}){return [...new Set([p.unit,...units.filter(u=>convert(1,p.unit,u,p)!==null)])]}
export function cost(price:number|null,q:number,from:string,to:string,p:Pricing&{unit:string}):number|null{
 const amount=convert(q,from,to,p);return price===null||amount===null?null:Math.round(price*amount);
}
export function estimated(i:Item){return cost(i.estimate,i.quantity,i.unit,i.priceUnit??i.unit,i)}
export function actual(i:Item){if(i.status!=='bought'||i.price===null)return 0;return i.actualMeasure!=null?Math.round(i.price*i.actualMeasure):cost(i.price,i.quantity,i.unit,i.actualPriceUnit??i.priceUnit??i.unit,i)??0}
export function comparablePrice(i:Item,to:string):number|null{
 if(i.price===null)return null;
 const from=i.actualPriceUnit??i.priceUnit??i.unit;
 const q=convert(1,to,from,i);return q===null?null:i.price*q;
}
export function planBudget(s:State,now:string){
 const ws=weekStart(now),we=addDays(ws,6),[ms,me]=monthBounds(now);
 const open=(i:Item)=>i.status==='pending'&&i.quantity>0;
 const week=itemsFor(s,ws,we).filter(open);
 const month=itemsFor(s,ms,me).filter(i=>open(i)&&i.date>=ws);
 const future=month.filter(i=>i.date>we);
 const sum=(rows:Item[])=>rows.reduce((n,i)=>n+(estimated(i)??0),0);
 const unknown=(rows:Item[])=>rows.filter(i=>estimated(i)===null).length;
 const weeklyRemaining=s.budget.weekly-spent(s,ws,we),monthlyRemaining=s.budget.monthly-spent(s,ms,me);
 const thisMonth=week.filter(i=>i.date>=ms&&i.date<=me);
 const reserve=sum(future),available=Math.max(0,Math.min(weeklyRemaining,monthlyRemaining-reserve));
 const shortfall=Math.max(0,sum(week)-weeklyRemaining,sum(thisMonth)+reserve-monthlyRemaining);
 let remaining=shortfall;
 const suggestions=week.filter(i=>i.priority==='optional'||i.priority==='low').sort((a,b)=>Object.keys(priorities).indexOf(b.priority)-Object.keys(priorities).indexOf(a.priority)).filter(i=>{const amount=estimated(i)??0;if(remaining<=0||amount<=0)return false;remaining-=amount;return true});
 return {weekCost:sum(week),reserve,monthCost:sum(month),available,shortfall,suggestions,unknown:unknown(month)+unknown(week.filter(i=>i.date<ms||i.date>me)),unpriced:s.items.filter(i=>i.status==='bought'&&i.price===null&&i.boughtDate>=ms&&i.boughtDate<=me).length,crossMonth:we>me||ws<ms};
}
export function spent(s:State,from:string,to:string){return s.items.filter(i=>i.boughtDate>=from&&i.boughtDate<=to).reduce((a,i)=>a+actual(i),0)}
export function monthBounds(s:string){const d=parse(s);return [dateKey(new Date(d.getFullYear(),d.getMonth(),1)),dateKey(new Date(d.getFullYear(),d.getMonth()+1,0))] as const}
export function periodBounds(s:string,period:'month'|'quarter'|'half'|'year'){
 const d=parse(s),n={month:1,quarter:3,half:6,year:12}[period],m=Math.floor(d.getMonth()/n)*n;
 return [dateKey(new Date(d.getFullYear(),m,1)),dateKey(new Date(d.getFullYear(),m+n,0))] as const;
}
export function updateProduct(s:State,p:Product):State{
 // Historical and individually adjusted occurrences remain snapshots.
 return {...s,products:[...s.products.filter(x=>x.id!==p.id),p]};
}
export function isState(x:unknown):x is State{
 if(!x||typeof x!=='object')return false;
 const s=x as State;return s.version===1&&Array.isArray(s.products)&&Array.isArray(s.items)&&Array.isArray(s.tags)&&Array.isArray(s.stores)&&[s.people,s.goals,s.contributions,s.bills,s.billPayments,s.incomes].every(v=>v===undefined||Array.isArray(v))&&!!s.budget&&Number.isFinite(s.budget.weekly)&&s.budget.weekly>=0&&Number.isFinite(s.budget.monthly)&&s.budget.monthly>=0;
}
