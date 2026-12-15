import {type State,type Bill,type BillPayment,type Goal,monthBounds,parse,dateKey,spent,actual,today} from './domain';
export const monthKey=(s:string)=>s.slice(0,7);
export const categories=['Habitação','Internet e telecomunicações','Água, luz e gás','Carro e transportes','Educação','Saúde','Seguros','Subscrições','Lazer','Impostos','Outros'];
export const upsert=<T extends {id:string}>(xs:T[]|undefined,x:T):T[]=>[...(xs??[]).filter(y=>y.id!==x.id),x];
export function goalSaved(s:State,id:string){return (s.contributions??[]).filter(c=>c.goalId===id).reduce((a,c)=>a+c.amount,0)}
export function goalMonthly(s:State,g:Goal,now=today()){
 if(!g.deadline)return null;
 const n=parse(now),d=parse(g.deadline);
 const months=Math.max(1,(d.getFullYear()-n.getFullYear())*12+d.getMonth()-n.getMonth()+1);
 return Math.ceil(Math.max(0,g.target-goalSaved(s,g.id))/months);
}
export function billRows(s:State,month:string):BillPayment[]{
 const [start,end]=monthBounds(month+'-01');
 const rows=new Map((s.billPayments??[]).filter(x=>x.month===month).map(x=>[x.id,x]));
 for(const b of s.bills??[]){
  if(b.archived||month<monthKey(b.start)||(b.end&&month>monthKey(b.end))||(!b.monthly&&month!==monthKey(b.start)))continue;
  const id=b.id+'_'+month;
  if(rows.has(id))continue;
  const due=month+'-'+String(Math.min(b.day,parse(end).getDate())).padStart(2,'0');
  if(due<b.start||(b.end&&due>b.end))continue;
  rows.set(id,{id,name:b.name,billId:b.id,month,category:b.category,due,expected:b.amount,amount:0,date:'',personId:b.personId});
 }
 return [...rows.values()].sort((a,b)=>a.due.localeCompare(b.due)||a.name.localeCompare(b.name));
}
export function billSettled(r:BillPayment){return r.settled??(r.amount>=r.expected)}
export function billRemaining(r:BillPayment){return billSettled(r)?0:Math.max(0,r.expected-r.amount)}
export function financeMonth(s:State,month:string){
 const [a,b]=monthBounds(month+'-01'),rows=billRows(s,month);
 const market=spent(s,a,b);
 const paidBills=(s.billPayments??[]).filter(p=>p.date>=a&&p.date<=b&&p.amount>0);
 const total=paidBills.reduce((n,p)=>n+p.amount,market);
 const byCategory:Record<string,number>={Mercado:market};
 for(const p of paidBills)byCategory[p.category]=(byCategory[p.category]??0)+p.amount;
 return {rows,market,total,paidDue:rows.reduce((n,r)=>n+r.amount,0),expected:rows.reduce((n,r)=>n+r.expected,0),remaining:rows.reduce((n,r)=>n+billRemaining(r),0),unpriced:s.items.filter(i=>i.status==='bought'&&i.boughtDate>=a&&i.boughtDate<=b&&i.price===null).length,chart:Object.entries(byCategory).filter(([,v])=>v>0).map(([name,value])=>({name,value:value/100}))};
}
export function newBill():Bill{return {id:crypto.randomUUID(),name:'',category:'Habitação',amount:0,day:1,start:today().slice(0,7)+'-01',end:'',monthly:true,personId:'',archived:false}}

export function incomeMonth(s:State,month:string){const [a,b]=monthBounds(month+'-01');const rows=(s.incomes??[]).filter(i=>i.date>=a&&i.date<=b).sort((a,b)=>b.date.localeCompare(a.date));const received=rows.reduce((n,i)=>n+i.amount,0);const expenses=financeMonth(s,month);return {rows,received,expenses:expenses.total,balance:received-expenses.total,remaining:expenses.remaining,afterBills:received-expenses.total-expenses.remaining,unpriced:expenses.unpriced}}
