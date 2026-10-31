import {Element} from '../ui/HomeView';
import {Disciple,TRAITS} from '../disciple/DiscipleData';
import {traitModifiers} from '../disciple/TraitData';
import {qualityChances} from '../alchemy/AlchemyData';
import {talentCultivationMultiplier} from '../progression/RealmData';
import {dungeonBalance} from '../rogue/DungeonBalance';
import {ARTIFACT_QUALITY_NAMES} from '../progression/ArtifactData';
import {MAX_EXPLORATION_CHANCES} from '../progression/ExplorationChances';

export const PLAYER_GUIDE_KEY='qingyun.ui.playerGuide.v1';
export const GUIDE_TOPICS=['journey','attributes','equipment','combat'] as const;
export type GuideTopic=typeof GUIDE_TOPICS[number];
export interface GuideState {topic:GuideTopic;page:number;welcome?:boolean}
export interface GuideContext {disciple?:Disciple;realm?:string;hp?:number;attack?:number;defense?:number}
interface GuideCard {title:string;body:string;note:string}
export interface GuidePage {title:string;cards:[GuideCard,GuideCard];label:string;action:string}

/** Copy uses the same calculators as cultivation and alchemy, including traits. */
export function guidePages(topic:GuideTopic,context:GuideContext={}):GuidePage[]{
 const d=context.disciple,roster=d?{label:'返回弟子',action:'close'}:{label:'去看弟子',action:'nav:disciple'};
 if(topic==='journey')return [
  {title:'先认识弟子，再派人收集资源',cards:[
   {title:'01  看弟子 · 决定分工',body:'开局已有四名弟子，可以直接培养。\n天赋高适合修行，炼丹高适合主炉；\n气运高适合游历，也要结合特性。',note:'弟子详情中，点「?」可查看属性说明。'},
   {title:'02  去游历 · 带回材料',body:`选择空闲弟子，每次出发消耗 1 次机会。\n最多存 ${MAX_EXPLORATION_CHANCES} 次，每半小时恢复 1 次；\n也可转发小游戏补充 1 次探索机会。`,note:'游历归来后，记得领取材料、修为与法宝。'},
  ],label:'先去认识弟子',action:'nav:disciple'},
  {title:'把资源变成修为，逐步提升境界',cards:[
   {title:'03  炼聚气丹 · 帮弟子修行',body:'在「炼丹房」选择炼丹高的空闲弟子，\n炼制聚气丹；完成后先领取丹药。\n回到弟子详情，进入「修行培养」服用。',note:'炼丹可能失败，材料仍会消耗。'},
   {title:'04  修行与突破 · 提升基础属性',body:'打坐消耗灵石，服丹消耗聚气丹。\n后期满修为后，宗门需先有任一弟子\n通关当前境界副本，再准备材料突破。',note:'例如筑基升金丹，需先通关筑基副本。'},
  ],label:'前往炼丹房',action:'nav:alchemy'},
  {title:'补齐装备，再挑战同境界秘境',cards:[
   {title:'05  升六件装备 · 攻守都要准备',body:'弟子详情中点击装备，升级并突破品阶。\n武器提升攻击，其余五件提升生命。\n再装上与弟子道途相符的法宝。',note:'只有武器达标，生存能力仍可能不足。'},
   {title:'06  进秘境 · 看推荐装备',body:'在「秘境试炼」选择弟子与对应副本。\n入场页会显示推荐装备和达标件数。\n备好丹药，移动避险，逐步挑战首领。',note:'不知下一步时，看首页提示或重开指南。'},
  ],label:'查看秘境准备',action:'nav:dungeon'},
 ];
 if(topic==='attributes'){
  const speed=d?talentCultivationMultiplier(d.talent)*traitModifiers(d.trait).cultivationMultiplier:0;
  const chances=d?qualityChances(d):undefined;
  return [
   {title:d?d.name+' · 培养与炼丹':'天赋与炼丹 · 各有用途',cards:[
    {title:'天赋'+(d?' · '+d.talent:''),body:'主要提高获得修为的效率，\n也会小幅影响基础生命与攻击，\n并影响金丹及以后大境界的突破概率。',note:d?'当前修为获取 ×'+speed.toFixed(2)+'（已计入特性）。':'天赋高的弟子通常更适合重点培养。'},
    {title:'炼丹'+(d?' · '+d.alchemy:''),body:'提高成丹率、炼制速度，\n并提高炼出高品质丹药的机会。\n该数值不直接增加副本伤害。',note:chances?'当前成丹率 '+Math.round(chances.success*100)+'% · 炼制速度 ×'+chances.speed.toFixed(2)+'。':'炼丹奇才会让成功后的最终产量翻倍。'},
   ],...roster},
   {title:d?d.name+' · 游历与特性':'气运与特性 · 派遣时一起看',cards:[
    {title:'气运'+(d?' · '+d.luck:''),body:'影响游历中的机缘、法宝发现机会，\n也影响寻得法宝的品质。\n高气运仍需量力选择地图与路线。',note:'遇险风险还与路线、弟子境界有关。'},
    {title:'特性'+(d?' · '+TRAITS[d.trait].name:''),body:d?TRAITS[d.trait].description+'\n特性是独立加成，派遣和培养时\n都应结合它与弟子的其他属性。':'每位弟子的特性提供不同加成。\n如炼丹奇才增加产量，天生道种\n提高修炼速度，职业特性强化战斗。',note:'详情页点击特性名称，也能打开此页。'},
   ],...roster},
   {title:d?d.name+' · '+context.realm:'境界与战斗属性',cards:[
    {title:'生命、攻击、防御',body:'生命决定能承受多少伤害；\n攻击决定技能的基础伤害；\n防御降低受到的伤害。',note:d?'当前生命 '+context.hp+' · 攻击 '+context.attack+' · 防御 '+context.defense:'装备、境界和培养丹药都能影响战斗表现。'},
    {title:'境界与战力',body:'境界提升基础属性，并解锁更多内容。\n战力是生命与攻击的综合参考值，\n实际胜负还取决于技能、法宝和走位。',note:'大境界突破需宗门通关当前境界副本。'},
   ],...roster},
   {title:'品质、道途与灵根',cards:[
    {title:'弟子品质与道途',body:'弟子品质越高，生成时的天赋范围越高；\n炼丹、气运仍需看各自数值。\n剑修使用飞剑；儒修擅长范围法术。',note:'弟子品质和装备品阶是两回事。'},
    {title:'灵根与任务状态',body:'灵根是弟子的五行标记；当前不额外\n增加秘境伤害，也不提高炼丹收益。\n炼丹、游历和试炼会占用弟子。',note:'换装、培养或再次派遣前，先让弟子归队。'},
   ],...roster},
  ];
 }
 if(topic==='equipment'){
  const target=dungeonBalance('golden_core').recommendedEquipment;
  return [
   {title:'六件装备与一件本命法宝',cards:[
    {title:'装备 · 先升级，再突破品阶',body:'武器只增加攻击，其余五件只增加生命。\n消耗灵石提升等级；每品阶达到 10 级，\n再消耗淬灵晶突破，升至下一品阶 1 级。',note:'淬灵晶可通过游历和秘境获得。'},
    {title:'法宝 · 游历获取，按道途装备',body:'每位弟子可装备一件本命法宝，\n提供被动效果和战斗中手动释放的主动技。\n法宝不能强化，可更换更合适的法宝。',note:'剑修、儒修各用对应道途的法宝。'},
   ],label:'前往弟子详情',action:d?'detail:'+d.id:'nav:disciple'},
   {title:'让境界、装备与丹药一起成长',cards:[
    {title:'同境界副本 · 要看整套装备',body:'入场页显示该副本推荐的品阶与等级。\n低于推荐时，伤害或生存会明显吃紧；\n达到或超过推荐后，通关会更轻松。',note:'例如金丹副本推荐六件'+ARTIFACT_QUALITY_NAMES[target.quality]+' Lv.'+target.level+'。'},
    {title:'丹药 · 按用途使用',body:'聚气丹用于修行，破境丹用于突破。\n培养丹药在「使用丹药」中服用；\n战斗丹药在秘境准备页装进行囊。',note:'培养丹药有境界次数上限，使用前看说明。'},
   ],label:'查看秘境推荐',action:'nav:dungeon'},
  ];
 }
 return [{title:'入场准备与战斗操作',cards:[
  {title:'入场前 · 选人、换装、带药',body:'选择空闲弟子，检查推荐装备达标数，\n装备合适法宝，并携带战斗丹药。\n先从自己能胜任的境界开始挑战。',note:'首页领取离线收益，也能补充灵石、灵草。'},
  {title:'战斗中 · 移动避险，选择成长',body:'拖动屏幕左下区域移动，攻击自动释放。\n躲开敌人和预警区域，升级时选择能力；\n法宝主动技、丹药需点击战斗按钮使用。',note:'本局内获得的升级能力只在本次试炼生效。'},
 ],label:'前往秘境试炼',action:'nav:dungeon'}];
}

/** Two short cards per page keep reading and touch targets inside phone safe areas. */
export function playerGuideView(state:GuideState,context:GuideContext,height:number,top:number,bottom:number):Element[]{
 const items:Element[]=[],pages=guidePages(state.topic,context),page=pages[state.page]??pages[0];
 const h=Math.min(940,height-top-bottom-24),y=top+12+Math.max(0,(height-top-bottom-24-h)/2),x=36,w=678;
 const compact=h<810,header=compact?158:180,footer=166,gap=16,cardH=(h-header-footer-gap)/2;
 const panel=(id:string,px:number,py:number,pw:number,ph:number,fill:string,action?:string,stroke='#C8B98C')=>{items.push({id:'modal-help-'+id,kind:'panel',x:px,y:py,w:pw,h:ph,fill,stroke,radius:12,action});};
 const text=(id:string,value:string,px:number,py:number,pw:number,ph:number,size:number,color='#263F3C',align:'left'|'center'='left')=>{items.push({id:'modal-help-'+id,kind:'text',text:value,x:px,y:py,w:pw,h:ph,size,color,align,font:'roster',lineHeight:size*1.35});};
 items.push({id:'modal-scrim',kind:'panel',x:0,y:0,w:750,h:height,fill:'#0D2329C9',action:'blocked'});
 panel('paper',x,y,w,h,'#F4EFDD','blocked');
 text('eyebrow',state.welcome?'新掌门 · 从这里开始':page.title,x+26,y+18,510,30,23,'#7B6B45');
 text('title','入门指南',x+26,y+49,500,48,37);
 panel('close',x+w-82,y+19,60,60,'#E5E4D3','close');
 text('close-label','×',x+w-82,y+19,60,60,34,'#536D60','center');
 const labels=['先做什么','弟子属性','装备成长','秘境战斗'];
 GUIDE_TOPICS.forEach((topic,i)=>{
  const tx=x+22+i*159,active=state.topic===topic;
  panel('tab-'+topic,tx,y+(compact?106:118),157,52,active?'#24574D':'#E7E5D4','help:open:'+topic,active?'#A79761':'#C8CBB4');
  text('tab-label-'+topic,labels[i],tx,y+(compact?106:118),157,52,23,active?'#FFF0C7':'#536B5D','center');
 });
 page.cards.forEach((card,i)=>{
  const cy=y+header+i*(cardH+gap);
  panel('card-'+i,x+22,cy,w-44,cardH,'#FFFCED');
  text('card-title-'+i,card.title,x+44,cy+13,w-88,39,27,'#24574D');
  text('card-body-'+i,card.body,x+44,cy+55,w-88,cardH-103,24);
  text('card-note-'+i,card.note,x+44,cy+cardH-42,w-88,31,21,'#806B43');
 });
 const fy=y+h-footer;
 if(pages.length>1){
  panel('prev',x+22,fy+7,136,52,'#E7E5D4','help:page:prev');items[items.length-1].disabled=state.page===0;
  text('prev-label','‹ 上一页',x+22,fy+7,136,52,23,'#405E53','center');
  panel('next',x+w-158,fy+7,136,52,'#E7E5D4','help:page:next');items[items.length-1].disabled=state.page>=pages.length-1;
  text('next-label','下一页 ›',x+w-158,fy+7,136,52,23,'#405E53','center');
 }
 text('page',String(state.page+1)+' / '+pages.length,x+170,fy+7,w-340,52,22,'#806B43','center');
 panel('go',x+22,fy+76,w-44,66,'#24574D','help:go','#B3A06C');
 text('go-label',page.label+' ›',x+22,fy+76,w-44,66,29,'#FFF0C7','center');
 return items;
}
