import {Element} from '../ui/HomeView';
import {Disciple} from './DiscipleData';
import {EquipmentItem,EquipmentSlot,equipmentDefinition,equipmentPercent} from '../progression/EquipmentData';
import {ARTIFACT_QUALITY_NAMES} from '../progression/ArtifactData';
import {equipmentArtCrop,equipmentColor,rarityPlaque} from './EquipmentView';
import {CultivationPage} from './CultivationPage';

export const EQUIPMENT_BREAKTHROUGH_GATHER_MS=760;
export const EQUIPMENT_BREAKTHROUGH_BURST_MS=500;
export const EQUIPMENT_BREAKTHROUGH_MS=2400;

/** A receipt of the committed upgrade, kept only for this presentation. */
export interface EquipmentBreakthrough {
 discipleId:string;slot:EquipmentSlot;from:EquipmentItem;to:EquipmentItem;
 before:number;after:number;at:number;
}

export function equipmentBreakthroughPhase(at:number,now:number){
 const elapsed=now-at;
 return elapsed<EQUIPMENT_BREAKTHROUGH_GATHER_MS?0:elapsed<EQUIPMENT_BREAKTHROUGH_GATHER_MS+EQUIPMENT_BREAKTHROUGH_BURST_MS?1:elapsed<EQUIPMENT_BREAKTHROUGH_MS?2:3;
}

/** Absolute-time transitions run on both renderers without rebuilding every frame. */
export function equipmentBreakthroughView(result:EquipmentBreakthrough,d:Disciple,height:number,contentBottom:number,topInset:number,now=Date.now()):Element[]{
 const phase=equipmentBreakthroughPhase(result.at,now);
 if(phase===3)return [];
 const p=new CultivationPage();p.items=[];
 const prefix='equipment-breakthrough-',gather=phase===0,burstAt=result.at+EQUIPMENT_BREAKTHROUGH_GATHER_MS;
 const safeTop=Math.max(100,topInset),available=contentBottom-safeTop-24,scale=Math.min(1,available/1000);
 const originY=safeTop+(available-1000*scale)/2,X=(x:number)=>375+(x-375)*scale,Y=(y:number)=>originY+y*scale;
 const accent=equipmentColor(result.to.quality),cream='#FFF0C4',attribute=result.slot==='weapon'?'攻击':'生命';
 const panel=(id:string,x:number,y:number,w:number,h:number,fill:string,stroke?:string,radius=0)=>{
  p.panel(prefix+id,X(x),Y(y),w*scale,h*scale,fill,stroke,radius*scale);
  const e=p.items[p.items.length-1];e.strokeWidth=2*scale;return e;
 };
 const text=(id:string,value:string,y:number,size:number,color=cream)=>{
  p.text(prefix+id,value,X(65),Y(y),620*scale,(size*1.65)*scale,size*scale,color);
  const e=p.items[p.items.length-1];e.font='roster';e.lineHeight=size*1.3*scale;return e;
 };
 p.panel(prefix+'scrim',0,0,750,height,'#092B29F2',undefined,0,'blocked');
 p.items[p.items.length-1].transition={at:result.at,duration:140,fade:true};
 text('heading','装备突破',10,43).font='brush';
 text('owner',d.name+' · '+equipmentDefinition(result.slot,d.path).name,80,25,'#CDDFC9');
 const centerY=375;
 panel('halo',175,centerY-200,400,400,accent+'19',undefined,200);
 panel('disc',231,centerY-144,288,288,'#F7EAC918','#D3B874',144);
 if(gather){
  [468,400,334].forEach((size,i)=>{
   const ring=panel('gather-ring-'+i,375-size/2,centerY-size/2,size,size,'#FFFFFF00',i===1?accent:'#DFC98D',size/2);
   ring.opacity=.3+i*.18;ring.transition={at:result.at,duration:EQUIPMENT_BREAKTHROUGH_GATHER_MS,scale:1.16+i*.05,fade:true};
  });
  for(let i=0;i<18;i++){
   const angle=i*Math.PI*2/18,radius=52+(i%3)*23,delay=(i%3)*75;
   const spark=panel('gather-spark-'+i,375+Math.cos(angle)*radius-4,centerY+Math.sin(angle)*radius-9,8,18,i%2?cream:accent);
   spark.points=[.5,0,1,.5,.5,1,0,.5];spark.rotation=angle*180/Math.PI+90;
   spark.transition={at:result.at+delay,duration:EQUIPMENT_BREAKTHROUGH_GATHER_MS-delay,dx:Math.cos(angle)*190*scale,dy:Math.sin(angle)*190*scale,scale:.4,fade:true};
  }
 }else if(phase===1){
  [510,428].forEach((size,i)=>{
   const ring=panel('burst-ring-'+i,375-size/2,centerY-size/2,size,size,'#FFFFFF00',i?accent:cream,size/2);
   ring.strokeWidth=(i?5:3)*scale;ring.transition={at:burstAt,duration:EQUIPMENT_BREAKTHROUGH_BURST_MS,scale:.35,exit:true};
  });
  const flash=panel('burst-glow',181,centerY-194,388,388,'#FFEDBA66',undefined,194);
  flash.transition={at:burstAt,duration:EQUIPMENT_BREAKTHROUGH_BURST_MS,scale:.6,exit:true};
  for(let i=0;i<16;i++){
   const angle=i*Math.PI/8,radius=220+(i%2)*20;
   const spark=panel('burst-spark-'+i,375+Math.cos(angle)*radius-4,centerY+Math.sin(angle)*radius-11,8,22,i%2?accent:cream);
   spark.points=[.5,0,1,.5,.5,1,0,.5];spark.rotation=angle*180/Math.PI+90;
   spark.transition={at:burstAt,duration:EQUIPMENT_BREAKTHROUGH_BURST_MS,dx:-Math.cos(angle)*150*scale,dy:-Math.sin(angle)*150*scale,exit:true};
  }
 }
 p.image(prefix+'model','equipmentAtlas',X(223),Y(centerY-152),304*scale,304*scale,{crop:equipmentArtCrop(result.slot,d.path),fit:'contain',transition:{at:gather?result.at:burstAt,duration:gather?EQUIPMENT_BREAKTHROUGH_GATHER_MS:360,scale:gather?.9:1.14}});
 const quality=gather?result.from.quality:result.to.quality;
 rarityPlaque(p,prefix+'quality',quality,X(310),Y(550),130*scale,42*scale,26*scale);
 text('stage',gather?'灵气汇聚 · 淬炼器魂':'突破成功',625,gather?30:48,gather?'#DBD5AA':cream);
 if(!gather){
  p.items[p.items.length-1].font='brush';
  p.items[p.items.length-1].transition={at:burstAt,duration:360,dy:18*scale,fade:true,scale:.86};
 }
 text('grades',ARTIFACT_QUALITY_NAMES[result.from.quality]+' Lv.'+result.from.level+'  →  '+ARTIFACT_QUALITY_NAMES[result.to.quality]+' Lv.'+result.to.level,721,27);
 const bonus=text('bonus',attribute+'加成  '+equipmentPercent(result.from.quality,result.from.level)+'%  →  '+equipmentPercent(result.to.quality,result.to.level)+'%',780,30,'#DCECCB');
 const total=text('total','弟子总'+attribute+'  '+result.before+'  →  '+result.after,837,26,'#DCECCB');
 for(const e of [bonus,total]){
  if(gather)e.opacity=.4;
  else e.transition={at:burstAt,duration:400,dy:12*scale,fade:true};
 }
 text('hint',gather?'淬灵入器，静候蜕变':'品阶提升 · '+attribute+' +'+(result.after-result.before),925,22,'#BECAA9');
 for(const e of p.items)if(e.kind==='text'){e.font??='roster';e.lineHeight??=(e.size??23)*1.3;}
 return p.items;
}
