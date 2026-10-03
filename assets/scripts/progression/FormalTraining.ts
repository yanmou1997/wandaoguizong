import {Element,IconName} from '../ui/HomeView';
import {AdventureStore} from './AdventureStore';
import {discipleArt} from '../disciple/DiscipleDossier';
import {readyToBreakthrough,nextRealm,realmName,REALM_NAMES} from './RealmData';
import type {TrainingRise} from './AdventureView';
import {ActivityState} from '../disciple/DiscipleData';
import {approvedTraining} from '../disciple/PrototypeDisciple';

export function trainingScene(store:AdventureStore,id:string,top:number,bottom:number,now:number,trainingAt:number,rise:TrainingRise|null,xpFrom:number,progressFrom:number):Element[]{
 const d=store.disciples.find(id)??store.disciples.state.disciples[0],state=store.cultivation(d.id),ready=readyToBreakthrough(state),activity=store.activityState(d.id),busy=activity!==ActivityState.IDLE,s=(bottom-top)/900,Y=(v:number)=>top+v*s,H=(v:number)=>v*s;
 if(!rise)return approvedTraining(d,bottom+32,realmName(state),store.xp(d.id),state.cultivationExpRequired,store.alchemy.state.stones,store.alchemy.count('qi'),store.cultivationGain(d.id,40),store.cultivationGain(d.id,300),ready,busy);
 const e:Element[]=[],panel=(key:string,x:number,y:number,w:number,h:number,fill:string,stroke?:string,action?:string,radius=10)=>{const item:Element={id:key,kind:'panel',x,y:Y(y),w,h:H(h),fill,stroke,radius,action};e.push(item);return item;};
 const text=(key:string,value:string,x:number,y:number,w:number,h:number,size=24,color='#294A43',align:'center'|'left'='center')=>e.push({id:key,kind:'text',text:value,x,y:Y(y),w,h:H(h),size,color,align});
 const icon=(key:string,name:IconName,x:number,y:number,size:number,color='#C5A766')=>e.push({id:key,kind:'icon',icon:name,x,y:Y(y),w:size,h:H(size),color});
 const portrait=discipleArt(d),ritual=d.order%2===0?'ritualFemale':'ritualMale';
 // Full-bleed illustrated stage. Every number and action below stays live.
 panel('training-paper',0,0,750,900,'#E7E9D9');
 e.push({id:'training-landscape',kind:'image',image:portrait,x:0,y:Y(0),w:750,h:H(900),fit:'cover',clip:true});
 panel('training-sky-wash',0,0,750,115,'#183D3D5C');
 panel('training-bottom-wash',0,571,750,329,'#F5EFE2D8');
 panel('training-bottom-rule',37,570,676,2,'#C9AD78');
 // A suspended name scroll leaves the figure unobstructed.
 panel('training-name-shadow',43,148,91,242,'#183A3988',undefined,undefined,18);
 panel('training-name-scroll',48,143,82,240,'#F5E8C7DD','#D7B877',undefined,17).strokeWidth=2.5;
 panel('training-name-head',58,153,62,24,'#B78B4A','#E9D49A',undefined,10);
 text('training-name',d.name.split('').join('\n'),65,184,48,117,30,'#3A5145');
 panel('training-name-divider',63,310,51,2,'#C6AA70');
 text('training-level',realmName(state).replace('练气','练气\n').replace('筑基','筑基\n').replace('金丹','金丹\n'),61,319,56,54,19,'#8A6531');
 // Suspended jade mandala makes the cultivation stage visible without covering the face.
 const outer=panel('training-mandala-halo',456,180,238,238,'#D9D9A02B','#F6E3A4AD',undefined,119);outer.strokeWidth=3;outer.motion='breath';
 const middle=panel('training-mandala-ring',480,204,190,190,'#2E655A72','#E8CF8E',undefined,95);middle.strokeWidth=3;
 const inner=panel('training-mandala-core',515,239,120,120,'#F7E6B6E5','#CBA862',undefined,60);inner.strokeWidth=2;
 for(let i=0;i<8;i++){const a=(i-.5)*Math.PI/4,x=575+Math.cos(a)*102,y=299+Math.sin(a)*102;panel('training-mandala-gem-'+i,x-6,y-6,12,12,i%2?'#A8D4C2':'#E8CA82','#F9ECC2',undefined,6);}
 text('training-mandala-mark',ready?'满':'境',538,255,74,79,54,'#715C36');
 text('training-mandala-realm',realmName(state),469,405,212,37,22,'#31584F');
 panel('training-mandala-caption',505,447,140,39,'#1E4A43A8','#C7B47A');
 text('training-mandala-talent',d.path+' · 天赋 '+d.talent,510,449,130,35,18,'#F4E7BE');
 text('training-verse','云上有清光，心中自有道。',84,482,487,43,22,'#52675B','left');
 // The cultivation meter is a single engraved scroll, not the page's hero.
 panel('training-progress-paper',44,602,662,112,'#FFF9E9E8','#C8A86F',undefined,17).strokeWidth=2;
 panel('training-progress-ornament-left',55,612,9,92,'#8DB5A9',undefined,undefined,5);
 panel('training-progress-ornament-right',686,612,9,92,'#D5B674',undefined,undefined,5);
 text('training-xp',state.majorRealm==='immortal'?'已飞升成仙':ready?`修为圆满 · 待破境${state.cultivationOverflow?' · 待吸收 '+state.cultivationOverflow:''}`:'修为 '+store.xp(d.id)+' / '+state.cultivationExpRequired,97,614,555,43,25,'#4C5843');
 const ratio=state.majorRealm==='immortal'?1:store.xp(d.id)/state.cultivationExpRequired;
 panel('training-track',92,676,566,13,'#CAD8C9',undefined,undefined,7);
 const progress=panel('training-progress',92,676,566*ratio,13,'#3F9084',undefined,undefined,7);
 for(let i=0;i<4;i++)panel('training-progress-notch-'+i,91+i*188,671,2,24,'#C8B88D');
 if(trainingAt&&now-trainingAt<850&&!rise&&!ready){const label=e.find(v=>v.id==='training-xp')!;label.counter={from:xpFrom,to:store.xp(d.id),at:trainingAt+270,duration:400,prefix:'修为 ',suffix:' / '+state.cultivationExpRequired};if(progress.w>0)progress.transition={at:trainingAt+260,duration:400,scale:Math.max(.01,progressFrom/Math.max(.01,ratio)),originX:92,originY:Y(682)};}
 icon('training-resource-stone','stone',201,739,27,'#5D9B8D');
 text('training-pills','灵石 '+store.alchemy.state.stones+'  ·  聚气丹 '+store.alchemy.count('qi')+' 枚',247,735,402,36,21,'#51685C');
 if(busy){
  const label=activity===ActivityState.ALCHEMY?'主炉中':activity===ActivityState.EXPLORING?'游历中':'副本中';
  text('training-busy-note',`${d.name}${label}，暂不能培养或突破`,77,771,596,32,20,'#744D3D');
  panel('training-view-task',77,807,286,70,'#527269','#C9D6BB','training:task',17);
  text('training-view-task-label','查看任务',77,807,286,70,26,'#FFF1D0');
  panel('training-change',387,807,286,70,'#A47D4B','#E8CF91','training:choose',17);
  text('training-change-label','更换弟子',387,807,286,70,26,'#FFF1D0');
 }
 else if(ready){const button=panel('breakthrough-open',77,807,596,70,'#AE8649','#E8CF91','breakthrough:open',17);button.points=[.06,0,.94,0,1,.5,.94,1,.06,1,0,.5];button.gradient=['#6E7560','#B6924F'];text('breakthrough-open-label','前往突破 · '+REALM_NAMES[nextRealm(state)],77,807,596,70,27,'#FFF1D0');}
 else if(state.majorRealm!=='immortal'){
  const stones=store.alchemy.state.stones,pills=store.alchemy.count('qi'),stone=panel('train-stone',46,807,313,70,stones>=100?'#386D67':'#60746D','#C8D7B1',stones>=100?'train:stone':'training:stones',14);stone.points=[.07,0,.93,0,1,.5,.93,1,.07,1,0,.5];stone.gradient=['#1C6767','#3F8D80'];
  const pill=panel('train-pill',391,807,313,70,'#B89B62','#EDCD86',pills?'train:pill':'training:alchemy',14);pill.points=[.07,0,.93,0,1,.5,.93,1,.07,1,0,.5];pill.gradient=['#D0B777','#A87B3E'];
  icon('train-stone-glyph','stone',79,827,31,'#E9DCAA');text('train-stone-label',stones>=100?'打 坐 修 行':'灵 石 不 足',117,811,219,38,27,'#FFF5D9');text('train-stone-cost',`消耗100 · 当前${stones} · 预计+${store.cultivationGain(d.id,40)}`,91,847,258,22,17,'#E4EACF');
  text('train-pill-label',pills?'服 用 1 颗':'去炼制聚气丹',410,811,278,38,25,'#FFF5D9');text('train-pill-count',pills?`库存${pills} · 预计+${store.cultivationGain(d.id,300)}修为`:'库存0 · 炼成后返回培养',405,847,294,22,17,'#FFF1D4');
 }
 const previous=panel('training-prev',544,491,77,64,'#244B47C9','#DFC992','training:prev',31),next=panel('training-next',637,491,77,64,'#244B47C9','#DFC992','training:next',31);previous.strokeWidth=next.strokeWidth=2;
 text('training-prev-label','‹',552,493,60,58,36,'#FCE5B4');text('training-next-label','›',645,493,60,58,36,'#FCE5B4');
 if(trainingAt&&now-trainingAt<1050){
  for(let i=0;i<8;i++){const a=i*Math.PI*2/8,cx=380+Math.cos(a)*124,cy=Y(437)+Math.sin(a)*90*s,sourceX=106+i*76; e.push({id:'training-qi-stream-'+i,kind:'panel',x:cx-5,y:cy-5*s,w:10,h:10*s,fill:i%2?'#D8C47E':'#9DD2BE',stroke:'#FFF2CC',radius:5,transition:{at:trainingAt+90+i*55,duration:630,dx:sourceX-cx,dy:Y(730)-cy,scale:.4,fade:true}});}
  const halo=panel('training-qi-halo',249,295,263,263,'#F4D77A33','#FFE7A5',undefined,132);halo.motion='impact';halo.effectAt=trainingAt+410;
 }
 if(rise&&now-rise.at<1100){
  panel('training-rise-veil',0,0,750,900,'#102D2BCB',undefined,'blocked',0);
  e.push({id:'training-rise-art',kind:'image',image:ritual,x:51,y:Y(50),w:648,h:H(661),fit:'cover',clip:true,opacity:.91});
  const seal=panel('training-rise-disc',494,70,150,150,'#F6E3AE77','#FBE6A7',undefined,75);seal.strokeWidth=3;seal.motion='breath';
  text('training-rise-seal','境',519,93,100,100,58,'#785D30');
  panel('training-rise-bottom',47,663,656,206,'#163F3DD9','#E2C88A',undefined,17);
  text('training-rise-title','道 基 新 成',94,672,562,50,37,'#F8E6AC');
  text('training-rise-route',rise.from+'  →  '+rise.to,100,730,550,40,27,'#FFF6E1');
  text('training-rise-hp','生命 '+rise.before.maxHp+' → '+rise.after.maxHp,82,788,282,48,24,'#D4EBD8');
  text('training-rise-atk','攻击 '+rise.before.attack+' → '+rise.after.attack,386,788,282,48,24,'#F4DEB7');
 }
 return e;
}
