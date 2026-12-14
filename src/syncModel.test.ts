import {describe,it,expect} from 'vitest';
import {initial,fromProduct,type Product} from './domain';
import {mergeState,sameShared} from './syncModel';
const p:Product={id:'a',name:'Banana',category:'Fruta',unit:'un',quantity:8,estimate:25,priority:'normal',tags:[],frequency:'weekly',start:'2026-12-01',end:'',weekday:6,day:1,interval:7,archived:false};
const base={...initial,products:[p]};
describe('sincronização a três versões',()=>{
 it('combina edições de registos diferentes',()=>{const l={...base,products:[{...p,quantity:6}]};const r={...base,items:[fromProduct(p,'2026-12-19')]};const m=mergeState(base,l,r);expect(m.conflicts).toEqual([]);expect(m.state.products[0].quantity).toBe(6);expect(m.state.items).toHaveLength(1)});
 it('não escolhe silenciosamente duas edições do mesmo produto',()=>{const l={...base,products:[{...p,quantity:6}]};const r={...base,products:[{...p,quantity:10}]};expect(mergeState(base,l,r).conflicts).toHaveLength(1);expect(mergeState(base,l,r,'remote').state.products[0].quantity).toBe(10);expect(mergeState(base,l,r,'local').state.products[0].quantity).toBe(6)});
 it('preserva remoções remotas quando local não mudou',()=>{expect(mergeState(base,base,{...base,products:[]}).state.products).toEqual([])});
 it('deteta remoção contra edição',()=>{expect(mergeState(base,{...base,products:[]},{...base,products:[{...p,quantity:5}]}).conflicts).toHaveLength(1)});
 it('combina limites independentes e mantém tema local',()=>{const l={...base,dark:true,budget:{...base.budget,weekly:5000}};const r={...base,budget:{...base.budget,monthly:20000}};const m=mergeState(base,l,r);expect(m.conflicts).toEqual([]);expect(m.state.budget).toEqual({weekly:5000,monthly:20000});expect(m.state.dark).toBe(true)});
 it('não cria conflito por mudança da ordem ou tema',()=>{const b={...p,id:'b'};expect(sameShared({...base,products:[p,b]},{...base,dark:true,products:[b,p]})).toBe(true)});
 it('novo dispositivo recebe compras existentes sem sobrescrever orçamento remoto',()=>{const r={...base,budget:{weekly:5000,monthly:20000},items:[fromProduct(p,'2026-12-19')]};const m=mergeState(initial,initial,r);expect(m.conflicts).toEqual([]);expect(sameShared(m.state,r)).toBe(true)});
 it('preserva compras offline de dois dispositivos sem duplicar IDs',()=>{const l={...base,items:[fromProduct(p,'2026-12-19')]},r={...base,items:[fromProduct(p,'2026-12-26')]};expect(mergeState(base,l,r).state.items).toHaveLength(2);expect(mergeState(base,l,l).state.items).toHaveLength(1)});
});
