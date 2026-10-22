import {RogueStore,Carry} from './RogueStore';
import {PathRun} from './PathRun';
import {preparation} from './RogueView';
import {combatHud,combatWorld} from './PathCombatView';
import {RecipeId,PILL_QUALITIES} from '../alchemy/AlchemyData';
import {artifactDefinition} from '../progression/ArtifactData';
import {DUNGEONS,DUNGEON_IDS,DungeonId,dungeonUnlocked} from './DungeonConfig';
import {growthPage,GrowthFeedback} from './GrowthView';
export class RogueController {
 selected='';selectedDungeon:DungeonId='qi_refining';dungeonCarouselStart=0;menu='setup';page=0;artifactFilter='全部';carry:Carry[]=[];run:PathRun|null=null;growthOrigin='';artifactOrigin='';last=0;lastRevision=-1;private lastHudState='';message='';confirmExit=false;selectionIndex=-1;selectionAt=0;
 growthSelected:RecipeId='qi';growthFeedback:GrowthFeedback|null=null;private useUntil=0;private useSerial=0;
 constructor(public store:RogueStore,private change:()=>void,private toast:(text:string)=>void){this.selected=store.adventure.disciples.state.disciples[0].id;}
 get playing(){return !!this.run;}
 action(action:string){const parts=action.split(':'),op=parts[1],arg=parts[2];const report=(r:{ok:boolean;value?:string;message?:string})=>{this.toast(r.ok?r.value!:r.message!);this.change();};
 if(op==='menu'){this.menu=arg;this.page=0;this.growthFeedback=null;this.change();return;}
 if(op==='growth'){if(['qi','body','blood'].includes(arg)){this.growthSelected=arg as RecipeId;this.growthFeedback=null;this.change();}return;}
 if(op==='page'){const n=this.menu==='artifacts'?this.store.adventure.state.artifacts.filter(a=>this.artifactFilter==='全部'||artifactDefinition(a.id)?.path===this.artifactFilter).length:this.store.adventure.disciples.state.disciples.length;this.page=Math.max(0,Math.min(Math.ceil(n/6)-1,this.page+Number(arg)));this.change();return;}
 if(op==='filter'){this.artifactFilter=arg;this.page=0;this.change();return;}
 if(op==='back'){this.menu='setup';this.page=0;this.change();return;}
 if(op==='select'){if(!this.store.adventure.disciples.find(arg)||this.store.adventure.busy(arg)){this.toast('请选择空闲弟子。');return;}this.selected=arg;this.growthFeedback=null;if(!dungeonUnlocked(this.store.adventure.cultivation(arg).majorRealm,this.selectedDungeon))this.selectedDungeon='qi_refining';this.showSelectedDungeon();this.menu='setup';this.change();return;}
 if(op==='scroll'){const next=Math.max(0,Math.min(DUNGEON_IDS.length-4,this.dungeonCarouselStart+Number(arg)));if(Number.isFinite(next)&&next!==this.dungeonCarouselStart){this.dungeonCarouselStart=next;this.change();}return;}
 if(op==='dungeon'){const id=arg as DungeonId;if(!DUNGEONS[id]||!dungeonUnlocked(this.store.adventure.cultivation(this.selected).majorRealm,id)){this.toast('该弟子尚未达到副本境界。');return;}this.selectedDungeon=id;this.showSelectedDungeon();this.change();return;}
 if(op==='equip'){report(this.store.equip(this.selected,arg));return;}
 if(op==='unequip'){report(this.store.equip(this.selected,null));return;}
 if(op==='use'){const now=Date.now();if(now<this.useUntil)return;this.useUntil=now+650;const id=arg as RecipeId,q=PILL_QUALITIES.find(q=>this.store.adventure.alchemy.state.inventory[id]?.[q]>0);if(!q){this.useUntil=0;this.toast('丹药不足，请先炼制。');return;}const discipleId=this.selected,before=this.store.snapshot(discipleId),xpBefore=this.store.adventure.xp(discipleId),result=this.store.use(discipleId,id,q,`pill:${discipleId}:${now}:${++this.useSerial}`);if(!result.ok){this.useUntil=0;report(result);return;}const after=this.store.snapshot(discipleId),xpAfter=this.store.adventure.xp(discipleId);this.growthSelected=id;this.growthFeedback={id,at:now,before:id==='qi'?xpBefore:id==='body'?before.attack:before.maxHp,after:id==='qi'?xpAfter:id==='body'?after.attack:after.maxHp,name:id==='qi'?'修为':id==='body'?'攻击':'生命'};this.change();return;}
 if(op==='carry'){const id=arg as RecipeId,c=this.carry.find(c=>c.id===id),q=c?.quality??PILL_QUALITIES.find(q=>this.store.adventure.alchemy.state.inventory[id]?.[q]>0);if(!q||c&&c.count>=3||!c&&this.carry.length>=3||this.store.adventure.alchemy.state.inventory[id][q]<(c?.count??0)+1){this.toast('最多3种、每种3枚，且不能超过库存。');return;}if(c)c.count++;else this.carry.push({id,quality:q,count:1});this.change();return;}
 if(op==='remove'){this.carry=this.carry.filter(c=>c.id!==arg);this.change();return;}
 if(op==='start'){const {result,snapshot}=this.store.start(this.selected,this.carry,this.selectedDungeon,`dungeon:start:${this.store.state.serial}`);if(!result.ok||!snapshot){report(result);return;}this.run=new PathRun(snapshot,this.carry,this.store.state.pending!.id,Math.random,this.selectedDungeon);this.last=Date.now();this.lastRevision=-1;this.change();return;}
 if(op==='recover'){if(!this.confirmExit){this.confirmExit=true;this.toast('上次秘境已中断。再次点击结束旧秘境；未使用丹药将归还。');return;}report(this.store.recover());this.confirmExit=false;return;}
 const r=this.run;if(!r)return;
 if(op==='pause'){if(r.choices.length||r.status!=='playing')return;r.paused=!r.paused;if(r.paused&&r.dungeonId==='mahayana'){r.finalCast=null;r.finalGapUntil=r.time+1.2;r.finalNextCastAt=r.finalGapUntil;}r.setMove(0,0);this.confirmExit=false;this.change();}
 if(op==='upgrade'){if(!r.paused&&r.status==='playing'&&r.choose(Number(arg))){this.selectionIndex=-1;this.last=Date.now();this.lastHudState=this.hudState(r);this.change();}return;}
 if(op==='pill'){const i=Number(arg),c=r.carry[i];if(r.paused||r.choices.length||r.status!=='playing'||!c||c.count<1||!['heal','burst'].includes(c.id)){this.toast('此时不能使用丹药。');return;}const result=this.store.spendPending(i,`dungeon:pill:${r.id}:${i}:${c.count}`);if(!result.ok){report(result);return;}r.usePill(i);this.change();}
 if(op==='artifact'){if(!r.useArtifact())this.toast(r.artifact?'法宝尚未就绪，或附近暂无目标。':'未装备法宝。');else this.change();}
 if(op==='exit'){if(!this.confirmExit){this.confirmExit=true;this.toast('再次点击结束本次秘境，将按失败结算。');this.change();return;}r.status='lose';r.finalCast=null;r.resultAt=Date.now();r.paused=false;this.confirmExit=false;this.change();}
 if(op==='settle'){const result=this.store.settle(r.status==='win',r.kills,r.carry,r.id,r.extraHerbs);if(!result.ok){report(result);return;}this.run=null;this.carry=[];this.menu='setup';this.toast(result.value);this.change();}
 }
 tick(now:number,visible:boolean){if(!this.run){this.last=now;this.lastHudState='';return;}if(!visible){this.run.paused=true;this.run.setMove(0,0);this.last=now;return;}const dt=Math.min(.05,(now-(this.last||now))/1000);this.last=now;this.run.update(dt);
  // Combat effects can change HP several times in one frame. Rebuilding the
  // entire interactive HUD for every hit interrupts touches and stalls frames.
  const r=this.run,hudState=this.hudState(r);
  if(hudState!==this.lastHudState){this.lastHudState=hudState;this.lastRevision=r.uiRevision;this.change();}
 }
 private hudState(r:PathRun){return [r.paused,r.choices.length,r.status,r.bossWarning,r.beastWarning,r.eliteWaveWarning,r.eliteWaveDefeated,r.cloneTriggered,r.bossIntro>0,!!r.boss,r.time>=40&&r.time<55,r.time>=100&&r.time<115,r.artifactCooldown<=0,r.activeBeastTide?.start,r.activeBeastTide? r.time<r.activeBeastTide.start:false,r.recoveryActive,r.dungeon.eliteTimes.some(t=>r.time>=t-5&&r.time<t+10),r.boss?.phaseShown,r.tribulationFinalShown,r.tribulationSafeUntil>r.time,r.dungeonId==='tribulation'&&r.effects.items.some(f=>f.active&&f.kind==='tribulation-vortex')].join('/');}
 private showSelectedDungeon(){const index=DUNGEON_IDS.indexOf(this.selectedDungeon);if(index<this.dungeonCarouselStart)this.dungeonCarouselStart=index;else if(index>=this.dungeonCarouselStart+4)this.dungeonCarouselStart=index-3;}
 canSwipeDungeon(y:number,top:number,bottom:number){const span=bottom-top,rowY=top+span*.558,cardH=Math.min(374,span*.258);return !this.run&&this.menu==='setup'&&y>=rowY-24&&y<=rowY+cardH+20;}
 layout(top:number,bottom:number,height:number){return this.run?combatHud(this.run,height,top,this.selectionIndex):this.menu==='grow'?growthPage(this.store,this.selected,top,bottom,this.growthSelected,this.growthFeedback,height):preparation(this.store,this.selected,this.carry,top,bottom,this.menu,this.page,this.artifactFilter,this.selectedDungeon,this.dungeonCarouselStart);}
 world(height:number){return this.run?combatWorld(this.run,height):[];}
}
