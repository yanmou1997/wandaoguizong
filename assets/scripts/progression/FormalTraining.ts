import {Element} from '../ui/HomeView';
import {AdventureStore} from './AdventureStore';
import {readyToBreakthrough,realmName} from './RealmData';
import type {TrainingRise} from './AdventureView';
import {ActivityState} from '../disciple/DiscipleData';
import {PILL_QUALITIES} from '../alchemy/AlchemyData';
import {approvedTraining} from '../disciple/PrototypeDisciple';

export function trainingScene(store:AdventureStore,id:string,top:number,bottom:number,now:number,trainingAt:number,rise:TrainingRise|null,xpFrom:number,progressFrom:number,actualHeight=bottom+32,contentBottom=bottom):Element[]{
 const d=store.disciples.find(id)??store.disciples.state.disciples[0];if(!d)return [];
 const state=store.cultivation(d.id),ready=readyToBreakthrough(state),activity=store.activityState(d.id),busy=activity!==ActivityState.IDLE;
 // Training consumes the first stocked quality, so its preview uses the same quality order.
 const qualityIndex=PILL_QUALITIES.findIndex(q=>store.alchemy.state.inventory.qi[q]>0),pillBase=[300,600,1200,2400][Math.max(0,qualityIndex)];
 const busyLabel=activity===ActivityState.ALCHEMY?'主炉中':activity===ActivityState.EXPLORING?'游历中':'副本中';
 const trial=store.breakthroughTrial(d.id),trialNote=ready&&trial&&!trial.cleared?'修为已满，需先通关'+trial.name+'（'+trial.realm+'）。':undefined;
 const e=approvedTraining(d,actualHeight,realmName(state),store.xp(d.id),state.cultivationExpRequired,store.alchemy.state.stones,store.alchemy.count('qi'),store.cultivationGain(d.id,40),store.cultivationGain(d.id,pillBase),ready,busy,contentBottom,{busyLabel,immortal:state.majorRealm==='immortal',overflow:state.cultivationOverflow,trialNote},top+52);
 const heroH=Math.round(actualHeight*.495);
 if(trainingAt&&now-trainingAt<1050){
  if(!rise){
   const label=e.find(v=>v.id==='training-progress-value'),progress=e.find(v=>v.id==='training-progress'),ratio=store.xp(d.id)/Math.max(1,state.cultivationExpRequired);
   if(label)label.counter={from:xpFrom,to:store.xp(d.id),at:trainingAt+270,duration:400,prefix:'修为   ',suffix:' / '+state.cultivationExpRequired};
   if(progress&&progress.w>0)progress.transition={at:trainingAt+260,duration:400,scale:Math.max(.01,progressFrom/Math.max(.01,ratio)),originX:progress.x,originY:progress.y+progress.h/2};
  }
  for(let i=0;i<8;i++){
   const angle=i*Math.PI*2/8,cx=365+Math.cos(angle)*122,cy=heroH*.67+Math.sin(angle)*81;
   e.push({id:'training-qi-stream-'+i,kind:'panel',x:cx-5,y:cy-5,w:10,h:10,fill:i%2?'#D8C47E':'#9DD2BE',stroke:'#FFF2CC',radius:5,transition:{at:trainingAt+90+i*55,duration:630,dx:106+i*76-cx,dy:heroH-cy,scale:.4,fade:true}});
  }
  e.push({id:'training-qi-halo',kind:'panel',x:249,y:heroH*.37,w:263,h:263,fill:'#F4D77A26',stroke:'#FFE7A5',radius:132,motion:'impact',effectAt:trainingAt+410});
 }
 // Stage advancement uses the same page beneath a short result overlay.
 if(rise&&now-rise.at<1100){
  const y=Math.min(heroH-62,contentBottom-332);
  e.push({id:'training-rise-veil',kind:'panel',x:0,y:0,w:750,h:contentBottom,fill:'#102D2B95',action:'blocked'});
  e.push({id:'training-rise-bottom',kind:'panel',x:67,y,w:616,h:274,fill:'#FAF4E4F5',stroke:'#D1B575',strokeWidth:3,radius:12,skin:'paper'});
  const text=(id:string,value:string,x:number,dy:number,w:number,h:number,size:number,color='#294A43')=>e.push({id,kind:'text',text:value,x,y:y+dy,w,h,size,color,align:'center'});
  text('training-rise-title','道 基 新 成',105,18,540,55,37,'#96713A');
  text('training-rise-route',rise.from+'  →  '+rise.to,100,90,550,42,28);
  e.push({id:'training-rise-rule',kind:'panel',x:108,y:y+150,w:534,h:1,fill:'#CCBA8B'});
  text('training-rise-hp','生命 '+rise.before.maxHp+' → '+rise.after.maxHp,83,174,285,48,24);
  text('training-rise-atk','攻击 '+rise.before.attack+' → '+rise.after.attack,383,174,285,48,24);
 }
 return e;
}
