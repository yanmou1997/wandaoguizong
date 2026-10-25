import {Element} from '../ui/HomeView';
import {Disciple,TRAITS} from './DiscipleData';
import {DetailInfo,combatPower,combatStats} from './DisciplePresentation';
import {CultivationPage} from './CultivationPage';
import {ink,jade,muted,portrait} from './DiscipleTheme';
import {combatPowerBadge} from '../ui/CombatPowerBadge';
import {realmName} from '../progression/RealmData';
import {artifactDefinition,artifactDescriptions,artifactArtCrop,qualityIndex,ARTIFACT_QUALITIES,ARTIFACT_QUALITY_NAMES} from '../progression/ArtifactData';
import {EquipmentSlot,EquipmentItem,EQUIPMENT_SLOTS,createEquipmentLoadout,equipmentDefinition,equipmentPercent,equipmentStats,equipmentUpgradeCost,equipmentBreakthroughCost} from '../progression/EquipmentData';
import {attributeArt,equipmentArtCrop,equipmentAtlasCrop,equipmentCard,equipmentColor,equipmentDark,rarityPlaque,finishEquipmentLayout} from './EquipmentView';

type DossierStats=Pick<DetailInfo,'hp'|'maxHp'|'attack'|'defense'|'xp'|'cultivation'|'status'> & Partial<DetailInfo>;

function carvedAction(p:CultivationPage,id:string,label:string,x:number,y:number,w:number,h:number,action:string,danger=false,disabled=false){
 const points=[.06,0,.94,0,1,.22,1,.78,.94,1,.06,1,0,.78,0,.22];
 p.panel(id+'-shadow',x,y+5,w,h,danger?'#6F3028':'#1A3E37','#BDA36A',0);p.items[p.items.length-1].points=points;
 p.panel(id,x,y,w,h,danger?'#A74530':jade,'#F2D692',0,action,danger?['#6F211D','#C26736']:['#173E39','#387B67']);
 Object.assign(p.items[p.items.length-1],{points,disabled});
 p.panel(id+'-edge',x+5,y+5,w-10,h-10,'#FFFFFF00','#E4C17C',0);p.items[p.items.length-1].points=points;
 p.text(id+'-label',label,x+13,y+3,w-39,h-6,Math.min(31,h*.55),'#FFF0CB');p.items[p.items.length-1].font='brush';
 p.text(id+'-arrow','›',x+w-34,y+3,26,h-6,32,'#FFE4A3');
 if(disabled){p.items.find(e=>e.id===id)!.opacity=.65;p.items.find(e=>e.id===id+'-label')!.opacity=.7;}
}

/** Approved game-like disciple sheet; all names, values, equipment and actions are live. */
export function approvedDetail(d:Disciple,height:number,stats:DossierStats,contentBottom=height-32,topInset=0):Element[]{
 const p=new CultivationPage(),base=stats.baseStats??combatStats(d,stats.cultivation),loadout=stats.equipment??createEquipmentLoadout();
 const bonuses=stats.equipmentBonuses??equipmentStats(loadout,base),realm=realmName(stats.cultivation);
 const totalHp=stats.equipment?stats.maxHp:stats.maxHp+bonuses.bonusHp,totalAttack=stats.equipment?stats.attack:stats.attack+bonuses.bonusAttack;
 p.header('弟子详情','roster');
 p.tag('detail-attribute-help','属性说明 ›',535,90,180,34,'paper',23);p.items.find(e=>e.id==='detail-attribute-help')!.action='help:open:attributes';
 p.panel('detail-identity-mist',53,126,641,164,'#F7F5DE66',undefined,80);
 p.seal('detail-portrait-seal',151,206,214,true);
 p.image('detail-portrait',portrait(d),77,132,148,148,{crop:{x:.04,y:.005,w:.59,h:.39},fit:'cover',clipShape:'ellipse'});
 p.panel('detail-portrait-rim',76,131,150,150,'#FFFFFF00','#E9D59C',75);
 p.quality('detail-disciple-grade',d.quality,222,144,41,90,true);
 p.tag('detail-path',d.path,89,274,129,34,'jade',24);
 p.text('detail-name',d.name,280,128,348,65,Math.min(58,336/d.name.length),ink,'left');
 p.tag('detail-realm',realm,280,202,165,33,'paper',23);
 p.tag('detail-trait',TRAITS[d.trait].name,456,202,173,33,'paper',22);
 p.items.push(...combatPowerBadge('detail-power',stats.power??combatPower({attack:totalAttack,maxHp:totalHp}),280,246,294,58,{valueId:'detail-power-label'}));
 p.items.find(e=>e.id==='detail-trait')!.action='help:open:attributes:1';
 const status=stats.status==='宗门待命'||stats.status==='空闲'?'空闲':/主炉|炼丹/.test(stats.status)?'主炉中':/游历|探索/.test(stats.status)?'游历中':/副本|秘境/.test(stats.status)?'试炼中':'任务中';
 p.quality('detail-state-hanging','凡品',643,130,44,104,true);
 p.items.find(e=>e.id==='detail-state-hanging-label')!.text=status.split('').join('\n');
 p.items.find(e=>e.id==='detail-state-hanging-label')!.size=22;
 p.items.find(e=>e.id==='detail-state-hanging')!.fill=jade;
 carvedAction(p,'detail-dismiss','遣散',588,255,131,50,'dismiss:'+d.id,true);
 for(const [id,label,x] of [['detail-prev','‹',12],['detail-next','›',699]] as const){
  p.tag(id,label,x,196,39,51,'jade',34);p.items.find(e=>e.id===id)!.action=id;
  if((stats.count??2)<=1)p.items.find(e=>e.id===id)!.disabled=true;
 }
 (['talent','alchemy','luck'] as const).forEach((kind,i)=>{
  const x=49+i*236;
  p.panel('detail-aptitude-cloud-'+i,x,339,216,47,'#FFFBE5B0',undefined,24);
  p.panel('detail-aptitude-help-'+i,x,309,216,79,'#FFFFFF00',undefined,0,'help:open:attributes:'+(i===2?1:0));
  attributeArt(p,'detail-aptitude-art-'+i,kind,x-6,307,100);
  p.text('detail-aptitude-label-'+i,['天赋 ?','炼丹 ?','气运 ?'][i],x+94,319,106,30,25,ink,'left');
  p.text('detail-aptitude-value-'+i,String([d.talent,d.alchemy,d.luck][i]),x+94,349,106,39,33,ink,'left');
 });
 for(const [i,kind,value,bonus] of [[0,'hp',totalHp,bonuses.bonusHp],[1,'attack',totalAttack,bonuses.bonusAttack]] as const){
  const x=22+i*358;
  p.panel('detail-combat-plaque-'+i,x,404,348,70,'#174B44F0','#CDAE67',19,'help:open:attributes:2');
  p.panel('detail-combat-edge-'+i,x+4,408,340,62,'#FFFFFF00','#E9D7A0',16);
  attributeArt(p,'detail-combat-art-'+i,kind,x+8,394,83);
  p.text('detail-combat-value-'+i,(i?'攻击 ':'生命 ')+value,x+96,408,244,33,29,'#FFF4D4','left');
  p.text('detail-combat-bonus-'+i,'装备 +'+bonus,x+98,444,233,23,19,'#E9E7CA','left');
 }
 p.paper('detail-equipment-paper',22,487,706,507);
 p.heading('detail-equipment-title','随身装备',47,497,654);
 p.items=p.items.filter(e=>e.id!=='detail-equipment-title-line'&&e.id!=='detail-equipment-title-end');
 p.text('detail-equipment-hint','点击装备 · 升级 / 突破',306,502,390,28,19,ink,'left');
 EQUIPMENT_SLOTS.forEach((slot,i)=>equipmentCard(p,slot,d.path,loadout[slot],base,35+i%3*231,542+Math.floor(i/3)*217,218,207));
 p.text('detail-equipment-rule','初始凡品 Lv.1 · 每品阶 1–10 级',71,969,608,20,17,muted);

 const artifact=stats.artifact,def=artifact&&artifactDefinition(artifact.id);
 p.paper('detail-artifact-paper',22,1005,706,163);
 p.heading('detail-artifact-title','本命法宝',46,1015,657);
 if(artifact&&def){
  const descriptions=artifactDescriptions(def,artifact.quality),q=qualityIndex(artifact.quality);
  p.image('detail-artifact-model','artifactAtlas',34,1050,151,109,{crop:artifactArtCrop(def.id),fit:'contain'});
  rarityPlaque(p,'detail-artifact-grade',artifact.quality,204,1052,76,29,19);
  p.text('detail-artifact-name',def.name,292,1046,250,39,29,ink,'left');p.items[p.items.length-1].font='brush';
  p.tag('detail-artifact-no-upgrade','不可强化',580,1053,119,26,'paper',17);
  p.text('detail-artifact-active','入局主动 · '+def.active,206,1087,488,29,21,ink,'left');
  p.text('detail-artifact-cooldown','战斗中手动施放 · 冷却 '+def.cooldown[q]+' 秒',206,1117,488,24,17,muted,'left');
  p.text('detail-artifact-passive',def.passive+' · '+descriptions.passive,206,1140,362,23,descriptions.passive.length>20?15:17,ink,'left');
 }else{
  p.icon('detail-artifact-empty','gift',77,1066,62,62,muted);
  p.text('detail-artifact-empty-title','法宝 · 尚未装备',204,1056,466,35,26,ink,'left');
  p.text('detail-artifact-empty-note','游历山河，寻得本门法宝',204,1094,485,26,20,muted,'left');
  p.text('detail-artifact-empty-rule','专属主动技能 · 法宝不可强化',204,1127,350,25,17,muted,'left');
 }
 p.tag('detail-artifact-change',artifact?'更换法宝 ›':'选择法宝 ›',577,1132,123,28,'paper',18);p.items.find(e=>e.id==='detail-artifact-change')!.action='artifact:open';
 p.paper('detail-progress-paper',22,1179,706,61);
 p.heading('detail-progress-title','修行进度',46,1189,222);
 p.text('detail-progress-realm',realm,274,1188,171,26,21,ink);
 p.text('detail-progress-value',stats.xp+' / '+stats.cultivation.cultivationExpRequired,469,1188,225,24,21,ink);
 p.bar('detail-progress',273,1220,422,12,stats.xp/Math.max(1,stats.cultivation.cultivationExpRequired));
 p.button('detail-cultivate','修行培养',23,1248,344,88,'cultivate:'+d.id,'jade',35);
 p.button('detail-growth','使用丹药',383,1248,344,88,'growth:'+d.id,'gold',35);
 return finishEquipmentLayout(p,height,contentBottom,topInset,1336);
}

/** Dedicated equipment screen keeps a clear back path to the same disciple. */
export function approvedEquipment(d:Disciple,height:number,stats:DossierStats,slot:EquipmentSlot,contentBottom=height-32,topInset=0):Element[]{
 const p=new CultivationPage(),loadout=stats.equipment??createEquipmentLoadout(),base=stats.baseStats??combatStats(d,stats.cultivation),item=loadout[slot],def=equipmentDefinition(slot,d.path),q=qualityIndex(item.quality);
 const percent=equipmentPercent(item.quality,item.level),capped=item.level===10&&q===5,breakthrough=item.level===10&&!capped,attribute=slot==='weapon'?'攻击':'生命',baseValue=slot==='weapon'?base.attack:base.maxHp;
 const next:EquipmentItem=capped?{...item}:breakthrough?{quality:ARTIFACT_QUALITIES[q+1],level:1}:{quality:item.quality,level:item.level+1};
 const nextPercent=equipmentPercent(next.quality,next.level),cost=capped?0:breakthrough?equipmentBreakthroughCost(item):equipmentUpgradeCost(item,slot),balance=breakthrough?(stats.spiritCrystals??0):(stats.spiritStones??0),enough=balance>=cost,busy=!!stats.busy;
 const before=equipmentStats(loadout,base),after=equipmentStats({...loadout,[slot]:next},base),delta=slot==='weapon'?after.bonusAttack-before.bonusAttack:after.bonusHp-before.bonusHp;
 const total=slot==='weapon'?stats.attack:stats.maxHp;
 p.header(breakthrough?'装备突破':'装备养成','equipment:close');
 p.text('equipment-owner',d.name+' · '+d.path,134,120,482,38,27,ink);
 p.text('equipment-name',def.name,117,161,516,62,51,ink);p.items[p.items.length-1].font='brush';
 p.panel('equipment-aura',190,248,370,370,equipmentColor(item.quality)+'3A',undefined,185);
 p.seal('equipment-disc',375,431,407,true);
 p.image('equipment-model','equipmentAtlas' as Element['image'],214,251,322,322,{crop:equipmentArtCrop(slot,d.path),fit:'contain'});
 rarityPlaque(p,'equipment-quality',item.quality,264,581,145,41,27);
 p.tag('equipment-level','Lv.'+item.level,419,584,86,35,'jade',23);
 if(slot==='weapon')p.text('equipment-weapon-path',d.path+'专属武器',216,633,318,29,24,ink);
 else p.text('equipment-slot-label',def.label+' · 仅增加生命',216,633,318,29,24,ink);
 p.paper('equipment-stat-paper',48,682,654,190);
 p.heading('equipment-stat-title',capped?'已至化境':breakthrough?'突破预览':'升级预览',76,697,595);
 p.text('equipment-current-grade',ARTIFACT_QUALITY_NAMES[item.quality]+' Lv.'+item.level,76,746,257,31,24,equipmentDark(item.quality));
 p.text('equipment-next-grade',capped?'最高品阶':ARTIFACT_QUALITY_NAMES[next.quality]+' Lv.'+next.level,416,746,257,31,24,equipmentDark(next.quality));
 p.text('equipment-upgrade-arrow',capped?'◆':'→',339,764,72,47,38,'#B89A52');
 p.text('equipment-current-bonus',attribute+' +'+percent+'%',76,784,257,37,30,ink);
 p.text('equipment-next-bonus',attribute+' +'+nextPercent+'%',416,784,257,37,30,jade);
 p.text('equipment-base-rule','以基础'+attribute+' '+baseValue+' 计算 · 同类加成相加',82,831,585,25,19,muted);
 p.paper('equipment-cost-paper',48,891,654,131);
 p.text('equipment-result','弟子总'+attribute+' '+total+(capped?'':' → '+(total+delta)),75,906,600,38,29,ink);
 if(capped)p.text('equipment-cost','至宝 Lv.10 · 已达到最高等级',76,961,598,33,24,muted);
 else{
  if(breakthrough)p.image('equipment-cost-icon','equipmentAtlas' as Element['image'],77,953,45,45,{crop:equipmentAtlasCrop(13),fit:'contain'});
  else p.image('equipment-cost-icon','alchemyItems',77,953,45,45,{crop:{x:0,y:0,w:.25,h:.2},fit:'contain'});
  p.text('equipment-cost',(breakthrough?'淬灵晶 ':'灵石 ')+cost+'  /  持有 '+balance,129,958,510,35,25,enough?ink:'#9B3932','left');
 }
 p.text('equipment-growth-rule',capped?'六品阶圆满，装备继续随基础属性成长':breakthrough?'突破后升至下一品阶 1 级 · 加成 +10%':'每升一级加成 +1% · 达到 10 级后可突破',65,1042,620,35,21,ink);
 if(breakthrough&&!enough){
  p.text('equipment-source-title','淬灵晶不足，可通过秘境或探索获取',62,1090,626,29,21,'#8F5338');
  carvedAction(p,'equipment-source-dungeon','秘境试炼',65,1130,295,52,'equipment:dungeon');
  carvedAction(p,'equipment-source-explore','山河游历',390,1130,295,52,'equipment:explore');
 }else p.text('equipment-hint',busy?'弟子正在执行任务，返回宗门后可养成装备':capped?'武器只增加攻击，其他装备只增加生命':breakthrough?'突破仅消耗淬灵晶，装备会永久保留':'升级仅消耗灵石，装备会永久保留',63,1116,624,58,23,muted);
 const label=busy?'任务中 · 暂不可养成':capped?'已达最高等级':!enough?(breakthrough?'淬灵晶不足':'灵石不足'):breakthrough?'突破至 '+ARTIFACT_QUALITY_NAMES[next.quality]:'消耗 '+cost+' 灵石 · 升级';
 carvedAction(p,'equipment-confirm',label,81,1228,588,70,breakthrough?'equipment:breakthrough':'equipment:upgrade',false,busy||capped||!enough);
 return finishEquipmentLayout(p,height,contentBottom,topInset);
}
