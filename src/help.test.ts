import {describe,it,expect} from 'vitest';
import {help,shopperHelp,inviteSteps,guestMessage} from './help';
describe('ajuda integrada',()=>{
 it('inclui todos os módulos atuais',()=>{expect(Object.keys(help).sort()).toEqual(['home','expenses','income','goals','people','shopping','products','calendar','budget','stores','stats','history','settings'].sort());for(const entry of Object.values(help)){expect(entry.steps.length).toBeGreaterThan(1);expect(entry.tip).toBeTruthy()}});
 it('orienta administrador e convidado sem confundir UID com código',()=>{expect(inviteSteps.owner.join(' ')).toContain('Autorizar membro');expect(inviteSteps.guest.join(' ')).toContain('UID');expect(guestMessage('grupo123')).toContain('grupo123');expect(guestMessage('grupo123')).toContain('Depois de eu confirmar a autorização')});
 it('oferece ajuda específica para compras delegadas',()=>{expect(shopperHelp.intro).toContain('não às finanças');expect(shopperHelp.steps.join(' ')).toContain('preço real')});
});
