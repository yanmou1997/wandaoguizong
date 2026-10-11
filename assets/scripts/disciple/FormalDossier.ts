import {Element} from '../ui/HomeView';
import {Disciple} from './DiscipleData';
import {DetailInfo,combatStats} from './DisciplePresentation';
import {initialCultivation} from '../progression/RealmData';
import {approvedDetail} from './PrototypeDisciple';

export function formalDossier(d:Disciple,top:number,bottom:number,info?:DetailInfo,height=bottom+32):Element[]{
 const stats=info??{level:1,xp:0,cultivation:initialCultivation(),hp:combatStats(d,1).maxHp,...combatStats(d,1),mp:3,status:'宗门待命',position:1,count:1};
 return approvedDetail(d,height,stats,bottom-108,top);
}
