import {paintedExplore,paintedDungeon} from '../ui/PaintedGameplay';
import {trainingScene} from './FormalTraining';
import { COLORS as C, Element, IconName } from '../ui/HomeView';
import { AdventureStore } from './AdventureStore';
import { DUNGEONS, Fighter, income, MAPS, overcomes, xpNeeded } from './AdventureData';
import { timeLabel } from '../alchemy/AlchemyData';
import { discipleArt } from '../disciple/DiscipleDossier';
import {BREAKTHROUGH_PILL_BONUS,breakthroughChance,breakthroughBaseChance,readyToBreakthrough,nextRealm,realmName,REALM_NAMES} from './RealmData';
import {traitModifiers} from '../disciple/TraitData';
import {PillQuality,PILL_QUALITIES} from '../alchemy/AlchemyData';
import {approvedBreakthrough,approvedSuccess} from '../disciple/PrototypeDisciple';
export type TrainingRise={from:string;to:string;before:{maxHp:number;attack:number};after:{maxHp:number;attack:number};at:number};
export function adventurePage(store:AdventureStore,screen:string,top:number,bottom:number,now:number,map:number,stage:number,target:string,trainingId:string,impactIds:string[]=[],impactAt=0,exploreAt=0,trainingAt=0,trainingRise:TrainingRise|null=null,trainingXpFrom=0,trainingProgressFrom=0,actualHeight=bottom+32,navTop=actualHeight-108):Element[]{
 if(screen==='exploration')return paintedExplore(store,top,bottom,now,map,exploreAt);
 if(screen==='dungeon')return paintedDungeon(store,top,bottom,stage,target,impactIds,impactAt);
 if(screen==='training')return trainingScene(store,trainingId,top,bottom,now,trainingAt,trainingRise,trainingXpFrom,trainingProgressFrom,actualHeight,navTop);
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
export function breakthroughPage(store:AdventureStore,id:string,top:number,bottom:number,pill:PillQuality|null,actualHeight=bottom+32,navTop=actualHeight-108):Element[]{
 const d=store.disciples.find(id);if(!d)return [];
 const state=store.cultivation(id),force=traitModifiers(d.trait).forceBreakthroughSuccess,cost=store.breakthroughCost(id),canAfford=store.alchemy.state.stones>=cost.stones&&store.alchemy.state.herbs>=cost.herbs;
 const guaranteed=force||breakthroughChance(state,d.talent,d.trait)>=1,requested=guaranteed?null:pill;
 const available=!requested||store.alchemy.state.inventory.break[requested]>0,effective=available?requested:null;
 const bonus=effective?BREAKTHROUGH_PILL_BONUS[PILL_QUALITIES.indexOf(effective)]:0;
 const busy=store.busy(id),ready=readyToBreakthrough(state);
 const reason=busy?'弟子任务进行中，完成后才能突破。':!ready?'修为尚未达到突破要求。':!available?'所选破境丹库存不足，请重新选择。':!canAfford?'灵石或灵草不足，补齐资源后可开始突破。':undefined;
 return approvedBreakthrough(d,actualHeight,realmName(state),REALM_NAMES[nextRealm(state)]+(nextRealm(state)==='immortal'?'':'初期'),state.cultivationExp,state.cultivationExpRequired,breakthroughChance(state,d.talent,d.trait,bonus),bonus,store.alchemy.state.stones,cost.stones,store.alchemy.state.herbs,cost.herbs,effective?PILL_QUALITIES.indexOf(effective)+1:0,canAfford&&available&&ready&&!busy,navTop,{baseChance:breakthroughBaseChance(state,d.talent),insight:state.breakthroughInsightBonus,pillStocks:PILL_QUALITIES.map(q=>store.alchemy.state.inventory.break[q]),guaranteed,forced:force,reason});
}
export function breakthroughOutcomeView(result:BreakthroughOutcome,height:number,at:number,portrait?:'discipleFemale'|'discipleMale',name=''):Element[]{
 const e:Element[]=[],success=result.success,ritual=Date.now()-at<1350,scale=height/1334,V=(n:number)=>n*scale,gender=portrait==='discipleFemale'?'Female':'Male';
 if(success&&!ritual)return approvedSuccess(height,result.from,result.to,result.before.maxHp,result.after.maxHp,result.before.attack,result.after.attack,name,portrait);
 const scene=(ritual||!success?'ritual':'success')+gender as 'ritualFemale'|'ritualMale'|'successFemale'|'successMale';
 const panel=(id:string,x:number,y:number,w:number,h:number,fill:string,stroke?:string,radius=0,action?:string)=>{const item:Element={id,kind:'panel',x,y:V(y),w,h:V(h),fill,stroke,radius,action};e.push(item);return item;};
 const text=(id:string,value:string,x:number,y:number,w:number,h:number,size:number,color='#294D46')=>e.push({id,kind:'text',text:value,x,y:V(y),w,h:V(h),size,color,align:'center'});
 panel('break-result-paper',0,0,750,1334,ritual?'#153C3B':'#F6F0E5');
 e.push({id:'break-scene-art',kind:'image',image:scene,x:0,y:V(0),w:750,h:V(1110),fit:'cover',clip:true});
 if(ritual){
  panel('break-ritual-wash',0,0,750,1334,'#0C302D44');
  panel('break-ritual-top-shade',0,0,750,164,'#123B38AA');
  text('break-result-preface','青 云 仙 宗 · 问 道 录',80,25,590,42,22,'#F8EBC8');
  text('break-result-heading','冲 关 问 道',96,73,558,70,42,'#FFF2D1');
  panel('break-ritual-aura',227,188,296,296,'#F6DF9440',undefined,148).motion='breath';
  text('break-ritual-mark','道',301,226,148,146,96,'#FFF3D1');
  for(let i=0;i<8;i++){const a=i*Math.PI/4,x=375+Math.cos(a)*222,y=568+Math.sin(a)*214;const spark=panel('break-ritual-spark-'+i,x-5,y-5,10,10,i%2?'#FAE4A4':'#AFDDD5',undefined,5);spark.motion='spark';spark.opacity=.8;}
  panel('break-ritual-bottom-wash',0,938,750,396,'#102E2DEB');
  text('break-ritual-name',name,140,942,470,53,33,'#FFF0BF');
  text('break-ritual-title','聚 灵 · 淬 脉 · 冲 关 · 问 道',89,1002,572,60,25,'#E9D8AC');
  panel('break-ritual-track',88,1113,574,3,'#D5BA75');
  for(let i=0;i<4;i++){const x=98+i*186,mark=panel('break-ritual-stage-'+i,x,1098,31,31,'#F7DE98','#FFF4C9',16);mark.transition={at:at+i*260,duration:340,fade:true,scale:.5,originX:x+15,originY:V(1113)};text('break-ritual-stage-label-'+i,['引灵','淬脉','冲关','问道'][i],x-30,1148,91,38,21,'#E1D5AD');}
  return e;
 }
 if(!success)panel('break-failure-wash',0,0,750,1075,'#E7E9DF91');
 panel('break-result-top-wash',0,0,750,178,success?'#F8F0DE91':'#1B4943B8');
 text('break-result-preface','青 云 仙 宗 · 问 道 录',35,26,426,36,21,success?'#375750':'#F2E6C5');
 text('break-result-heading',success?'破 境 功 成':'道 基 未 成',36,70,452,71,41,success?'#31574D':'#FFF1D1');
 // The live result glyph sits in the illustrated mandala, not a flat circle.
 if(!success)panel('break-result-failure-seal',444,176,230,230,'#DBE8DBC9','#B1BC93',115).strokeWidth=3;
 text('break-result-seal',success?'成':'悟',479,202,156,160,92,success?'#765831':'#426D64');
 text('break-result-disciple',name,54,694,310,63,36,success?'#314D48':'#F3E4BA');
 panel('break-result-name-rule',56,765,290,2,success?'#C8A660':'#D2C28C');
 panel('break-result-route-back',52,793,646,78,success?'#F9F1DDCF':'#214C48CC',success?'#D0B479':'#A8BFA9',12);
 text('break-result-route',success?result.from+'  →  '+result.to:result.from+' · 修为保留',76,800,598,62,27,success?'#526B5F':'#FAECC9');
 panel('break-result-stat-field',49,903,652,174,'#FFF9EBE8','#CDB47E',12);
 panel('break-result-stat-crest-left',61,914,5,151,'#8DB8A6');panel('break-result-stat-crest-right',684,914,5,151,'#D4B26C');
 text('break-result-stat-title',success?'属 性 提 升':'心 境 感 悟',110,906,530,37,21,'#8C713F');
 panel('break-result-stat-rule',115,949,520,2,'#D8C8A0');
 if(success){
  text('break-hp',`生命   ${result.before.maxHp}  →  ${result.after.maxHp}`,88,959,449,45,27,'#356E61');
  text('break-hp-delta','+'+(result.after.maxHp-result.before.maxHp)+' ↑',548,959,118,45,23,'#328D69');
  text('break-atk',`攻击   ${result.before.attack}  →  ${result.after.attack}`,88,1017,449,45,27,'#785A30');
  text('break-atk-delta','+'+(result.after.attack-result.before.attack)+' ↑',548,1017,118,45,23,'#B0823B');
 }else{
  text('break-insight',result.insightGain?'破境感悟 +5%':'感悟已达上限',95,962,560,44,27,'#356E61');
  text('break-insight-total',`当前感悟 +${Math.round(result.insight*100)}% · 道基未损`,95,1014,560,44,23,'#526D62');
 }
 const button=panel('break-result-close',78,1123,594,82,'#235E56','#E0C48A',15,'breakthrough:close-result');button.points=[.06,0,.94,0,1,.5,.94,1,.06,1,0,.5];button.gradient=['#214F4C','#377D70'];button.strokeWidth=3;
 text('break-result-close-label','继 续 修 行',94,1128,562,67,31,'#FFF2D4');
 text('break-result-footer','天地有序 · 一念可成',142,1232,466,37,20,'#6A7D70');
 return e;
}

