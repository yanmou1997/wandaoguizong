import {paintedExplore,paintedDungeon} from '../ui/PaintedGameplay';
import {trainingScene} from './FormalTraining';
import { COLORS as C, Element, IconName } from '../ui/HomeView';
import { AdventureStore } from './AdventureStore';
import { DUNGEONS, Fighter, income, MAPS, overcomes, xpNeeded } from './AdventureData';
import { timeLabel } from '../alchemy/AlchemyData';
import {CultivationPage} from '../disciple/CultivationPage';
import {ink,jade} from '../disciple/DiscipleTheme';
import {BREAKTHROUGH_PILL_BONUS,breakthroughChance,breakthroughBaseChance,readyToBreakthrough,nextRealm,realmName,REALM_NAMES} from './RealmData';
import {traitModifiers} from '../disciple/TraitData';
import {PillQuality,PILL_QUALITIES} from '../alchemy/AlchemyData';
import {approvedBreakthrough,approvedSuccess} from '../disciple/PrototypeDisciple';
export type TrainingRise={from:string;to:string;before:{maxHp:number;attack:number};after:{maxHp:number;attack:number};at:number};
export function adventurePage(store:AdventureStore,screen:string,top:number,bottom:number,now:number,map:number,stage:number,target:string,trainingId:string,impactIds:string[]=[],impactAt=0,exploreAt=0,trainingAt=0,trainingRise:TrainingRise|null=null,trainingXpFrom=0,trainingProgressFrom=0,actualHeight=bottom+32,contentBottom=bottom):Element[]{
 if(screen==='exploration')return paintedExplore(store,top,bottom,now,map,exploreAt);
 if(screen==='dungeon')return paintedDungeon(store,top,bottom,stage,target,impactIds,impactAt);
 if(screen==='training')return trainingScene(store,trainingId,top,bottom,now,trainingAt,trainingRise,trainingXpFrom,trainingProgressFrom,actualHeight,contentBottom);
 const e:Element[]=[],start=top+153,s=(bottom-start-16)/900,Y=(n:number)=>start+n*s,fs=Math.min(1,s);
 const panel=(id:string,x:number,y:number,w:number,h:number,fill=C.paper,action?:string,stroke=C.gold)=>{e.push({id,kind:'panel',x,y:Y(y),w,h:h*s,fill,stroke,radius:12,action});};
 const text=(id:string,t:string,x:number,y:number,w:number,h=34,size=24,color=C.text)=>e.push({id,kind:'text',text:t,x,y:Y(y),w,h:h*s,size:Math.max(18,size*fs),color,align:'center'});
 const button=(id:string,t:string,x:number,y:number,w:number,action:string,fill=C.jade,h=60)=>{
  panel(id,x,y,w,h,fill,action);e[e.length-1].gradient=[fill,'#254D4B'];
  e[e.length-1].points=[.07,0,.93,0,1,.5,.93,1,.07,1,0,.5];
  text(id+'-label',t,x,y,w,h,25,C.cream);
 };
 const icon=(id:string,name:IconName,x:number,y:number,size:number,color=C.gold)=>e.push({id,kind:'icon',icon:name,x,y:Y(y),w:size*s,h:size*s,color});
 panel('adventure-paper',16,0,718,900,'#F7F3E8F5');
 const banner=(title:string,subtitle:string)=>{text('adventure-title',title,36,12,678,56,36,C.ink);text('adventure-subtitle',subtitle,36,68,678,32,21,'#7C8E7C');panel('adventure-rule',60,110,630,1,'#D4C9AD',undefined,'#D4C9AD');};
 const slots=(kind:'squad'|'formation',y:number)=>{
  const count=kind==='squad'?3:5,width=kind==='squad'?216:126,step=kind==='squad'?227:136;
  const team=store.state[kind];
  for(let i=0;i<count;i++){
   const d=store.disciples.find(team[i]),x=42+i*step;
   panel(kind+'-slot-'+i,x,y,width,100,d?'#E2E9DF':'#F0EEE3',`${kind}:${i}`,'#BFB794');
   text(kind+'-seat-'+i,(kind==='formation'?(i<2?'前排':'后排'):'同行')+' · '+(i+1),x,y+5,width,24,17,C.darkGold);
   text(kind+'-name-'+i,d?.name??'＋ 选弟子',x,y+32,width,32,24,C.ink);
   text(kind+'-level-'+i,d?`${realmName(store.cultivation(d.id))} · ${d.path}`:'点击轮换',x,y+70,width,22,17,'#6E8476');
  }
 };

 return e;
}
export function incomeLabel(store:AdventureStore,now:number){const n=income(store.state.incomeAt,now);return `静修收益 · ${n} 分钟 · 领取`;}

export type BreakthroughOutcome={success:boolean;from:string;to:string;before:{maxHp:number;attack:number};after:{maxHp:number;attack:number};chance:number;insight:number;insightGain:number};
export const BREAKTHROUGH_STAGE_MS=1000;
export const BREAKTHROUGH_RITUAL_MS=4*BREAKTHROUGH_STAGE_MS+300;
export function breakthroughPage(store:AdventureStore,id:string,top:number,bottom:number,pill:PillQuality|null,actualHeight=bottom+32,contentBottom=bottom):Element[]{
 const d=store.disciples.find(id);if(!d)return [];
 const state=store.cultivation(id),force=traitModifiers(d.trait).forceBreakthroughSuccess,cost=store.breakthroughCost(id),canAfford=store.alchemy.state.stones>=cost.stones&&store.alchemy.state.herbs>=cost.herbs;
 const guaranteed=force||breakthroughChance(state,d.talent,d.trait)>=1,requested=guaranteed?null:pill;
 const available=!requested||store.alchemy.state.inventory.break[requested]>0,effective=available?requested:null;
 const bonus=effective?BREAKTHROUGH_PILL_BONUS[PILL_QUALITIES.indexOf(effective)]:0;
 const busy=store.busy(id),ready=readyToBreakthrough(state),trial=store.breakthroughTrial(id);
 const reason=busy?'弟子任务进行中，完成后才能突破。':!ready?'修为尚未达到突破要求。':trial&&!trial.cleared?trial.reason:!available?'所选破境丹库存不足，请重新选择。':!canAfford?'灵石或灵草不足，补齐资源后可开始突破。':undefined;
 return approvedBreakthrough(d,actualHeight,realmName(state),REALM_NAMES[nextRealm(state)]+(nextRealm(state)==='immortal'?'':'初期'),state.cultivationExp,state.cultivationExpRequired,breakthroughChance(state,d.talent,d.trait,bonus),bonus,store.alchemy.state.stones,cost.stones,store.alchemy.state.herbs,cost.herbs,effective?PILL_QUALITIES.indexOf(effective)+1:0,canAfford&&available&&ready&&!busy&&!!trial?.cleared,contentBottom,{baseChance:breakthroughBaseChance(state,d.talent),insight:state.breakthroughInsightBonus,pillStocks:PILL_QUALITIES.map(q=>store.alchemy.state.inventory.break[q]),guaranteed,forced:force,reason,trial:trial??undefined},top+52);
}
export function breakthroughOutcomeView(result:BreakthroughOutcome,height:number,at:number,_portrait?:Element['image'],name='',topInset=0,contentBottom=height-32,now=Date.now()):Element[]{
 const elapsed=Math.max(0,now-at);
 if(elapsed>=BREAKTHROUGH_RITUAL_MS&&result.success)return approvedSuccess(height,result.from,result.to,result.before.maxHp,result.after.maxHp,result.before.attack,result.after.attack,name,undefined,topInset,contentBottom);
 const p=new CultivationPage();p.ceremonyScene('break-scene-art');
 p.image('break-ceremony-header','rosterHeader',0,39,472,82,{fit:'stretch'});
 p.text('break-result-preface','青云仙宗 · 问道录',95,56,351,51,33,'#FFF1CE');p.items[p.items.length-1].font='brush';
 if(elapsed<BREAKTHROUGH_RITUAL_MS){
  const names=['引灵','淬脉','冲关','问道'],notes=['汇聚天地灵气','疏通经脉','冲破瓶颈','境界跃升'];
  const stage=Math.min(3,Math.floor(elapsed/BREAKTHROUGH_STAGE_MS)),stageTime=elapsed-stage*BREAKTHROUGH_STAGE_MS;
  const centers=[116,289,462,635],ease=Math.min(1,Math.max(0,stageTime/350));
  const smooth=ease*ease*(3-2*ease),end=stage?centers[stage-1]+(centers[stage]-centers[stage-1])*smooth:centers[0];
  p.text('break-result-heading-shadow','冲关问道',77,161,596,118,88,'#715731');p.items[p.items.length-1].font='brush';
  p.text('break-result-heading','冲关问道',74,155,602,118,88,'#FFF0BD');p.items[p.items.length-1].font='brush';
  p.panel('break-ritual-subtitle-back',104,277,542,45,'#163F3BC2','#D3B777',0);
  p.text('break-ritual-subtitle','聚灵淬脉 · 引道冲关 · 破境新生',112,280,526,40,25,'#FFF0C7');
  p.tag('break-ritual-name',name+' · 正在破境',233,340,284,53,'jade',25);
  p.panel('break-ritual-aura',295,565,160,160,'#FFE8A023',undefined,80);p.items[p.items.length-1].motion='breath';
  p.panel('break-ritual-ring',315,585,120,120,'#FFFFFF00','#FFE6A1B0',60);p.items[p.items.length-1].strokeWidth=3;
  p.panel('break-ritual-pulse',300,570,150,150,'#FFE9AD48',undefined,75);p.items[p.items.length-1].motion='impact';p.items[p.items.length-1].effectAt=at+stage*BREAKTHROUGH_STAGE_MS;
  for(let i=0;i<8;i++){const x=94+i*77,y=490+(i%3)*84;p.panel('break-ritual-spark-'+i,x,y,7,7,i%2?'#FFE2A6':'#B5E4DA',undefined,4);p.items[p.items.length-1].motion='spark';p.items[p.items.length-1].opacity=.58;}
  p.panel('break-ritual-step-wash',0,802,750,203,'#103531B5',undefined,0,undefined,['#163E3900','#10312FE8']);
  p.panel('break-ritual-track',116,867,519,4,'#D5BC7BAA');
  p.panel('break-ritual-progress',116,865,Math.max(0,end-116),8,'#FFE5A3',undefined,4);
  for(let i=0;i<4;i++){
   const active=i===stage,done=i<stage||elapsed>=4000,x=centers[i]-24;
   if(active){p.panel('break-ritual-stage-glow-'+i,x-7,836,62,62,'#FFE09A40',undefined,31);p.items[p.items.length-1].motion='breath';}
   p.panel('break-ritual-stage-'+i,x,843,48,48,active?'#F9D684':done?'#5CC5AE':'#173F3D',active?'#FFF2BF':'#D0BA7C',24);
   p.text('break-ritual-stage-label-'+i,names[i],centers[i]-49,904,98,38,26,active?'#FFF0BD':done?'#BCEBDD':'#C4D0BF');
   p.text('break-ritual-stage-note-'+i,notes[i],centers[i]-75,946,150,29,18,active?'#F7E6BA':'#CDD8CF');
  }
  p.paper('break-ritual-card',48,1015,654,166);
  p.text('break-ritual-title',elapsed>=4000?'问道 · 境界将明':names[stage]+' · '+notes[stage],117,1035,516,50,32,'#20564D');
  p.panel('break-ritual-card-rule',112,1095,526,2,'#C7AA69');
  p.text('break-ritual-caption',stage<2?'聚灵归元，洗炼经脉':stage<3?'冲关破壁，灵台澄明':'冲关破壁，问道明心',112,1116,526,40,24,ink);
  return p.finishCeremony(height,topInset,contentBottom);
 }
 // Failed breakthroughs retain the same anonymous ceremony artwork and show
 // the existing insight feedback without changing cultivation or resources.
 p.panel('break-failure-wash',0,0,750,1334,'#153C3B39');
 p.text('break-result-heading','道基未成',76,161,598,118,84,'#FFF0C4');p.items[p.items.length-1].font='brush';
 p.tag('break-result-disciple',name,259,754,232,54,'jade',30);
 p.paper('break-result-paper',40,858,670,265);
 p.text('break-result-route',result.from+' · 修为保留',103,884,544,48,30,ink);
 p.text('break-result-stat-title','心 境 感 悟',246,951,258,42,25,ink);
 p.text('break-insight',result.insightGain?'破境感悟 +5%':'感悟已达上限',110,998,530,43,28,jade);
 p.text('break-insight-total',`当前感悟 +${Math.round(result.insight*100)}% · 道基未损`,110,1051,530,39,24,ink);
 p.button('break-result-close','继续修行',202,1150,346,82,'breakthrough:close-result','jade',40);
 return p.finishCeremony(height,topInset,contentBottom);
}

