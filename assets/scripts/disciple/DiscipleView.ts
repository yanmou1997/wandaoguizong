import {DetailInfo} from './DisciplePresentation';
import { COLORS as C, Element } from '../ui/HomeView';
import { ActivityState, Disciple, PATHS, QUALITIES, QUALITY_COLORS, RECRUIT_RULES, TRAITS } from './DiscipleData';
import { discipleDossier } from './DiscipleDossier';
import {CultivationState,readyToBreakthrough,realmLevel,realmName} from '../progression/RealmData';
import {approvedRoster} from './PrototypeDisciple';
export type RosterFilter='全部'|'空闲'|'忙碌'|'可突破'|typeof PATHS[number];
export type RosterSort='入门'|'境界'|'天赋'|'炼丹'|'气运'|'品质';
export const SORTS:RosterSort[]=['入门','境界','天赋','炼丹','气运','品质'];
export function sortedRoster(disciples:Disciple[],filter:RosterFilter,sort:RosterSort,levels:Record<string,CultivationState>={},activity:(id:string)=>ActivityState=()=>ActivityState.IDLE):Disciple[]{
  const key=(d:Disciple)=>sort==='境界'?realmLevel(levels[d.id]??{majorRealm:'qi_refining',stage:'early',cultivationExp:0,cultivationExpRequired:600,cultivationOverflow:0,breakthroughInsightBonus:0}):sort==='天赋'?d.talent:sort==='炼丹'?d.alchemy:sort==='气运'?d.luck:sort==='品质'?QUALITIES.indexOf(d.quality):-d.order;
  return disciples.filter(d=>filter==='全部'||d.path===filter||filter==='空闲'&&activity(d.id)===ActivityState.IDLE||filter==='忙碌'&&activity(d.id)!==ActivityState.IDLE||filter==='可突破'&&readyToBreakthrough(levels[d.id]??{majorRealm:'qi_refining',stage:'early',cultivationExp:0,cultivationExpRequired:600,cultivationOverflow:0,breakthroughInsightBonus:0})).sort((a,b)=>key(b)-key(a)||a.order-b.order);
}
class Builder {
  items:Element[]=[];
  panel(id:string,x:number,y:number,w:number,h:number,fill=C.paper,action?:string,stroke=C.gold){this.items.push({id,kind:'panel',x,y,w,h,fill,stroke,radius:12,action});}
  text(id:string,text:string,x:number,y:number,w:number,h:number,size=24,color=C.text,align:'left'|'center'='center'){this.items.push({id,kind:'text',text,x,y,w,h,size,color,align});}
  button(id:string,text:string,x:number,y:number,w:number,h:number,action:string,fill=C.jade){this.panel(id,x,y,w,h,fill,action);this.text(id+'-label',text,x,y,w,h,24,C.cream);}
}
export function disciplePage(disciples:Disciple[],top:number,bottom:number,filter:RosterFilter,sort:RosterSort,page:number,selected?:Disciple,info?:DetailInfo,levels:Record<string,CultivationState>={},activity:(id:string)=>ActivityState=()=>ActivityState.IDLE,height=bottom+140):Element[]{
  if(selected)return discipleDossier(selected,top,bottom,info,height);
  const visibleForArt=sortedRoster(disciples,filter,sort,levels,activity);
  return approvedRoster(visibleForArt,height,Math.max(1,Math.ceil(visibleForArt.length/4)),Math.min(page,Math.max(0,Math.ceil(visibleForArt.length/4)-1)),filter,sort,levels,activity,bottom);
}

export type DiscipleModal = {kind:'recruit'}|{kind:'result';id:string}|{kind:'dismiss';id:string};
export function discipleModal(modal:DiscipleModal,height:number,tokens:number,count:number,disciple?:Disciple,cultivation?:CultivationState):Element[]{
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
    b.text('modal-dismiss-warning',`${cultivation?realmName(cultivation):'练气初期'} · 特质：${TRAITS[disciple.trait].name}\n此操作不可撤销；不会返还招募令。`,80,y+218,590,94,24);
    b.button('modal-cancel','留下弟子',86,y+379,268,66,'close');
    b.button('modal-confirm','确认遣散',395,y+379,268,66,'confirm-dismiss','#80604D');
  }
  return b.items;
}
