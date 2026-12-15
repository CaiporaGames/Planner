import {describe,it,expect} from 'vitest';
import {initial,type Bill,type Goal,type Product,fromProduct} from './domain';
import {billRows,financeMonth,goalSaved,goalMonthly} from './finance';
import {mergeState,sameShared} from './syncModel';
const bill:Bill={id:'net',name:'Internet',category:'Internet e telecomunicações',amount:3000,day:31,start:'2026-01-01',end:'',monthly:true,personId:'',archived:false};
const goal:Goal={id:'trip',name:'Viagem',personId:'a',target:120000,deadline:'2026-12-31',priority:'normal',note:'',archived:false};
const p:Product={id:'milk',name:'Leite',category:'Laticínios',unit:'L',quantity:2,estimate:100,priority:'normal',tags:[],frequency:'weekly',start:'2026-01-01',end:'',weekday:6,day:1,interval:7,archived:false};
describe('finanças familiares',()=>{
 it('gera contas mensais e ajusta vencimento em fevereiro',()=>{expect(billRows({...initial,bills:[bill]},'2026-02')[0].due).toBe('2026-02-28')});
 it('não duplica a conta paga nem altera o histórico ao editar a regra',()=>{const s={...initial,bills:[bill]};const row=billRows(s,'2026-02')[0];const changed={...s,bills:[{...bill,amount:4000}],billPayments:[{...row,amount:3000,date:'2026-02-27'}]};expect(billRows(changed,'2026-02')).toHaveLength(1);expect(financeMonth(changed,'2026-02').remaining).toBe(0);expect(billRows(changed,'2026-03')[0].expected).toBe(4000)});
 it('integra mercado apenas uma vez e usa a data real',()=>{const row=billRows({...initial,bills:[bill]},'2026-02')[0];const i={...fromProduct(p,'2026-02-28'),status:'bought' as const,price:100,boughtDate:'2026-03-01'};const s={...initial,bills:[bill],billPayments:[{...row,amount:3000,date:'2026-03-01'}],items:[i]};expect(financeMonth(s,'2026-02').total).toBe(0);expect(financeMonth(s,'2026-02').remaining).toBe(0);expect(financeMonth(s,'2026-03').total).toBe(3200)});
 it('preserva pagamentos arquivados',()=>{const row=billRows({...initial,bills:[bill]},'2026-02')[0];expect(billRows({...initial,bills:[{...bill,archived:true}],billPayments:[{...row,amount:3000,date:'2026-02-28'}]},'2026-02')).toHaveLength(1)});
 it('calcula contribuições e poupança mensal sem incluir nos gastos',()=>{const s={...initial,goals:[goal],contributions:[{id:'c',name:'Poupança',goalId:goal.id,amount:20000,date:'2026-08-01',note:''}]};expect(goalSaved(s,goal.id)).toBe(20000);expect(goalMonthly(s,goal,'2026-09-01')).toBe(25000);expect(financeMonth(s,'2026-08').total).toBe(0)});
 it('sincroniza novas coleções e aceita dados anteriores',()=>{const l={...initial,goals:[goal]},r={...initial,bills:[bill]};const m=mergeState(initial,l,r);expect(m.conflicts).toEqual([]);expect(m.state.goals).toEqual([goal]);expect(m.state.bills).toEqual([bill]);expect(sameShared(initial,{...initial,people:[],goals:[],contributions:[],bills:[],billPayments:[]})).toBe(true)});
});

it('permite liquidar uma conta por valor real abaixo do previsto',()=>{const row=billRows({...initial,bills:[bill]},'2026-02')[0];const s={...initial,bills:[bill],billPayments:[{...row,amount:2500,date:'2026-02-28',settled:true}]};expect(financeMonth(s,'2026-02').remaining).toBe(0);expect(financeMonth(s,'2026-02').total).toBe(2500)});
