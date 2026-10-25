import {AdventureStore} from '../progression/AdventureStore';
import {ROGUE_SAVE_KEY as KEY} from '../progression/BreakthroughTrial';
import {RecipeId,PillQuality,PILL_QUALITIES,CULTIVATION_PILLS,DUNGEON_PILLS} from '../alchemy/AlchemyData';
import {CombatSnapshot} from './RogueData';
import {artifactDefinition} from '../progression/ArtifactData';
import {realmIndex,realmStats,readyToBreakthrough} from '../progression/RealmData';
import {DUNGEONS,DUNGEON_IDS,DungeonId,dungeonUnlocked} from './DungeonConfig';
import {ARTIFACT_QUALITIES,ARTIFACT_QUALITY_NAMES,qualityIndex} from '../progression/ArtifactData';
import {EquipmentSlot,EquipmentLoadout,EQUIPMENT_SLOTS,createEquipmentLoadout,validEquipmentLoadout,equipmentDefinition,equipmentStats,equipmentUpgradeCost,equipmentBreakthroughCost} from '../progression/EquipmentData';
export interface Growth {bonusAttack:number;bonusHp:number;uses:Record<string,number>}
export interface Loadout {growth:Growth;equipment?:EquipmentLoadout}
export interface Carry {id:RecipeId;quality:PillQuality;count:number}
interface RogueSave {version:3;profiles:Record<string,Loadout>;clears:number;clearedDungeons?:Partial<Record<DungeonId,number>>;serial:number;pending:{id:number;discipleId:string;carry:Carry[];dungeonId?:DungeonId}|null}
export class RogueStore {
 state:RogueSave={version:3,profiles:{},clears:0,serial:1,pending:null};notice='';migrated=false;
 constructor(public adventure:AdventureStore){
  try{const raw=adventure.world.getItem(KEY);if(raw){
   const old=JSON.parse(raw),s=old.version===1||old.version===2?{version:3,profiles:Object.fromEntries(Object.entries(old.profiles??{}).map(([id,p]:[string,any])=>[id,{growth:p.growth}])),clears:old.clears,clearedDungeons:old.clearedDungeons,serial:old.serial,pending:old.pending}:old;
   // A running fight is never restored from cached combat stats. Keep only the
   // settlement receipt so its remaining pills can still be recovered once.
   if(s?.version===3){
    delete s.snapshot;delete s.combatSnapshot;delete s.run;
    if(s.pending&&typeof s.pending==='object'){delete s.pending.snapshot;delete s.pending.combatSnapshot;delete s.pending.run;}
   }
   if(!this.valid(s))throw Error('秘境存档异常');this.state=s;this.migrated=old.version!==3||JSON.stringify(s)!==raw;
  }}catch{this.notice='秘境记录异常，原存档已保留。';}
  adventure.combatSnapshot=id=>this.snapshot(id);
 }
 private valid(s:RogueSave){return s&&s.version===3&&Number.isSafeInteger(s.serial)&&s.serial>=1&&Number.isSafeInteger(s.clears)&&s.clears>=0&&(!s.clearedDungeons||Object.entries(s.clearedDungeons).every(([id,n])=>DUNGEON_IDS.includes(id as DungeonId)&&Number.isSafeInteger(n)&&n>=0))&&s.profiles&&Object.entries(s.profiles).every(([id,p])=>/^d\d+$/.test(id)&&p&&p.growth&&[p.growth.bonusAttack,p.growth.bonusHp,...Object.values(p.growth.uses)].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1e9)&&(p.equipment===undefined||validEquipmentLoadout(p.equipment)))&&(!s.pending||(Number.isSafeInteger(s.pending.id)&&/^d\d+$/.test(s.pending.discipleId)&&(!s.pending.dungeonId||DUNGEON_IDS.includes(s.pending.dungeonId))&&Array.isArray(s.pending.carry)&&s.pending.carry.every(c=>DUNGEON_PILLS.includes(c.id)&&PILL_QUALITIES.includes(c.quality)&&Number.isInteger(c.count)&&c.count>=0&&c.count<=3)));}
 transaction(work:()=>string,actionId?:string){const prev=this.state;this.state=JSON.parse(JSON.stringify(prev));const r=this.adventure.run(()=>{if(this.notice)throw Error(this.notice);const message=work();if(!this.valid(this.state))throw Error('秘境存档校验失败');this.adventure.world.setItem(KEY,JSON.stringify(this.state));return message;},actionId);if(!r.ok)this.state=prev;return r;}
 profile(id:string):Loadout {const saved=this.state.profiles[id];if(saved)return saved;return {growth:{bonusAttack:0,bonusHp:0,uses:{}}};}
 private edit(id:string){if(!this.adventure.disciples.find(id)||this.adventure.busy(id)||this.state.pending?.discipleId===id)throw Error('请选择空闲弟子。');return this.state.profiles[id]??(this.state.profiles[id]=this.profile(id));}
 equipment(id:string):EquipmentLoadout {return JSON.parse(JSON.stringify(this.profile(id).equipment??createEquipmentLoadout()));}
 equipmentBaseStats(id:string){const d=this.adventure.disciples.find(id);if(!d)throw Error('未找到弟子');return realmStats(this.adventure.cultivation(id),d.talent);}
 equipmentBonuses(id:string){return equipmentStats(this.equipment(id),this.equipmentBaseStats(id));}
 /** Dismissal and all references are committed together; equipped artifacts remain in the warehouse. */
 dismissDisciple(id:string,actionId?:string){return this.transaction(()=>{
  const disciples=this.adventure.disciples,guard=disciples.mutationGuard()||disciples.dismissalGuard(id);
  if(guard)throw Error(guard);const d=disciples.find(id);if(!d)throw Error('未找到这位弟子。');
  if(d.locked)throw Error('弟子已受保护，请先解除保护。');if(disciples.state.disciples.length<=1)throw Error('宗门至少需要保留一名弟子。');
  if(this.adventure.busy(id)||this.state.pending?.discipleId===id)throw Error('该弟子正在执行任务，归队后才能遣散。');
  disciples.state.disciples=disciples.state.disciples.filter(other=>other.id!==id);
  delete this.state.profiles[id];delete this.adventure.state.training[id];
  this.adventure.state.squad=this.adventure.state.squad.filter(other=>other!==id);
  this.adventure.state.formation=this.adventure.state.formation.filter(other=>other!==id);
  return `${d.name} 已离宗${d.artifactId?'，法宝已归还宗门仓库':''}。`;
 },actionId);}
 upgradeEquipment(id:string,slot:EquipmentSlot,actionId?:string){return this.transaction(()=>{
  if(!EQUIPMENT_SLOTS.includes(slot))throw Error('装备部位无效。');const p=this.edit(id);p.equipment??=createEquipmentLoadout();const item=p.equipment[slot],cost=equipmentUpgradeCost(item,slot);
  if(!cost)throw Error(item.quality==='红'?'装备已达到至宝 10 级。':'装备已满级，请先突破品阶。');if(this.adventure.alchemy.state.stones<cost)throw Error(`灵石不足，需要 ${cost} 灵石。`);
  this.adventure.alchemy.state.stones-=cost;item.level++;return `${equipmentDefinition(slot,this.adventure.disciples.find(id)!.path).name} · ${ARTIFACT_QUALITY_NAMES[item.quality]} ${item.level} 级，灵石 −${cost}`;
 },actionId);}
 breakthroughEquipment(id:string,slot:EquipmentSlot,actionId?:string){return this.transaction(()=>{
  if(!EQUIPMENT_SLOTS.includes(slot))throw Error('装备部位无效。');const p=this.edit(id);p.equipment??=createEquipmentLoadout();const item=p.equipment[slot],cost=equipmentBreakthroughCost(item);
  if(!cost)throw Error(item.quality==='红'?'已达到最高品阶，无法继续突破。':'装备需要达到 10 级才能突破。');if(this.adventure.alchemy.state.materials.spirit_crystal<cost)throw Error(`淬灵晶不足，需要 ${cost} 颗，可通过秘境或山河游历获取。`);
  this.adventure.alchemy.state.materials.spirit_crystal-=cost;item.quality=ARTIFACT_QUALITIES[qualityIndex(item.quality)+1];item.level=1;return `${equipmentDefinition(slot,this.adventure.disciples.find(id)!.path).name}突破成功 · ${ARTIFACT_QUALITY_NAMES[item.quality]} 1 级`;
 },actionId);}
 equip(id:string,uid:string|null){return this.adventure.equipArtifact(id,uid);}
 use(id:string,pill:RecipeId,q:PillQuality,actionId?:string){return this.transaction(()=>{const p=this.edit(id),a=this.adventure,state=a.cultivation(id);if(!CULTIVATION_PILLS.includes(pill)||!PILL_QUALITIES.includes(q))throw Error('培养丹无效。');if(pill==='break')throw Error('破境丹只能在大境界突破界面使用。');if(state.majorRealm==='immortal'||readyToBreakthrough(state))throw Error('请先完成大境界突破。');if(a.alchemy.state.inventory[pill][q]<1)throw Error('培养丹不足。');const key=realmIndex(state.majorRealm)+':'+pill,n=p.growth.uses[key]??0,qi=PILL_QUALITIES.indexOf(q);if(pill==='body'||pill==='blood'){if(n>=10)throw Error('该丹药每个大境界最多使用10次。');if(pill==='body')p.growth.bonusAttack+=[2,4,7,10][qi];else p.growth.bonusHp+=[20,40,70,100][qi];}else a.gainXp(id,[300,600,1200,2400][qi]);p.growth.uses[key]=n+1;a.alchemy.state.inventory[pill][q]--;return '服丹成功，成长已永久保存。';},actionId);}
 snapshot(id:string):CombatSnapshot {const d=this.adventure.disciples.find(id);if(!d)throw Error('未找到弟子');const p=this.profile(id),state=this.adventure.cultivation(id),base=realmStats(state,d.talent),gear=this.equipmentBonuses(id),item=this.adventure.state.artifacts.find(a=>a.uid===d.artifactId),def=item&&artifactDefinition(item.id);if(item&&def?.path!==d.path)throw Error('道途不符的法宝不能进入副本。');return {discipleId:id,name:d.name,path:d.path,majorRealm:state.majorRealm,stage:state.stage,talent:d.talent,maxHp:base.maxHp+p.growth.bonusHp+gear.bonusHp,attack:base.attack+p.growth.bonusAttack+gear.bonusAttack,defense:base.defense,moveSpeed:base.moveSpeed,artifactId:item?.id??null,artifactQuality:item?.quality??null,traitId:d.trait,permanentAttackBonus:p.growth.bonusAttack,permanentHpBonus:p.growth.bonusHp,equipmentAttackBonus:gear.bonusAttack,equipmentHpBonus:gear.bonusHp,luck:d.luck,damageTaken:1,rareDrop:0};}
 start(id:string,carry:Carry[],dungeonId:DungeonId='qi_refining',actionId?:string){let snapshot:CombatSnapshot|undefined;const result=this.transaction(()=>{this.edit(id);if(this.state.pending)throw Error('请先结算或放弃上一场秘境。');if(!DUNGEON_IDS.includes(dungeonId)||!dungeonUnlocked(this.adventure.cultivation(id).majorRealm,dungeonId))throw Error('该弟子尚未达到副本境界。');if(carry.length>3||new Set(carry.map(c=>c.id)).size!==carry.length)throw Error('最多携带3种秘境丹。');for(const c of carry){if(!DUNGEON_PILLS.includes(c.id)||!PILL_QUALITIES.includes(c.quality)||!Number.isInteger(c.count)||c.count<1||c.count>3||this.adventure.alchemy.state.inventory[c.id][c.quality]<c.count)throw Error('携带丹药无效或库存不足。');}snapshot=this.snapshot(id);for(const c of carry)this.adventure.alchemy.state.inventory[c.id][c.quality]-=c.count;const remaining:Carry[]=JSON.parse(JSON.stringify(carry));for(const c of remaining)if(c.id==='ward'||c.id==='war')c.count--;this.state.pending={id:this.state.serial++,discipleId:id,carry:remaining,dungeonId};return '踏入'+DUNGEONS[dungeonId].name;},actionId);return {result,snapshot};}
 spendPending(index:number,actionId?:string){return this.transaction(()=>{const pending=this.state.pending,c=pending?.carry[index];if(!c||c.count<1||!['heal','burst'].includes(c.id))throw Error('可用秘境丹不足。');c.count--;return '丹药已使用。';},actionId);}
 settle(win:boolean,kills:number,remaining:Carry[],runId:number,extraHerbs=0){return this.transaction(()=>{
  const p=this.state.pending;if(!p||p.id!==runId)throw Error('该场秘境已经结算。');
  if(!Number.isSafeInteger(kills)||kills<0||!Number.isFinite(extraHerbs))throw Error('秘境结算数值无效。');
  if(remaining.length!==p.carry.length||remaining.some((c,i)=>c.id!==p.carry[i].id||c.quality!==p.carry[i].quality||c.count!==p.carry[i].count))throw Error('携带丹药状态不一致，请刷新后处理秘境。');
  const stones=win?800+Math.min(500,kills):Math.min(250,kills*2),herbs=Math.min(15,Math.max(0,Math.floor(extraHerbs))),dungeonId=p.dungeonId??'qi_refining',crystals=win?({qi_refining:3,foundation:5,golden_core:8,nascent_soul:12,spirit_transformation:16,integration:20,tribulation:24,mahayana:28} satisfies Record<DungeonId,number>)[dungeonId]:0;
  this.adventure.alchemy.state.stones=Math.min(1e9,this.adventure.alchemy.state.stones+stones);this.adventure.alchemy.state.herbs=Math.min(1e9,this.adventure.alchemy.state.herbs+herbs);
  if(win){this.state.clears++;this.state.clearedDungeons??={};this.state.clearedDungeons[dungeonId]=(this.state.clearedDungeons[dungeonId]??0)+1;this.adventure.alchemy.state.materials.spirit_crystal=Math.min(1e9,this.adventure.alchemy.state.materials.spirit_crystal+crystals);this.adventure.disciples.state.tokens=Math.min(9999,this.adventure.disciples.state.tokens+2);this.adventure.gainXp(p.discipleId,300);}
  for(const c of p.carry){if(!DUNGEON_PILLS.includes(c.id)||!PILL_QUALITIES.includes(c.quality)||!Number.isInteger(c.count)||c.count<0||c.count>3)throw Error('丹药结算异常');this.adventure.alchemy.state.inventory[c.id][c.quality]+=c.count;}
  this.state.pending=null;return `灵石 +${stones} · 灵草 +${herbs}${win?` · 招募令 +2 · 淬灵晶 +${crystals}`:''}\n未用秘境丹已归还`;
 },`dungeon:claim:${runId}`);}
 recover(){return this.transaction(()=>{const pending=this.state.pending;if(!pending)throw Error('没有中断的秘境。');for(const c of pending.carry)this.adventure.alchemy.state.inventory[c.id][c.quality]+=c.count;this.state.pending=null;return '中断的秘境已结束，未使用丹药已归还丹匣。';});}
}

