import {describe,it,expect} from 'vitest';
import {initial,type State,type Goal} from './domain';
import {split,combine,visibleState,restrictEdit,changedParts,readable,writable} from './groupModel';
import {incomeMonth} from './finance';
const g:Goal={id:'g',name:'Privado',personId:'',target:10000,deadline:'',priority:'normal',note:'',archived:false,private:true};
const s:State={...initial,goals:[g,{...g,id:'h',private:false}],contributions:[{id:'a',name:'p',goalId:'g',amount:100,date:'2026-12-15',note:''},{id:'b',name:'p',goalId:'h',amount:200,date:'2026-12-15',note:''}],incomes:[{id:'i',name:'Salário',amount:100000,date:'2026-12-01',personId:'',category:'Salário'}]};
describe('grupos familiares',()=>{
 it('separa objetivos privados e respetivas contribuições',()=>{const p=split(s);expect(p.finance.goals.map(x=>x.id)).toEqual(['h']);expect(p.finance.contributions.map(x=>x.id)).toEqual(['b']);expect(p.private.goals.map(x=>x.id)).toEqual(['g']);expect(p.private.contributions.map(x=>x.id)).toEqual(['a'])});
 it('não disponibiliza finanças a colaboradores',()=>{const v=visibleState(s,'shopper');expect(v.goals).toEqual([]);expect(v.incomes).toEqual([]);expect(v.contributions).toEqual([]);expect(readable('shopper')).toEqual(['catalog','shopping']);expect(writable('shopper')).toEqual(['shopping'])});
 it('bloqueia alterações locais ao catálogo e finanças de colaborador',()=>{const v=restrictEdit(s,{...initial,budget:{weekly:1,monthly:1}},'shopper');expect(v.budget).toEqual(s.budget);expect(v.goals).toEqual(s.goals)});
 it('separa alteração financeira da alteração privada',()=>{expect(changedParts(s,{...s,incomes:[]},'member')).toEqual(['finance']);expect(changedParts(s,{...s,goals:[{...g,target:20000},s.goals![1]]},'member')).toEqual(['private'])});
 it('recompõe módulos sem divulgar os objetivos de outro utilizador',()=>{const p=split(s);expect(combine({catalog:p.catalog,shopping:p.shopping,finance:p.finance}).goals?.map(g=>g.id)).toEqual(['h'])});
 it('calcula saldo do mês por recebimento real',()=>{expect(incomeMonth(s,'2026-12').balance).toBe(100000);expect(incomeMonth(s,'2026-11').received).toBe(0)});
});
