import {Element} from '../ui/HomeView';
import {RogueStore} from './RogueStore';
import {RecipeId,PILL_QUALITIES} from '../alchemy/AlchemyData';
import {readyToBreakthrough} from '../progression/RealmData';
import {ActivityState} from '../disciple/DiscipleData';
import {approvedGrowth} from '../disciple/PrototypeDisciple';

export interface GrowthFeedback {id:RecipeId;at:number;before:number;after:number;name:string}
export function growthPage(store:RogueStore,id:string,top:number,bottom:number,selected:RecipeId,feedback:GrowthFeedback|null,height=bottom+32):Element[]{
 const a=store.adventure,d=a.disciples.find(id)??a.disciples.state.disciples[0],pill=selected==='qi'||selected==='body'||selected==='blood'?selected:'qi',snap=store.snapshot(d.id);
 const busy=a.activityState(d.id)!==ActivityState.IDLE,bottleneck=pill==='qi'&&readyToBreakthrough(a.cultivation(d.id)),quality=PILL_QUALITIES.find(q=>a.alchemy.state.inventory[pill]?.[q]>0);
 const action=busy?'rogue:back':bottleneck?'breakthrough:'+d.id:quality?'rogue:use:'+pill:'growth:alchemy';
 return approvedGrowth(d,height,pill,a.xp(d.id),a.cultivation(d.id).cultivationExpRequired,snap.attack,snap.maxHp,{qi:a.alchemy.count('qi'),body:a.alchemy.count('body'),blood:a.alchemy.count('blood')},action,feedback,height-bottom);
}
