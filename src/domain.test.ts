import {describe,it,expect} from 'vitest';
import {initial,due,itemsFor,saveItem,setStock,fromProduct,spent,weekStart,periodBounds,updateProduct,type Product} from './domain';
const p:Product={id:'banana',name:'Banana',category:'Fruta',unit:'un',quantity:8,estimate:25,priority:'normal',tags:[],frequency:'weekly',start:'2026-12-01',end:'',weekday:6,day:1,interval:7,archived:false};
describe('recorrência e orçamento',()=>{
 it('gera compras aos sábados sem duplicados',()=>{const s={...initial,products:[p]};expect(itemsFor(s,'2026-12-01','2026-12-31').map(i=>i.date)).toEqual(['2026-12-05','2026-12-12','2026-12-19','2026-12-26']);});
 it('alteração pontual não muda a semana seguinte',()=>{let s={...initial,products:[p]};s=saveItem(s,setStock(fromProduct(p,'2026-12-12'),2));expect(itemsFor(s,'2026-12-12','2026-12-19').map(i=>i.quantity)).toEqual([6,8]);});
 it('alteração habitual preserva a ocorrência ajustada',()=>{let s=saveItem({...initial,products:[p]},setStock(fromProduct(p,'2026-12-12'),2));s=updateProduct(s,{...p,quantity:10});expect(itemsFor(s,'2026-12-12','2026-12-19').map(i=>i.quantity)).toEqual([6,10]);});
 it('data mensal 31 recua para o último dia do mês',()=>{expect(due({...p,frequency:'monthly',day:31,start:'2026-01-01'},'2026-02-28')).toBe(true)});
 it('respeita fim da recorrência',()=>expect(due({...p,end:'2026-12-10'},'2026-12-12')).toBe(false));
 it('contabiliza data real e ignora estimativas',()=>{const i=fromProduct(p,'2026-12-12');const s=saveItem(initial,{...i,status:'bought',quantity:6,price:25,boughtDate:'2026-12-14'});expect(spent(s,'2026-12-07','2026-12-13')).toBe(0);expect(spent(s,'2026-12-14','2026-12-20')).toBe(150)});
 it('semanas começam segunda e semestre é civil',()=>{expect(weekStart('2026-12-13')).toBe('2026-12-07');expect(periodBounds('2026-12-13','half')).toEqual(['2026-07-01','2026-12-31'])});
});
