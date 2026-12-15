import {useState} from 'react';
import {HelpCircle,Lightbulb,ChevronDown,ChevronUp,CheckCircle2,ArrowRight} from 'lucide-react';
import {help,shopperHelp,inviteSteps,type HelpKey} from './help';
import type {State} from './domain';
const storageKey='planner-hints-enabled-v1';
export function readHints(){try{return localStorage.getItem(storageKey)!=='off'}catch{return true}}
export function saveHints(enabled:boolean){try{localStorage.setItem(storageKey,enabled?'on':'off')}catch{/* optional */}}
export function PageHelp({page,shopper,showHint,open,setOpen}:{page:HelpKey;shopper:boolean;showHint:boolean;open:boolean;setOpen:(v:boolean)=>void}){
 const entry=shopper&&page==='shopping'?shopperHelp:help[page];
 if(!showHint&&!open)return null;
 return <section className="context-help" aria-label="Ajuda desta aba"><div className="context-help-top"><Lightbulb size={20} aria-hidden="true"/><div><b>{entry.title}</b><p>{entry.intro}</p></div><button type="button" className="secondary small" onClick={()=>setOpen(!open)} aria-expanded={open}>{open?'Recolher':'Como usar'}{open?<ChevronUp size={15}/>:<ChevronDown size={15}/>}</button></div>{open&&<div className="context-help-content"><ol>{entry.steps.map(step=><li key={step}>{step}</li>)}</ol><p><b>Dica: </b>{entry.tip}</p></div>}</section>
}
export function StartGuide({s,hasGroup,nav}:{s:State;hasGroup:boolean;nav:(page:HelpKey)=>void}){
 const [expanded,setExpanded]=useState(true);
 const tasks:{label:string;detail:string;done:boolean|null;page:HelpKey}[]=[
 {label:'Criar perfis',detail:'Organiza os dados por pessoa.',done:(s.people??[]).some(p=>!p.archived),page:'people'},
 {label:'Adicionar produtos',detail:'Gera a tua lista de compras recorrente.',done:s.products.some(p=>!p.archived),page:'products'},
 {label:'Configurar orçamento do mercado',detail:'Revê os limites semanais e mensais.',done:null,page:'budget'},
 {label:'Registar contas da casa',detail:'Acompanha o que falta pagar.',done:(s.bills??[]).some(b=>!b.archived),page:'expenses'},
 {label:'Registar um rendimento',detail:'Acompanha o saldo mensal.',done:!!s.incomes?.length,page:'income'},
 {label:'Criar um objetivo',detail:'Planeia a tua poupança.',done:(s.goals??[]).some(g=>!g.archived),page:'goals'},
 {label:'Partilhar com outras pessoas (opcional)',detail:'Cria ou entra num grupo autorizado.',done:hasGroup,page:'settings'}
 ];
 return <section className="panel start-guide"><div className="section-head"><h2><HelpCircle size={20}/> Primeiros passos</h2><button className="secondary small" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded?'Recolher':'Mostrar guia'}</button></div>{expanded&&<><p>Começa pelo que precisas. Não é obrigatório completar todos os passos.</p>{tasks.map(t=><div className="guide-task" key={t.page}>{t.done===null?<ArrowRight size={20} className="guide-unchecked" aria-label="Rever configuração"/>:<CheckCircle2 size={20} className={t.done?'green':'guide-unchecked'} aria-label={t.done?'Já iniciado':'Por iniciar'}/>}<div><b>{t.label}</b><small>{t.detail}</small></div><button className="secondary small" onClick={()=>nav(t.page)} aria-label={'Abrir '+t.label}>Abrir <ArrowRight size={14}/></button></div>)}</>}</section>
}
export function InviteGuide({owner,joined}:{owner:boolean;joined:boolean}){
 const [mode,setMode]=useState<'owner'|'guest'>(owner?'owner':'guest'),[open,setOpen]=useState(!joined);
 return <section className="context-help invite-guide" aria-label="Guia de convites"><div className="context-help-top"><HelpCircle size={20}/><div><b>Como convidar ou entrar num grupo?</b><p>Segue os passos adequados à tua função.</p></div><button className="secondary small" onClick={()=>setOpen(!open)} aria-expanded={open}>{open?'Recolher':'Ver passos'}</button></div>{open&&<div className="context-help-content"><div className="seg"><button className={mode==='owner'?'selected':''} onClick={()=>setMode('owner')}>Quero convidar</button><button className={mode==='guest'?'selected':''} onClick={()=>setMode('guest')}>Fui convidado</button></div><ol>{inviteSteps[mode].map(t=><li key={t}>{t}</li>)}</ol><p><b>UID:</b> identifica uma conta. <b>Código do grupo:</b> identifica o grupo. São coisas diferentes. O código não concede acesso sem autorização.</p>{mode==='owner'&&<p><b>Membro familiar:</b> compras e finanças comuns. <b>Colaborador:</b> mercado, preços e compras. Nenhum deles pode ler os objetivos privados da tua conta através da aplicação.</p>}</div>}</section>
}
