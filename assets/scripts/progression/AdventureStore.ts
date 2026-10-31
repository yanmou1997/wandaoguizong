import {traitModifiers} from '../disciple/TraitData';
import { ActivityState, Disciple, ROOTS } from '../disciple/DiscipleData';
import { DiscipleStore, Result, SAVE_KEY } from '../disciple/DiscipleStore';
import { AlchemyStore, ALCHEMY_KEY } from '../alchemy/AlchemyStore';
import { PILL_QUALITIES, RecipeId } from '../alchemy/AlchemyData';
import { AdventureSave, Battle, DUNGEONS, Fighter, income, initialAdventure, MAPS, overcomes, Reward, xpNeeded } from './AdventureData';
import { WorldStorage } from './WorldStorage';
import {breakthroughTrial} from './BreakthroughTrial';
import {combatStats} from '../disciple/DisciplePresentation';
import {BREAKTHROUGH_PILL_BONUS,CultivationState,initialCultivation,MAJOR_REALMS,REALM_NAMES,REALM_STAGES,realmIndex,realmLevel,realmName,stageRequirement,gainCultivation,migrateLegacyLevel,readyToBreakthrough,breakthroughChance,resolveBreakthrough,nextRealm,talentCultivationMultiplier,realmStats} from './RealmData';
import {migrateRetiredArtifactId,SAVE_SCHEMA_VERSION} from './SaveSchema';
import {ARTIFACTS,ARTIFACT_QUALITIES,ARTIFACT_QUALITY_NAMES,artifactDefinition,rollArtifact} from './ArtifactData';
import {EXPLORATION_AREAS,EXPLORATION_ROUTES,Expedition,ExplorationEvent,eventTitle,luckArtifactMultiplier,luckOpportunityMultiplier,rollMaterial} from './ExplorationData';
import {emptyMaterials,MATERIALS,materialName,MaterialId} from '../alchemy/MaterialData';
import {EXPLORATION_RECOVERY_MS,MAX_EXPLORATION_CHANCES,initialExplorationChances,recoveredExplorationChances,validExplorationChances} from './ExplorationChances';
export const ADVENTURE_KEY='qingyun.adventure.v1';
const integer=(x:unknown,max=1e9):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0&&x<=max;
const ids=(a:unknown,max:number):a is string[]=>Array.isArray(a)&&a.length<=max&&a.every(x=>typeof x==='string'&&/^d[1-9]\d*$/.test(x))&&new Set(a).size===a.length;
const teamIds=(a:unknown,max:number):a is string[]=>Array.isArray(a)&&a.length<=max&&a.every(x=>typeof x==='string')&&ids(a.filter(Boolean),max);
const previousExplorationMinutes=[15,30,60] as const;
function shortenExistingExpedition(save:any){
 const job=save?.expedition,route=job?.route;
 if(save?.version!==SAVE_SCHEMA_VERSION||!Number.isInteger(route)||route<0||route>=previousExplorationMinutes.length||!Number.isSafeInteger(job.startedAt)||!Number.isSafeInteger(job.endsAt)||!Array.isArray(job.events))return save;
 const previousDuration=previousExplorationMinutes[route]*60000;
 if(job.endsAt-job.startedAt!==previousDuration)return save;
 const duration=EXPLORATION_ROUTES[route].minutes*60000;
 return {...save,expedition:{...job,endsAt:job.startedAt+duration,events:job.events.map((event:any)=>({...event,at:job.startedAt+Math.round((event.at-job.startedAt)*duration/previousDuration)}))}};
}
function migrateRetiredArtifacts(save:any){
 if(save?.version!==SAVE_SCHEMA_VERSION)return save;
 if(Array.isArray(save.artifacts))save.artifacts=save.artifacts.map((item:any)=>item&&typeof item==='object'?{...item,id:migrateRetiredArtifactId(item.id)}:item);
 if(Array.isArray(save.expedition?.events))save.expedition.events=save.expedition.events.map((event:any)=>{
  if(!event||typeof event!=='object')return event;
  if(event.type==='path'&&event.title==='灵兽巢穴')return {...event,title:'上古石碑'};
  if(!event.artifact)return event;
  const id=migrateRetiredArtifactId(event.artifact.id);
  return id===event.artifact.id?event:{...event,artifact:{...event.artifact,id},title:artifactDefinition(id)!.name+' · 法宝奇遇'};
 });
 return save;
}
/** Attach the guaranteed minute reward to journal nodes once, including resumed old trips. */
function addEquipmentCrystals(job:Expedition){
 if(Object.prototype.hasOwnProperty.call(job.reward.materials,'spirit_crystal'))return;
 // Saved map indices stay stable; crystal yield follows the realm shown to players.
 const rank=(EXPLORATION_AREAS[job.map]?.realmIndex??job.map)+1;
 const total=Math.floor((job.endsAt-job.startedAt)/60000)*rank;let allocated=0;
 for(const [i,event] of job.events.entries()){
  const earned=i===job.events.length-1?total:Math.floor((event.at-job.startedAt)/60000)*rank;
  event.materials.spirit_crystal=Math.max(0,earned-allocated);allocated=earned;
 }
 job.reward.materials.spirit_crystal=total;
}
function valid(s:AdventureSave):boolean{
 if(!s||!validExplorationChances(s.explorationChances))return false;
 if(!s||s.version!==SAVE_SCHEMA_VERSION||!integer(s.explored)||!integer(s.cleared,3)||!integer(s.incomeAt,Number.MAX_SAFE_INTEGER)||!teamIds(s.formation,5)||!teamIds(s.squad,3)||typeof s.music!=='boolean'||typeof s.sound!=='boolean'||!s.training||typeof s.training!=='object'||Array.isArray(s.training)||!integer(s.nextArtifactSerial)||s.nextArtifactSerial<1||!Array.isArray(s.artifacts)||!s.artifacts.every(a=>/^a[1-9]\d*$/.test(a.uid)&&!!artifactDefinition(a.id)&&ARTIFACT_QUALITIES.includes(a.quality)&&integer(a.obtainedAt,Number.MAX_SAFE_INTEGER))||new Set(s.artifacts.map(a=>a.uid)).size!==s.artifacts.length||s.artifacts.some(a=>Number(a.uid.slice(1))>=s.nextArtifactSerial))return false;
 if(!Object.entries(s.training).every(([id,t])=>/^d[1-9]\d*$/.test(id)&&t&&MAJOR_REALMS.includes(t.majorRealm)&&((t.majorRealm==='immortal'&&t.stage===undefined)||(t.majorRealm!=='immortal'&&REALM_STAGES.includes(t.stage!)))&&integer(t.cultivationExp)&&integer(t.cultivationExpRequired)&&integer(t.cultivationOverflow)&&t.cultivationExpRequired===(t.stage?stageRequirement(t.majorRealm,t.stage):0)&&t.cultivationExp<=t.cultivationExpRequired&&typeof t.breakthroughInsightBonus==='number'&&t.breakthroughInsightBonus>=0&&t.breakthroughInsightBonus<=.25))return false;
 const j=s.expedition;
 if(j!==null&&(!j||!integer(j.map,EXPLORATION_AREAS.length-1)||!integer(j.route,2)||!ids(j.ids,1)||j.ids.length!==1||!integer(j.startedAt,Number.MAX_SAFE_INTEGER)||!integer(j.endsAt,Number.MAX_SAFE_INTEGER)||j.endsAt-j.startedAt!==EXPLORATION_ROUTES[j.route].minutes*60000||!Array.isArray(j.events)||j.events.length>7||j.events.length<1||!j.events.every((e,i)=>e&&e.node===i+1&&integer(e.at,Number.MAX_SAFE_INTEGER)&&e.at>=j.startedAt&&e.at<=j.endsAt&&['gather','cultivation','rare','path','danger','artifact','breakthrough'].includes(e.type)&&typeof e.title==='string'&&typeof e.detail==='string'&&integer(e.stones,1000000)&&integer(e.herbs,1000000)&&integer(e.xp,1000000)&&e.materials&&MATERIALS.every(m=>integer(e.materials[m.id]??0,1000000))&&(!e.artifact||!!artifactDefinition(e.artifact.id)&&ARTIFACT_QUALITIES.includes(e.artifact.quality)))||!j.reward||!integer(j.reward.stones,1000000)||!integer(j.reward.herbs,1000000)||!integer(j.reward.xp,1000000)||!j.reward.materials||!MATERIALS.every(m=>integer(j.reward.materials[m.id],1000000))))return false;
 const b=s.battle;
 if(b!==null){
  if(!b||!integer(b.stage,2)||!integer(b.round,50)||b.round<1||!['playing','win','lose'].includes(b.result)||!ids(b.acted,5)||!Array.isArray(b.log)||b.log.length>10||!b.log.every(x=>typeof x==='string'&&x.length<160))return false;
  const units=(a:Fighter[])=>Array.isArray(a)&&a.length===5&&new Set(a.map(f=>f.id)).size===5&&a.every(f=>f&&typeof f.id==='string'&&typeof f.name==='string'&&f.name.length<=12&&ROOTS.includes(f.root)&&integer(f.hp,2e9)&&integer(f.maxHp,2e9)&&f.maxHp>0&&f.hp<=f.maxHp&&integer(f.mp,5)&&integer(f.attack,2e9)&&integer(f.defense,2000)&&typeof f.guard==='boolean');
  if(!units(b.friends)||!units(b.enemies)||!ids(b.friends.map(f=>f.id),5)||!b.acted.every(id=>b.friends.some(f=>f.id===id)))return false;
 }
 return true;
}
export class AdventureStore {
 state:AdventureSave;notice='';
 constructor(public world:WorldStorage,public disciples:DiscipleStore,public alchemy:AlchemyStore,now=Date.now(),private random:()=>number=Math.random){
  this.state=initialAdventure(now);
  try{const raw=world.getItem(ADVENTURE_KEY);if(raw){const original=JSON.parse(raw);let s=original?.version===1?{...original,version:2,training:Object.fromEntries(Object.entries(original.training??{}).map(([id,t]:[string,any])=>[id,migrateLegacyLevel(t.level,t.xp)]))}:original;
   if(s?.version===2){const old=s.expedition;s={...s,version:SAVE_SCHEMA_VERSION,artifacts:[],nextArtifactSerial:1,training:Object.fromEntries(Object.entries(s.training??{}).map(([id,t]:[string,any])=>[id,{...t,cultivationOverflow:0}])),squad:(s.squad??[]).slice(0,1),expedition:old?this.migrateExpedition(old):null};}
   s=migrateRetiredArtifacts(shortenExistingExpedition(s));
   if(s?.expedition?.reward?.materials&&Array.isArray(s.expedition.events)&&s.expedition.events.every((e:any)=>e&&e.materials))addEquipmentCrystals(s.expedition);
   if(s&&s.explorationChances===undefined)s.explorationChances=initialExplorationChances();
   // The previous 2-chance cap stopped its timer at full; keep those chances and resume recovery.
   if(s?.explorationChances?.count===2&&s.explorationChances.nextRecoveryAt===0)s.explorationChances.nextRecoveryAt=now+EXPLORATION_RECOVERY_MS;
   if(!valid(s))throw Error();this.state=s;this.state.explorationChances=recoveredExplorationChances(s.explorationChances,now);}
   const occupied=[...(this.state.expedition?.ids??[]),...(this.state.battle?.friends.map(f=>f.id)??[]),...(alchemy.state.job&&alchemy.busy(alchemy.state.job.discipleId)?[alchemy.state.job.discipleId]:[])];
   if(occupied.some(id=>!disciples.find(id))||new Set(occupied).size!==occupied.length||!this.artifactRelationsValid())throw Error();
  }catch{this.notice='宗门存档异常，原记录已保留；请勿覆盖存档。';}
 }
 private migrateExpedition(old:any):Expedition {const route=0,map=Math.max(0,Math.min(3,Number(old.map)||0)),duration=EXPLORATION_ROUTES[route].minutes*60000,endsAt=Math.max(duration,Number(old.endsAt)||Date.now()),startedAt=endsAt-duration;return {map,route,ids:[old.ids?.[0]??'d1'],startedAt,endsAt,events:[{node:1,at:endsAt,type:'gather',title:'旧游历归来',detail:'原探索收益已保留',stones:Math.max(0,old.reward?.stones||0),herbs:Math.max(0,old.reward?.herbs||0),xp:Math.max(0,old.reward?.xp||0),materials:{}}],reward:{stones:Math.max(0,old.reward?.stones||0),herbs:Math.max(0,old.reward?.herbs||0),xp:Math.max(0,old.reward?.xp||0),materials:emptyMaterials()},event:'旧游历已接续'};}
 /** Roll back all participating models if validation or the single durable write fails. */
 run(work:()=>string,actionId?:string):Result<string>{
  if(this.notice||this.disciples.notice||this.alchemy.notice)return {ok:false,message:this.notice||this.disciples.notice||this.alchemy.notice};
  const previous=[this.state,this.disciples.state,this.alchemy.state] as const;
  this.state=JSON.parse(JSON.stringify(this.state));this.disciples.state=JSON.parse(JSON.stringify(this.disciples.state));this.alchemy.state=JSON.parse(JSON.stringify(this.alchemy.state));
  try{const value=this.world.transaction(()=>{if(actionId&&!this.world.reserveAction(actionId))throw Error('此操作已处理，请勿重复提交。');const message=work();if(!valid(this.state)||!this.artifactRelationsValid())throw Error('存档校验未通过');this.world.setItem(ADVENTURE_KEY,JSON.stringify(this.state));this.world.setItem(SAVE_KEY,JSON.stringify(this.disciples.state));this.world.setItem(ALCHEMY_KEY,JSON.stringify(this.alchemy.state));return message;});return {ok:true,value};}
  catch(error){[this.state,this.disciples.state,this.alchemy.state]=previous;return {ok:false,message:error instanceof Error?error.message:'保存失败，本次操作未生效。'};}
 }
 private require(ok:unknown,message:string):asserts ok{if(!ok)throw Error(message);}
 private artifactRelationsValid(){const equipped=this.disciples.state.disciples.map(d=>d.artifactId).filter((v):v is string=>!!v);return new Set(equipped).size===equipped.length&&this.disciples.state.disciples.every(d=>!d.artifactId||this.state.artifacts.some(a=>a.uid===d.artifactId&&artifactDefinition(a.id)?.path===d.path));}
 externalBusy:(id:string)=>boolean=()=>false;
 combatSnapshot?: (id:string)=>{maxHp:number;attack:number;defense:number};
 occupied(id:string){return this.externalBusy(id)|| this.state.expedition?.ids.includes(id)||this.state.battle?.friends.some(f=>f.id===id)||false;}
 busy(id:string){return this.occupied(id)||this.alchemy.busy(id);}
 activityState(id:string):ActivityState{
  if(this.alchemy.busy(id))return ActivityState.ALCHEMY;
  if(this.state.expedition?.ids.includes(id))return ActivityState.EXPLORING;
  if(this.state.battle?.friends.some(f=>f.id===id)||this.externalBusy(id))return ActivityState.DUNGEON;
  return ActivityState.IDLE;
 }
 cultivation(id:string){return this.state.training[id]??initialCultivation();}
 level(id:string){return realmLevel(this.cultivation(id));}
 xp(id:string){return this.cultivation(id).cultivationExp;}
 gainXp(id:string,baseAmount:number){
  const t=this.state.training[id]??initialCultivation();gainCultivation(t,this.cultivationGain(id,baseAmount));this.state.training[id]=t;
 }
 cultivationGain(id:string,base:number){const d=this.disciples.find(id);if(!d)return 0;return Math.round(base*talentCultivationMultiplier(d.talent)*traitModifiers(d.trait).cultivationMultiplier);}
 autoTeam(kind:'squad'|'formation') {return this.run(()=>{this.require(kind==='squad'?!this.state.expedition:!this.state.battle,'队伍执行任务中，暂不可调整。');this.state[kind]=this.disciples.state.disciples.filter(d=>!this.busy(d.id)).slice(0,kind==='squad'?1:5).map(d=>d.id);return kind==='squad'?'已选择一名游历弟子。':'已按名册顺序编队。';});}
 cycleSlot(kind:'squad'|'formation',slot:number){return this.run(()=>{
  this.require(integer(slot,kind==='squad'?0:4),'席位无效');this.require(kind==='squad'?!this.state.expedition:!this.state.battle,'任务中不能更换队伍。');
  const team=this.state[kind],list=this.disciples.state.disciples.filter(d=>!this.busy(d.id)&&(!team.includes(d.id)||d.id===team[slot]));
  const current=list.findIndex(d=>d.id===team[slot]);const next=list[current+1];
  // An empty slot is part of the cycle; compacting keeps formation order explicit.
  if(next)team[slot]=next.id;else team.splice(slot,1);this.state[kind]=team.filter(Boolean);return '队伍已保存。';
 });}
 setTeamMember(kind:'squad'|'formation',slot:number,id:string){return this.run(()=>{
  this.require(integer(slot,kind==='squad'?0:4),'席位无效');this.require(kind==='squad'?!this.state.expedition:!this.state.battle,'队伍执行任务中，归队后可调整。');
  const team=this.state[kind];
  if(id){this.require(this.disciples.find(id)&&!this.busy(id),'这位弟子正在执行任务，暂不可选择。');this.require(!team.some((other,i)=>other===id&&i!==slot),'该弟子已在其他席位，不能重复上阵。');}
  while(team.length<=slot)team.push('');team[slot]=id;return id?'弟子已就位。':'已清空该席位。';
 });}
 exploreRoute=1;
 explorationChances(now=Date.now()){return recoveredExplorationChances(this.state.explorationChances,now);}
 grantExplorationChance(now=Date.now(),actionId:string){return this.run(()=>{
  this.require(integer(now,Number.MAX_SAFE_INTEGER),'时间异常');this.require(typeof actionId==='string'&&!!actionId,'转发记录无效。');
  const chances=this.explorationChances(now);this.require(chances.count<MAX_EXPLORATION_CHANCES,`探索机会已满，最多存储 ${MAX_EXPLORATION_CHANCES} 次。`);
  chances.count++;if(chances.count===MAX_EXPLORATION_CHANCES)chances.nextRecoveryAt=0;
  this.state.explorationChances=chances;return '探索机会 +1';
 },actionId);}
 explorationRequirement(map:number,id=this.state.squad[0]){
  if(!integer(map,EXPLORATION_AREAS.length-1))return '游历地点无效。';
  const d=this.disciples.find(id);if(!d)return '请先选择一名游历弟子。';
  const area=EXPLORATION_AREAS[map],current=this.cultivation(d.id);
  return realmIndex(current.majorRealm)<area.realmIndex?`${area.name}需要${REALM_NAMES[MAJOR_REALMS[area.realmIndex]]}境界，当前${realmName(current)}。`:'';
 }
 startExplore(map:number,now=Date.now(),route=this.exploreRoute,actionId?:string){return this.run(()=>{
  this.require(integer(map,EXPLORATION_AREAS.length-1)&&integer(route,2),'游历路线无效');this.require(integer(now,Number.MAX_SAFE_INTEGER),'时间异常');
  this.require(!this.state.expedition,'已有弟子在外，归来领取后再派遣。');const d=this.disciples.find(this.state.squad[0]);this.require(d&&!this.busy(d.id),'请先选择一名空闲弟子。');
  const area=EXPLORATION_AREAS[map],r=EXPLORATION_ROUTES[route],duration=r.minutes*60000,events:ExplorationEvent[]=[];
  const requirement=this.explorationRequirement(map,d.id);this.require(!requirement,requirement);
  const chances=this.explorationChances(now);this.require(chances.count>0,'探索机会不足，每半小时恢复 1 次，也可转发小游戏获得。');
  if(chances.count===MAX_EXPLORATION_CHANCES)chances.nextRecoveryAt=now+EXPLORATION_RECOVERY_MS;
  chances.count--;this.state.explorationChances=chances;
  const unit=()=>Math.max(0,Math.min(.999999999,this.random()));
  const lowRealm=Math.max(0,area.realmIndex-realmIndex(this.cultivation(d.id).majorRealm));
  let futureXp=area.xp*r.rewardMultiplier,stopped=false;
  for(let i=0;i<r.nodes;i++){
   const at=now+Math.round(duration*(i+1)/r.nodes),u=unit();let type:ExplorationEvent['type']='gather';
   const artifactChance=Math.min(.55,area.artifactChance*r.rareMultiplier*luckArtifactMultiplier(d.luck)),rareScale=.75+(d.luck-1)/99*.75;
   if(u<artifactChance)type='artifact';else if(u<artifactChance+.15*r.rareMultiplier*rareScale)type='cultivation';else if(u<artifactChance+.24*r.rareMultiplier*rareScale)type='rare';else if(u<artifactChance+.40)type='path';else if(u<artifactChance+.40+r.risk)type='danger';
   const xp=Math.round(area.xp/r.nodes*r.rewardMultiplier*(type==='cultivation'?1.2:type==='rare'?.7:type==='path'?.5:.25));
   const herbs=Math.round(area.herbs/r.nodes*r.rewardMultiplier*(type==='gather'?1.8:type==='rare'?1.2:type==='path'?.8:.35));
   const stones=Math.round(area.stones/r.nodes*r.rewardMultiplier*(type==='gather'?1.2:type==='rare'?1.4:.5));
   const failure=type==='danger'&&unit()<Math.min(.9,r.risk+lowRealm*.18);
   const actualXp=failure?Math.round(xp*.3):xp,actualHerbs=failure?Math.round(herbs*.4):herbs;
   let title=type==='artifact'?'法宝奇遇':eventTitle(type,d.path,unit),detail=type==='danger'?(failure?'涉险失利，舍弃部分采集，平安归来。':'化险为夷，带回沿途所得。'):'山河有灵，游历所得已记入见闻。';
   const material=rollMaterial(map,unit),count=failure?0:Math.max(0,Math.round(material.count*r.rewardMultiplier*(type==='rare'?1.8:type==='gather'?1.2:type==='cultivation'?.5:1)));
   const event:ExplorationEvent={node:i+1,at,type,title,detail,stones,herbs:actualHerbs,xp:actualXp,materials:count?{[material.id]:count}:{},dangerFailure:failure};
   if(type==='gather')event.title='采得'+materialName(material.id);
   if(type==='artifact'){event.artifact=rollArtifact(d.path,map,route,d.luck,unit);event.title=ARTIFACTS.find(a=>a.id===event.artifact!.id)!.name+' · 法宝奇遇';}
   events.push(event);futureXp+=actualXp;
   if(failure&&lowRealm>=2&&i<r.nodes-2&&unit()<.25){stopped=true;break;}
  }
  if(stopped){const last=events[events.length-1];last.detail+=' 险路封闭，提前结束后续节点。';}
  const t=JSON.parse(JSON.stringify(this.cultivation(d.id))) as CultivationState;gainCultivation(t,this.cultivationGain(d.id,Math.round(futureXp)));
  if(readyToBreakthrough(t)&&unit()<Math.min(.8,area.breakthroughChance*r.rareMultiplier*luckOpportunityMultiplier(d.luck))){const last=[...events].reverse().find(e=>e.type!=='artifact')??events[events.length-1];last.type='breakthrough';last.artifact=undefined;last.title='破境机缘 · 大道顿悟';last.detail='游历获得当前境界破境感悟 +5%；仍需主动突破。';}
  const materials=emptyMaterials();for(const e of events)for(const id of MATERIALS.map(m=>m.id))materials[id]+=e.materials[id]??0;
  const reward={stones:events.reduce((n,e)=>n+e.stones,0),herbs:events.reduce((n,e)=>n+e.herbs,0),xp:Math.round(area.xp*r.rewardMultiplier)+events.reduce((n,e)=>n+e.xp,0),materials};
  this.state.expedition={map,route,ids:[d.id],startedAt:now,endsAt:now+duration,events,reward,event:'游历见闻已记录'};
  // This material is a guaranteed trip reward, unaffected by dangerous-node losses.
  delete (this.state.expedition.reward.materials as Partial<typeof materials>).spirit_crystal;
  addEquipmentCrystals(this.state.expedition);
  return `${d.name} 已启程前往${area.name} · ${r.name}，预计 ${r.minutes} 分钟。`;
 },actionId);}
 private reward(r:Reward){this.alchemy.state.stones=Math.min(1e9,this.alchemy.state.stones+r.stones);this.alchemy.state.herbs=Math.min(1e9,this.alchemy.state.herbs+r.herbs);this.disciples.state.tokens=Math.min(9999,this.disciples.state.tokens+r.tokens);}
 collectExplore(now=Date.now(),actionId?:string){return this.run(()=>{
  const j=this.state.expedition;this.require(integer(now,Number.MAX_SAFE_INTEGER)&&j&&now>=j.endsAt,'游历尚未完成或已领取。');
  const d=this.disciples.find(j.ids[0]);this.require(d,'游历弟子已不存在。');const multiplier=traitModifiers(d.trait).explorationRewardMultiplier===2?2:1;
  const stones=j.reward.stones*multiplier,herbs=j.reward.herbs*multiplier,xp=j.reward.xp*multiplier;
  const beforeCultivation=JSON.parse(JSON.stringify(this.cultivation(d.id))) as CultivationState;
  this.reward({stones,herbs,tokens:0,xp:0});for(const id of MATERIALS.map(m=>m.id))this.alchemy.state.materials[id]=Math.min(1e9,this.alchemy.state.materials[id]+j.reward.materials[id]*multiplier);this.gainXp(d.id,xp);
  const acquired:string[]=[];for(const e of j.events)if(e.artifact){const uid='a'+this.state.nextArtifactSerial++;this.state.artifacts.push({uid,...e.artifact,obtainedAt:now});acquired.push(ARTIFACT_QUALITY_NAMES[e.artifact.quality]+' · '+artifactDefinition(e.artifact.id)!.name);}
  let breakthrough='';if(j.events.some(e=>e.type==='breakthrough')&&readyToBreakthrough(this.cultivation(d.id))){const t=this.cultivation(d.id),before=t.breakthroughInsightBonus;t.breakthroughInsightBonus=Math.min(.25,Math.round((before+.05)*100)/100);breakthrough=`\n破境机缘：感悟 +${Math.round((t.breakthroughInsightBonus-before)*100)}%，请主动突破`;}
  this.state.explored++;this.state.expedition=null;
  const afterCultivation=this.cultivation(d.id),overflow=Math.max(0,afterCultivation.cultivationOverflow-beforeCultivation.cultivationOverflow),stageChange=realmName(afterCultivation)!==realmName(beforeCultivation)?`\n境界阶段：${realmName(beforeCultivation)} → ${realmName(afterCultivation)}`:'',materialText=MATERIALS.filter(m=>j.reward.materials[m.id]).map(m=>`${m.name} +${j.reward.materials[m.id]*multiplier}`).join(' · ');
  return `${d.name} 游历归来\n修为 +${this.cultivationGain(d.id,xp)}${overflow?` · 瓶颈待吸收 +${overflow}`:''}${stageChange}${breakthrough}${acquired.length?'\n法宝：'+acquired.join('、'):''}${materialText?'\n'+materialText:''}\n灵草 +${herbs} · 灵石 +${stones}`;
 },actionId);}
 equipArtifact(id:string,uid:string|null){return this.run(()=>{const d=this.disciples.find(id);this.require(d&&!this.busy(id),'请选择空闲弟子。');if(uid){const item=this.state.artifacts.find(a=>a.uid===uid),def=item&&artifactDefinition(item.id);this.require(item&&def,'法宝不在宗门仓库。');this.require(def.path===d.path,'道途不符，无法装备此法宝。');this.require(!this.disciples.state.disciples.some(v=>v.id!==id&&v.artifactId===uid),'法宝已由其他弟子装备。');}d.artifactId=uid;return uid?'法宝已装备。':'法宝已卸下。';});}
 train(id:string,pill:boolean,actionId?:string){return this.run(()=>{
  const d=this.disciples.find(id);this.require(d&&!this.busy(id),'请先选择空闲弟子。');const state=this.cultivation(id);this.require(state.majorRealm!=='immortal','已飞升成仙。');this.require(!readyToBreakthrough(state),'修为已满，请先突破大境界。');
  let base=40;
  if(pill){const q=this.consume('qi');base=[300,600,1200,2400][PILL_QUALITIES.indexOf(q)];}else{this.require(this.alchemy.state.stones>=100,'灵石不足，需要 100 灵石。');this.alchemy.state.stones-=100;}
  const amount=this.cultivationGain(id,base),before=realmName(state);this.gainXp(id,base);return `${d.name} 修为 +${amount}${realmName(this.cultivation(id))!==before?' · 晋升至 '+realmName(this.cultivation(id)):''}${readyToBreakthrough(this.cultivation(id))?' · 修为已满，等待突破':''}`;
 },actionId);}
 breakthroughCost(id:string){const rank=realmIndex(this.cultivation(id).majorRealm)+1;return {stones:200*rank*rank,herbs:8*rank};}
 breakthroughTrial(id:string){return breakthroughTrial(this.world,this.cultivation(id).majorRealm);}
 breakthrough(id:string,pillQuality?:typeof PILL_QUALITIES[number],actionId?:string):Result<{success:boolean;from:string;to:string;before:{maxHp:number;attack:number};after:{maxHp:number;attack:number};chance:number;insight:number;insightGain:number}>{
  let outcome:{success:boolean;from:string;to:string;before:{maxHp:number;attack:number};after:{maxHp:number;attack:number};chance:number;insight:number;insightGain:number}|undefined;
  const result=this.run(()=>{const d=this.disciples.find(id);this.require(d&&!this.busy(id),'请先选择空闲弟子。');const state=this.cultivation(id);this.require(readyToBreakthrough(state),'当前境界修为尚未达到突破要求。');
   const trial=this.breakthroughTrial(id);this.require(trial?.cleared,trial?.reason||'当前境界无法继续突破。');
   this.require(!pillQuality||PILL_QUALITIES.includes(pillQuality),'破境丹品质无效。');const force=traitModifiers(d.trait).forceBreakthroughSuccess;this.require((!force&&breakthroughChance(state,d.talent,d.trait)<1)||!pillQuality,'当前突破必成，无需使用破境丹。');
   if(pillQuality)this.require(this.alchemy.state.inventory.break[pillQuality]>0,'所选破境丹库存不足。');const cost=this.breakthroughCost(id);this.require(this.alchemy.state.stones>=cost.stones&&this.alchemy.state.herbs>=cost.herbs,'突破材料不足。');
   const before=realmStats(state,d.talent),from=realmName(state),to=MAJOR_REALMS[realmIndex(state.majorRealm)+1],bonus=pillQuality?BREAKTHROUGH_PILL_BONUS[PILL_QUALITIES.indexOf(pillQuality)]:0,chance=breakthroughChance(state,d.talent,d.trait,bonus),priorInsight=state.breakthroughInsightBonus;
   this.alchemy.state.stones-=cost.stones;this.alchemy.state.herbs-=cost.herbs;if(pillQuality)this.alchemy.state.inventory.break[pillQuality]--;
   const success=resolveBreakthrough(state,d.talent,d.trait,this.random,bonus);this.state.training[id]=state;outcome={success,from,to:to==='immortal'?'飞升成仙':realmName({...state,majorRealm:to,stage:'early'}),before,after:realmStats(state,d.talent),chance,insight:state.breakthroughInsightBonus,insightGain:success?0:state.breakthroughInsightBonus-priorInsight};
   return success?'突破成功':outcome.insightGain?'突破未成，获得破境感悟 +5%':'突破未成，破境感悟已达上限';
  },actionId);return result.ok?{ok:true,value:outcome!}:result;
 }
 private consume(id:RecipeId){const q=PILL_QUALITIES.find(q=>this.alchemy.state.inventory[id][q]>0);this.require(q,'丹药不足，请先到炼丹房炼制。');this.alchemy.state.inventory[id][q]--;return q;}
 claimIncome(now=Date.now()){return this.run(()=>{
  this.require(integer(now,Number.MAX_SAFE_INTEGER),'时间异常');const minutes=income(this.state.incomeAt,now);this.require(minutes>0,'静修收益每分钟结算，最多累积八小时。');
  const herbs=Math.floor(minutes/60);this.reward({stones:minutes*5,herbs,tokens:0,xp:0});this.state.incomeAt=now-(now-this.state.incomeAt)%60000;return `宗门静修 ${minutes} 分钟\n灵石 +${minutes*5} · 灵草 +${herbs}`;
 });}
 saveSettings(music:boolean,sound:boolean){return this.run(()=>{this.state.music=music;this.state.sound=sound;return '设置已保存';});}
 private fighter(d:Disciple):Fighter {const stats=this.combatSnapshot?.(d.id)??combatStats(d,this.cultivation(d.id));return {id:d.id,name:d.name,root:d.root,hp:stats.maxHp,maxHp:stats.maxHp,mp:3,attack:stats.attack,defense:stats.defense,guard:false};}
 startBattle(stage:number){return this.run(()=>{
  this.require(integer(stage,2),'副本无效');this.require(!this.state.battle,'已有试炼进行中。');this.require(stage<=this.state.cleared,'请先通关前一副本。');
  const team=this.state.formation.map(id=>this.disciples.find(id));this.require(team.length===5&&team.every(d=>d&&!this.busy(d.id)),'需要五名空闲弟子，请招募并编队。');
  const lv=DUNGEONS[stage].level;const enemies=ROOTS.map((root,i):Fighter=>({id:'e'+i,name:['金卫','木灵','水魄','火鸦','土傀'][i],root,hp:130+lv*45,maxHp:130+lv*45,mp:3,attack:28+lv*8,defense:8+lv*3,guard:false}));
  this.state.battle={stage,round:1,friends:team.map(d=>this.fighter(d!)),enemies,acted:[],log:['试炼开始。前两席守前排；击破前排后可攻后排。'],result:'playing'};return '入阵成功，选择敌方目标与本回合行动。';
 });}
 actor(){return this.state.battle?.friends.find(f=>f.hp>0&&!this.state.battle!.acted.includes(f.id));}
 private log(b:Battle,text:string){b.log.push(text);b.log=b.log.slice(-7);}
 targets(team:Fighter[]){const front=team.slice(0,2).filter(f=>f.hp>0);return front.length?front:team.filter(f=>f.hp>0);}
 private hit(b:Battle,from:Fighter,to:Fighter,power:number){const strong=overcomes[from.root]===to.root,weak=overcomes[to.root]===from.root;const damage=Math.max(1,Math.round((from.attack*power-to.defense)*(strong?1.35:weak?.8:1)*(to.guard?.5:1)));to.hp=Math.max(0,to.hp-damage);this.log(b,`${from.name} → ${to.name} −${damage}${strong?' · 克制':''}`);}
 act(action:string,target:string){return this.run(()=>{
  const b=this.state.battle;this.require(b?.result==='playing','当前没有进行中的战斗。');const actor=this.actor();this.require(actor,'没有可行动弟子。');
  this.require(['attack','skill','guard','heal','focus'].includes(action),'行动无效');const candidates=this.targets(b.enemies),enemy=candidates.find(f=>f.id===target)??candidates[0];this.require(enemy,'敌人已全部退场。');
  if(action==='attack'){this.hit(b,actor,enemy,1);actor.mp=Math.min(5,actor.mp+1);}
  if(action==='guard'){actor.guard=true;actor.mp=Math.min(5,actor.mp+1);this.log(b,actor.name+' 守势：本回合减伤 50%');}
  if(action==='heal'){const q=this.consume('return');actor.hp=Math.min(actor.maxHp,actor.hp+Math.round(actor.maxHp*(.35+.15*PILL_QUALITIES.indexOf(q))));this.log(b,actor.name+' 服用回元丹，恢复气血');}
  if(action==='focus'){this.consume('heart');actor.mp=5;this.log(b,actor.name+' 服用凝神丹，灵力回满');}
  if(action==='skill'){
   this.require(actor.mp>=2,'灵力不足，普攻或守势可恢复。');actor.mp-=2;
   if(actor.root==='木'){const ally=[...b.friends].filter(f=>f.hp>0).sort((a,c)=>a.hp/a.maxHp-c.hp/c.maxHp)[0];ally.hp=Math.min(ally.maxHp,ally.hp+actor.attack*2);this.log(b,actor.name+' · 青木回春，治疗 '+ally.name);}
   else if(actor.root==='土'){b.friends.filter(f=>f.hp>0).forEach(f=>f.guard=true);this.log(b,actor.name+' · 山岳护阵，全队减伤');}
   else if(actor.root==='火'||actor.root==='水'){b.enemies.filter(f=>f.hp>0).forEach(f=>this.hit(b,actor,f,actor.root==='火'?.85:.7));if(actor.root==='水')actor.guard=true;}
   else this.hit(b,actor,enemy,2.2);
  }
  b.acted.push(actor.id);
  if(b.enemies.every(f=>!f.hp)){b.result='win';this.log(b,'试炼告捷！领取战利品后弟子归队。');return '试炼胜利';}
  if(!this.actor()){
   b.enemies.filter(f=>f.hp>0).forEach(f=>{const targets=this.targets(b.friends);if(!targets.length)return;const target=[...targets].sort((a,c)=>a.hp-c.hp)[0];this.hit(b,f,target,b.round%3===0?1.5:1);});
   if(b.friends.every(f=>!f.hp)||b.round>=50){b.result='lose';this.log(b,'本次试炼未通过，弟子可安全归宗。');}
   else {b.round++;b.acted=[];b.friends.forEach(f=>f.guard=false);this.log(b,`第 ${b.round} 回合`);}
  }
  return b.result==='lose'?'试炼失利，可归宗培养后再战。':'行动已结算';
 });}
 finishBattle(retreat=false,actionId?:string){return this.run(()=>{
  const b=this.state.battle;this.require(b,'没有可结算的试炼。');this.require(retreat||b.result!=='playing','试炼尚未结束。');let message='弟子已安全归宗，本次未获战利品。';
  if(!retreat&&b.result==='win'){const r=DUNGEONS[b.stage];this.reward({stones:r.stones,herbs:r.herbs,tokens:2,xp:0});b.friends.forEach(f=>this.gainXp(f.id,100+b.stage*80));this.state.cleared=Math.max(this.state.cleared,b.stage+1);message=`试炼告捷\n灵石 +${r.stones} · 灵草 +${r.herbs} · 招募令 +2\n每人基础修为 +${100+b.stage*80}`;}
  this.state.battle=null;return message;
 },actionId);}
}
