import {DetailInfo} from './DisciplePresentation';
import { COLORS as C, Element } from '../ui/HomeView';
import { ActivityState, Disciple, PATHS, QUALITIES, QUALITY_COLORS, RECRUIT_RULES, TRAITS } from './DiscipleData';
import { discipleArt, discipleDossier } from './DiscipleDossier';
import {CultivationState,initialCultivation,readyToBreakthrough,realmLevel,realmName} from '../progression/RealmData';
import {approvedRoster} from './PrototypeDisciple';
export type RosterPathFilter='全部'|typeof PATHS[number];
export type RosterStateFilter='全部'|'空闲'|'忙碌'|'可突破'|'游历中';
export type RosterFilter=RosterPathFilter|RosterStateFilter;
export type RosterSort='入门'|'境界'|'天赋'|'炼丹'|'气运'|'品质';
export const SORTS:RosterSort[]=['入门','境界','天赋','炼丹','气运','品质'];
export function sortedRoster(disciples:Disciple[],filter:RosterFilter,sort:RosterSort,levels:Record<string,CultivationState>={},activity:(id:string)=>ActivityState=()=>ActivityState.IDLE,pathFilter:RosterPathFilter=PATHS.includes(filter as typeof PATHS[number])?filter as RosterPathFilter:'全部',stateFilter:RosterStateFilter=['空闲','忙碌','可突破','游历中'].includes(filter)?filter as RosterStateFilter:'全部',trialCleared:(id:string)=>boolean=()=>true):Disciple[]{
  const state=(d:Disciple)=>levels[d.id]??initialCultivation();
  const key=(d:Disciple)=>sort==='境界'?realmLevel(state(d)):sort==='天赋'?d.talent:sort==='炼丹'?d.alchemy:sort==='气运'?d.luck:sort==='品质'?QUALITIES.indexOf(d.quality):-d.order;
  return disciples.filter(d=>{
    if(pathFilter!=='全部'&&d.path!==pathFilter)return false;
    const current=activity(d.id);
    return stateFilter==='全部'||stateFilter==='空闲'&&current===ActivityState.IDLE||stateFilter==='忙碌'&&current!==ActivityState.IDLE||stateFilter==='游历中'&&current===ActivityState.EXPLORING||stateFilter==='可突破'&&current===ActivityState.IDLE&&readyToBreakthrough(state(d))&&trialCleared(d.id);
  }).sort((a,b)=>key(b)-key(a)||a.order-b.order);
}
class Builder {
  items:Element[]=[];
  panel(id:string,x:number,y:number,w:number,h:number,fill=C.paper,action?:string,stroke=C.gold){this.items.push({id,kind:'panel',x,y,w,h,fill,stroke,radius:12,action});}
  text(id:string,text:string,x:number,y:number,w:number,h:number,size=24,color=C.text,align:'left'|'center'='center'){this.items.push({id,kind:'text',text,x,y,w,h,size,color,align});}
  button(id:string,text:string,x:number,y:number,w:number,h:number,action:string,fill=C.jade){this.panel(id,x,y,w,h,fill,action);this.text(id+'-label',text,x,y,w,h,24,C.cream);}
}
export function disciplePage(disciples:Disciple[],top:number,bottom:number,filter:RosterFilter,sort:RosterSort,page:number,selected?:Disciple,info?:DetailInfo,levels:Record<string,CultivationState>={},activity:(id:string)=>ActivityState=()=>ActivityState.IDLE,height=bottom+32,pathFilter:RosterPathFilter=PATHS.includes(filter as typeof PATHS[number])?filter as RosterPathFilter:'全部',stateFilter:RosterStateFilter=['空闲','忙碌','可突破','游历中'].includes(filter)?filter as RosterStateFilter:'全部',powers:Record<string,number>={},trialCleared:(id:string)=>boolean=()=>true):Element[]{
  if(selected)return discipleDossier(selected,top,bottom,info,height);
  const visibleForArt=sortedRoster(disciples,filter,sort,levels,activity,pathFilter,stateFilter,trialCleared);
  return approvedRoster(visibleForArt,height,Math.max(1,Math.ceil(visibleForArt.length/4)),Math.min(page,Math.max(0,Math.ceil(visibleForArt.length/4)-1)),filter,sort,levels,activity,bottom,disciples.length,pathFilter,stateFilter,top+52,powers,trialCleared);
}

export type DiscipleModal = {kind:'recruit'}|{kind:'result'|'dismiss'|'portrait'|'biography'|'options';id:string};
export function discipleModal(modal:DiscipleModal,height:number,tokens:number,count:number,disciple?:Disciple,cultivation?:CultivationState):Element[]{
  if(disciple&&['portrait','biography','options'].includes(modal.kind)){
    const b=new Builder(),portrait=modal.kind==='portrait',mh=portrait?Math.min(height-70,1120):modal.kind==='biography'?650:530,y=(height-mh)/2;
    b.panel('modal-scrim',0,0,750,height,'#0D2329D9','blocked','#0D232900');
    b.panel('modal-panel',45,y,660,mh,C.paper,'blocked');
    if(portrait){
      b.items.push({id:'modal-disciple-portrait',kind:'image',image:discipleArt(disciple),x:54,y:y+9,w:642,h:mh-96,fit:'contain',clip:true});
      b.button('modal-close','收起立绘 · '+disciple.name,176,y+mh-73,398,55,'close');
    }else{
      b.text('modal-title',disciple.name+' · '+(modal.kind==='biography'?'弟子传记':'弟子事务'),85,y+30,580,58,34,C.ink);
      b.text('modal-realm',`${disciple.quality} · ${disciple.path} · ${cultivation?realmName(cultivation):'练气初期'}`,85,y+99,580,40,24,C.jade);
      if(modal.kind==='biography'){
        b.text('modal-record',`入门序位  第 ${disciple.order} 位\n灵根  ${disciple.root}\n修行天赋 ${disciple.talent} · 炼丹 ${disciple.alchemy} · 气运 ${disciple.luck}`,90,y+161,570,140,25,C.text);
        b.text('modal-trait','特质 · '+TRAITS[disciple.trait].name,85,y+329,580,43,28,C.darkGold);
        b.text('modal-trait-body',TRAITS[disciple.trait].description,88,y+390,574,75,24,C.text);
        b.button('modal-close','返回详情',205,y+mh-94,340,66,'close');
      }else{
        b.button('modal-option-lock',disciple.locked?'解除保护':'设为保护',115,y+167,520,66,'lock:'+disciple.id);
        b.button('modal-option-dismiss','遣散弟子',115,y+252,520,66,'dismiss:'+disciple.id,'#80604D');
        b.text('modal-option-note',disciple.locked?'当前已受保护，解除后才可遣散。':'遣散前需再次确认，执行任务中不可遣散。',90,y+335,570,52,22,C.text);
        b.button('modal-close','返回详情',205,y+mh-94,340,66,'close');
      }
    }
    return b.items;
  }
  const b=new Builder(),mh=modal.kind==='result'?650:490,y=(height-mh)/2;
  b.panel('modal-scrim',0,0,750,height,'#0D2329B8','blocked','#0D232900');
  b.panel('modal-panel',55,y,640,mh,C.paper,'blocked');
  b.text('modal-ornament','—  ✦  —',200,y+19,350,35,20,C.darkGold);
  b.text('modal-title',modal.kind==='recruit'?'山 门 纳 新':modal.kind==='result'?'仙 缘 已 至':'遣 散 弟 子',85,y+64,580,53,34,C.ink);
  if(modal.kind==='recruit'){
    b.text('modal-cost',`消耗 ${RECRUIT_RULES.cost} 枚招募令，结识一位求道者`,82,y+143,586,41,25);
    b.text('modal-balance',`持有招募令 ${tokens} · 弟子 ${count}/${RECRUIT_RULES.capacity}`,82,y+195,586,40,24,C.jade);
    b.text('modal-rates',QUALITIES.map((q,i)=>`${q} ${RECRUIT_RULES.weights[i]}%`).join(' · '),80,y+249,590,35,21,C.darkGold);
    b.text('modal-recruit-note','每次招募独立随机，招募后自动加入名册。',80,y+295,590,35,22);
    b.button('modal-cancel','暂且等等',86,y+379,268,66,'close','#7B8D83');
    b.button('modal-confirm','招募一名',395,y+379,268,66,'confirm-recruit');
  }else if(disciple && modal.kind==='result'){
    b.text('modal-name',disciple.name,85,y+136,580,63,41,C.ink);
    b.text('modal-root',`${disciple.quality} · ${disciple.path}`,85,y+211,580,43,27,QUALITY_COLORS[disciple.quality]);
    b.text('modal-stats',`修行天赋 ${disciple.talent}   炼丹资质 ${disciple.alchemy}   气运 ${disciple.luck}`,80,y+281,590,45,23);
    b.text('modal-trait',`特质 · ${TRAITS[disciple.trait].name}`,85,y+356,580,37,26,C.darkGold);
    b.text('modal-trait-body',TRAITS[disciple.trait].description,85,y+407,580,34,23);
    b.text('modal-saved',`已加入宗门 · 剩余招募令 ${tokens}`,85,y+470,580,35,22,C.jade);
    b.button('modal-close','返回',86,y+552,268,66,'close','#7B8D83');
    b.button('modal-view','查看弟子',395,y+552,268,66,'view-recruited');
  }else if(disciple){
    b.text('modal-dismiss-name',`确定让 ${disciple.name} 离开宗门？`,80,y+152,590,44,28);
    b.text('modal-dismiss-warning',disciple.locked?'该弟子目前已受保护。\n先解除保护，再次确认后才会遣散。':`${cultivation?realmName(cultivation):'练气初期'} · 特质：${TRAITS[disciple.trait].name}\n遣散不可撤销，装备培养不返还；法宝留在宗门。`,80,y+218,590,94,24);
    b.button('modal-cancel','留下弟子',86,y+379,268,66,'close');
    b.button('modal-confirm',disciple.locked?'解除保护':'确认遣散',395,y+379,268,66,disciple.locked?'dismiss-unlock':'confirm-dismiss','#9B3E32');
  }
  return b.items;
}
