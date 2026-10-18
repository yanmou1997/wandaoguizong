import {Element} from '../ui/HomeView';
import {Disciple} from './DiscipleData';
import {ink,jade,muted} from './DiscipleTheme';
import {CultivationPage} from './CultivationPage';
export {approvedRoster} from './RosterPage';

export {approvedDetail} from './DiscipleEquipmentPage';

export function approvedGrowth(d:Disciple,height:number,selected:'qi'|'body'|'blood',xp:number,required:number,attack:number,hp:number,counts:Record<'qi'|'body'|'blood',number>,action:string,feedback?:{before:number;after:number;name:string}|null,bottomInset=32):Element[]{
 const p=new CultivationPage();p.scene(d);p.header('培养丹','rogue:back');
 p.panel('growth-token',451,24,203,42,'#183B3CEB','#768D82',21,'recruit');
 p.icon('growth-token-icon','token',468,29,30,31,'#EADDB8');
 p.text('growth-token-value','招募令',506,28,128,34,22,'#F3ECD2');
 p.text('growth-title','弟子·丹养根骨',365,169,357,83,56,ink);p.items[p.items.length-1].font='brush';
 p.text('growth-subtitle','丹药入身，永久成长',400,255,306,33,21,muted);
 p.paper('growth-progress-paper',369,300,343,380);
 p.text('growth-name',d.name,414,320,254,64,49,ink);p.items[p.items.length-1].font='brush';
 p.text('growth-realm',d.path+' · 丹养根骨',406,386,270,36,22,muted);
 p.rule('growth-name-rule',400,432,282);
 p.paper('growth-value-paper',402,453,278,207);
 p.text('growth-progress-title','本次丹养 · '+(selected==='qi'?'修为':selected==='body'?'攻击':'生命'),418,469,247,42,27,ink);
 p.text('growth-progress-value',String(selected==='qi'?xp:selected==='body'?attack:hp),414,521,255,89,76,jade);
 p.text('growth-progress-note','聚气入脉，修为渐长',425,621,236,29,21,muted);
 p.paper('growth-selection-paper',22,752,706,464);p.section('growth-selection-title','择 一 丹 方',77,766,596);
 const options=[['qi','聚气丹','修为成长'],['body','淬体丹','攻击永久+'],['blood','血元丹','生命永久+']] as const;
 options.forEach(([id,label,effect],i)=>{
   const x=34+i*235,chosen=selected===id;
   p.paper('growth-pill-paper-'+id,x,822,215,291);
   p.panel('growth-pill-'+id,x+4,826,207,283,chosen?'#55A89424':'#FFFFFF00',chosen?'#E1B54B':'#BCAF92',9,'rogue:growth:'+id);
   if(chosen)p.corners('growth-pill-glow',x+4,826,207,283);
   p.image('growth-orb-art-'+id,'alchemyItems',x+19,846,177,163,{crop:{x:[.5,0,.25][i],y:[.2,.4,.4][i],w:.25,h:.2},fit:'contain'});
   p.text('growth-pill-name-'+id,label,x+12,1001,191,42,32,ink);
   p.text('growth-pill-effect-'+id,effect,x+12,1046,191,29,22,muted);
   p.text('growth-pill-count-'+id,'库存 '+counts[id],x+12,1081,191,27,22,counts[id]?'#927142':'#A23F36');
 });
 p.text('growth-selected-effect',feedback?`${feedback.name}  ${feedback.before} → ${feedback.after}`:selected==='qi'?'聚气丹 · 修为 +300 / 600 / 1200 / 2400':selected==='body'?'淬体丹 · 永久提升攻击':'血元丹 · 永久提升生命',70,1143,610,40,22,ink);
 p.button('growth-back','‹   返回',33,1210,279,85,'rogue:back','jade',35);
 p.button('growth-use',action==='growth:alchemy'?'前往炼丹':action==='rogue:back'?'任务中 · 返回':action.startsWith('breakthrough:')?'破境问道':'服 用 1 颗',345,1210,373,85,action,'gold',38);
 return p.finish(height,bottomInset);
}
export {approvedTraining,approvedBreakthrough,approvedSuccess} from './PrototypeCultivation';
