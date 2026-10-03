import {Element} from '../ui/HomeView';
import {Disciple} from './DiscipleData';
import {discipleArt} from './DiscipleDossier';
import {TRAITS,TRAIT_GLYPHS,TRAIT_COLORS} from './TraitData';
import {RECRUIT_RULES} from './DiscipleData';

/** Recruitment is a scroll scene. Slip ink does not inherit card opacity animations. */
export function recruitPresentation(ds:Disciple[],chosen:number,height:number,result=false,at=0,tokens=0,count=0):Element[]{
 const e:Element[]=[],h=Math.min(932,height*.76),y=(height-h)/2,s=h/900,Y=(v:number)=>y+v*s,H=(v:number)=>v*s;
 const panel=(id:string,x:number,yy:number,w:number,hh:number,fill:string,stroke?:string,action?:string,radius=10)=>{const item:Element={id,kind:'panel',x,y:Y(yy),w,h:H(hh),fill,stroke,radius,action};e.push(item);return item;};
 const text=(id:string,value:string,x:number,yy:number,w:number,hh:number,size=24,color='#284840')=>e.push({id,kind:'text',text:value,x,y:Y(yy),w,h:H(hh),size,color,align:'center'});
 const rarity=result?TRAITS[ds[0].trait].rarity:'normal',theme=TRAIT_COLORS[rarity],warm=rarity==='red'?'#A6483F':rarity==='gold'?'#9A7137':'#4A786B';
 e.push({id:'modal-scrim',kind:'panel',x:0,y:0,w:750,h:height,fill:'#091F28E8',action:'blocked'});
 panel('recruit-shadow',37,8,676,894,'#0C2928B8');
 panel('recruit-scroll',46,0,658,900,'#F3EBDC',theme.edge,'blocked',18).strokeWidth=3;
 panel('recruit-top-band',58,11,634,93,result?'#263F3B':'#234541',theme.edge,undefined,12);
 text('recruit-kicker',result?'青 云 仙 宗  ·  弟 子 谱':'青 云 仙 宗  ·  仙 缘 录',94,19,562,26,18,'#DCC896');
 text('recruit-title',result?'仙 缘 已 至':'山 门 求 道',91,42,568,52,39,'#F9EBCB');
 panel('recruit-top-rule',91,117,568,2,theme.edge);
 if(!result){
  text('recruit-intro',`三位候选人择其一 · 消耗招募令×${RECRUIT_RULES.cost} · 当前${tokens}枚 · 弟子${count}/${RECRUIT_RULES.capacity}`,58,127,634,42,19,'#526A5D');
  ds.forEach((d,i)=>{
   const x=72+i*204,active=chosen===i;
   panel('candidate-shadow-'+i,x+4,199,194,527,'#78928455');
   panel('candidate-'+i,x,192,192,527,active?'#E7D6AD':'#D1DDCF',active?'#B4894B':'#83A497','candidate:'+i,13).strokeWidth=active?3:2;
   panel('candidate-inner-'+i,x+10,203,172,505,active?'#F5EACD':'#E9EFE4','#BDAE82','candidate:'+i,8);
   panel('candidate-spine-'+i,x+20,218,152,4,active?'#BB9558':'#8FAF9F');
   panel('candidate-medallion-'+i,x+32,277,128,128,active?'#D8C085':'#B8CFBB',active?'#A67539':'#739787',undefined,64).strokeWidth=3;
   panel('candidate-medallion-inset-'+i,x+43,288,106,106,active?'#EEE0B6':'#DAE6D5',active?'#B49157':'#93B49D',undefined,53);
   text('candidate-seal-'+i,d.name.slice(0,1),x+41,298,110,88,66,active?'#73562C':'#44695B');
   panel('candidate-vertical-left-'+i,x+37,437,2,157,active?'#C4A16A':'#A6BEAA');
   panel('candidate-vertical-right-'+i,x+153,437,2,157,active?'#C4A16A':'#A6BEAA');
   text('candidate-mark-'+i,d.name+' · '+d.path,x+17,450,158,48,19,'#4D6858');
   text('candidate-quality-'+i,d.quality+' · '+TRAITS[d.trait].name,x+17,501,158,42,18,'#765D37');
   text('candidate-stats-'+i,`天赋${d.talent} 炼丹${d.alchemy}\n气运${d.luck}`,x+17,550,158,63,18,'#4D6858');
   text('candidate-selected-'+i,active?'已 选 玉 简':'轻 触 择 缘',x+13,646,166,43,22,active?'#886229':'#607B68');
  });
  text('recruit-footnote','三位候选已固定；重新打开不会刷新。',125,743,500,30,20,'#728679');
  panel('modal-cancel',78,804,260,75,'#496C64','#B8C5AE','close');text('modal-cancel-label','暂且等等',78,804,260,75,27,'#F7EBD2');
  panel('modal-confirm',372,804,300,75,'#A77E3D','#E6C784','confirm-recruit');text('modal-confirm-label','揭 晓 仙 缘',372,804,300,75,29,'#FFF4D7');
 }else{
  const d=ds[0],trait=TRAITS[d.trait],glyph=TRAIT_GLYPHS[d.trait];
  panel('reveal-portrait-shadow',66,145,313,603,'#96A38B66');
  panel('reveal-portrait-frame',73,139,307,603,'#E6DDC7',theme.edge,undefined,8).strokeWidth=3;
  e.push({id:'reveal-portrait',kind:'image',image:discipleArt(d),x:82,y:Y(148),w:289,h:H(585),fit:'cover',clip:true,transition:{at:at+120,duration:520,fade:true,scale:.94,originX:225,originY:Y(445)}});
  panel('reveal-portrait-footer',82,679,289,54,'#213D3BCC');text('reveal-portrait-legend','入 宗 · '+d.path,87,684,279,43,22,'#F9E8C6');
  panel('reveal-quality-banner',400,145,274,42,warm,theme.edge,undefined,6);
  text('reveal-quality',d.quality+' · '+d.path+' · 练气初期',407,148,260,36,20,'#FFF0D2');
  panel('reveal-seal-halo',478,201,116,116,theme.wash,theme.edge,undefined,58).strokeWidth=3;
  panel('reveal-seal-core',492,215,88,88,'#F7EEDB',theme.edge,undefined,44);
  if(rarity!=='normal')for(let i=0;i<6;i++){const a=i*Math.PI/3,cx=536+Math.cos(a)*70,cy=259+Math.sin(a)*70;
   const mark=panel((rarity==='red'?'reveal-dao-rune-':'reveal-gold-rune-')+i,cx-5,cy-10,10,20,rarity==='red'?'#C76D57':'#D3B466',theme.edge,undefined,5);mark.rotation=i*60;
  }
  text('reveal-trait-glyph',glyph,504,221,64,75,53,warm);
  text('reveal-name',d.name,397,325,280,62,41,'#263F3A');
  panel('reveal-name-rule',432,393,210,2,theme.edge);
  text('reveal-stat-heading','根 骨 资 质',398,410,277,36,21,'#587268');
  const stats:[string,number][]=[['天赋',d.talent],['炼丹',d.alchemy],['气运',d.luck]];
  stats.forEach(([label,value],i)=>{const x=399+i*94;panel('reveal-stat-card-'+i,x,452,86,93,'#E8E4D5','#BBAF8D',undefined,7);text('reveal-stat-label-'+i,label,x+2,462,82,26,19,'#69786A');text('reveal-stat-value-'+i,String(value),x+2,490,82,44,31,warm);});
  const strongest=[...stats].sort((a,b)=>b[1]-a[1])[0];text('reveal-strength','突出能力 · '+strongest[0]+' '+strongest[1],399,546,274,22,18,'#806637');
  panel('reveal-trait-paper',399,568,274,139,rarity==='red'?'#F6E0D2':rarity==='gold'?'#F6EACD':'#E5EFE4',theme.edge,undefined,9);
  panel('reveal-trait-left',399,568,5,139,warm);
  text('modal-trait',trait.name,412,580,249,49,31,warm);
  panel('reveal-trait-rule',427,632,218,2,theme.edge);
  text('reveal-trait-effect',trait.description,409,644,257,48,20,'#455E52');
  panel('reveal-entered-mark',422,719,224,39,'#537D6940');text('reveal-entered','已 入 宗 门',424,719,220,39,21,'#527665');
  panel('reveal-bottom-rule',78,776,594,2,theme.edge);
  panel('modal-close',78,804,260,75,'#496C64','#B8C5AE','recruit:again');text('modal-close-label','继续招募',78,804,260,75,27,'#F7EBD2');
  panel('modal-view',372,804,300,75,'#A77E3D','#E6C784','view-recruited');text('modal-view-label','查看并培养',372,804,300,75,27,'#FFF4D7');
 }
 for(const [i,x] of [68,674].entries())for(const [j,yy] of [129,767].entries()){
  panel('recruit-corner-h-'+i+'-'+j,x,yy,20,2,theme.edge);panel('recruit-corner-v-'+i+'-'+j,i?x+18:x,yy,2,19,theme.edge);
 }
 return e;
}
