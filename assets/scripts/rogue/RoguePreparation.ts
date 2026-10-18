import {Element} from '../ui/HomeView';
import {ModulePage,MODULE_GOLD,MODULE_INK,MODULE_JADE} from '../ui/ModuleTheme';
import {discipleArt} from '../disciple/DiscipleDossier';
import {realmName} from '../progression/RealmData';
import {ARTIFACT_QUALITY_NAMES,artifactArtCrop,artifactDefinition,artifactDescriptions} from '../progression/ArtifactData';
import {DUNGEONS,DUNGEON_IDS,DungeonId,dungeonUnlocked} from './DungeonConfig';
import {RogueStore} from './RogueStore';

/** Preparation uses the same live paper cards and landscape shell as the roster. */
export function roguePreparation(store:RogueStore,id:string,top:number,bottom:number,dungeonId:DungeonId):Element[]{
 const a=store.adventure,d=a.disciples.find(id)??a.disciples.state.disciples[0];
 const snap=store.snapshot(d.id),dungeon=DUNGEONS[dungeonId],p=new ModulePage(top,bottom);

 // The character illustration and the paper dossier remain separate from the world backdrop.
 p.panel('rogue-portrait-frame',24,0,336,485,'#F8F2E7',MODULE_GOLD);
 p.image('rogue-prep-portrait',discipleArt(d),29,5,326,475,{x:.015,y:0,w:.97,h:.90});
 p.paper('rogue-heading',375,0,351,108);
 p.text('rogue-title',dungeon.name,390,12,321,53,40,MODULE_INK,'center','brush');
 p.text('rogue-subtitle',`${Math.round(dungeon.duration/60)}分钟挑战 · 单弟子出战`,390,71,321,28,23);

 p.paper('rogue-prep-stats',375,125,351,360);
 p.text('rogue-name',d.name,393,144,315,58,43,MODULE_INK,'center','brush');
 p.tag('rogue-realm',`${realmName(a.cultivation(d.id))} · ${d.path}`,405,213,291,36,false);
 p.panel('rogue-stats-rule',399,271,303,1,'#C7A76870');
 p.panel('rogue-stats-gem',544,266,12,12,'#F7F3E8',MODULE_GOLD).points=[.5,0,1,.5,.5,1,0,.5];
 const stats=[{key:'health',label:'生命',value:snap.maxHp,icon:'heart' as const,x:397},{key:'attack',label:'攻击',value:snap.attack,icon:'sword' as const,x:563}];
 stats.forEach(stat=>{
  p.panel('rogue-stat-disc-'+stat.key,stat.x,300,57,57,'#DDE5D6',undefined,undefined,29);
  p.icon('rogue-stat-icon-'+stat.key,stat.icon,stat.x+8,308,41);
  p.text('rogue-stat-label-'+stat.key,stat.label,stat.x+62,298,84,28,23,MODULE_INK,'left');
  p.text('rogue-stat-value-'+stat.key,String(stat.value),stat.x+62,328,84,40,32,MODULE_INK,'left');
 });
 p.button('rogue-select','更换弟子',399,403,303,63,'rogue:menu:disciples');

 p.paper('rogue-dungeons',24,505,702,246);
 p.text('rogue-dungeons-title','◇  选择秘境  ◇',47,518,656,42,31,MODULE_INK,'center','brush');
 const crops=[{x:1/3,y:.04,w:1/3,h:.31},{x:1/3,y:.50,w:1/3,h:.30},{x:.46,y:.04,w:.20,h:.27}];
 DUNGEON_IDS.forEach((key,i)=>{
  const cfg=DUNGEONS[key],unlocked=dungeonUnlocked(snap.majorRealm,key),selected=key===dungeonId,x=39+i*229;
  const card=p.panel('dungeon-card-'+key,x,572,214,160,selected?MODULE_JADE:'#FAF6EAF5',selected?'#B98B38':MODULE_GOLD,unlocked?'rogue:dungeon:'+key:undefined,4);
  card.strokeWidth=selected?3:1.7;
  p.image('dungeon-scene-'+key,'gameplayAtlas',x+5,577,204,90,crops[i],unlocked?1:.50);
  if(!unlocked){
   p.panel('dungeon-locked-shade-'+key,x+5,577,204,90,'#233E3E3D');
   p.panel('dungeon-locked-seal-'+key,x+84,605,46,40,'#173E43DE',MODULE_GOLD,undefined,20);
   p.text('dungeon-locked-label-'+key,'封',x+86,607,42,34,23,'#F7EDCC');
  }
  p.text('dungeon-name-'+key,cfg.name,x+7,671,200,33,27,selected?'#FFF2D5':unlocked?MODULE_INK:'#6A7B79','center','brush');
  p.text('dungeon-duration-'+key,unlocked?`${Math.round(cfg.duration/60)}分钟 · ${selected?'已选中':'可挑战'}`:`需${key==='foundation'?'筑基':'金丹'}境界`,x+7,706,200,24,20,selected?'#E6DBB7':'#5C716B');
 });

 const equipped=a.state.artifacts.find(v=>v.uid===d.artifactId),def=equipped&&artifactDefinition(equipped.id);
 p.paper('artifact-slot',24,773,702,120).action='rogue:menu:artifacts';
 if(def)p.image('artifact-slot-model','artifactAtlas',44,781,126,103,artifactArtCrop(def.id),1,'contain');
 else p.icon('artifact-slot-icon','sword',69,800,69);
 p.text('artifact-slot-name',def?`${ARTIFACT_QUALITY_NAMES[equipped!.quality]} · ${def.name}`:'法宝槽 · 尚未装备',182,791,491,42,29,MODULE_INK,'left','brush');
 p.text('artifact-slot-effect',def?`${def.active} · ${artifactDescriptions(def,equipped!.quality).passive}`:'选择一件本职业法宝，与弟子一同入境',182,837,491,45,21,MODULE_INK,'left');
 p.text('artifact-slot-chevron','›',678,806,32,49,39);
 p.button('rogue-enter',store.state.pending?'处理未结算秘境':'进入 '+dungeon.name,105,919,540,76,store.state.pending?'rogue:recover':'rogue:start',true);
 return p.e;
}
