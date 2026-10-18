import {Element} from '../ui/HomeView';
import {Disciple,TRAITS} from './DiscipleData';
import {CultivationState,realmName} from '../progression/RealmData';
import {artifactArtCrop} from '../progression/ArtifactData';
import {ink,jade,muted,motto} from './DiscipleTheme';
import {CultivationPage} from './CultivationPage';
export {approvedRoster} from './RosterPage';

export function approvedDetail(d:Disciple,height:number,stats:{hp:number;maxHp:number;attack:number;defense:number;xp:number;cultivation:CultivationState;status:string},contentBottom=height-32,topInset=0):Element[]{
 const p=new CultivationPage(),realm=realmName(stats.cultivation);
 p.hero(d,610,'detail-plaque-name','detail-art');p.header('弟子详情','roster');
 p.quality('detail-grade',d.quality,452,175,88,34);
 p.text('detail-name',d.name,420,219,283,85,d.name.length>2?65:77,ink);
 p.tag('detail-path',d.path,438,313,91,34,'paper',22);
 p.tag('detail-realm',realm,540,313,146,34,'paper',22);
 p.text('detail-motto',motto(d),424,361,282,42,23,ink);
 p.tag('detail-trait',TRAITS[d.trait].name,452,411,221,38,'paper',22);
 p.text('detail-status','状态：'+(stats.status==='宗门待命'?'空闲':stats.status),437,460,250,30,19,muted);
 [['detail-prev','‹',24],['detail-next','›',682]].forEach(([action,label,x])=>{p.tag(String(action),String(label),Number(x),460,44,52,'jade',31);p.items.find(e=>e.id===action)!.action=String(action);});
 (['立绘','传记','功法','装备'] as const).forEach((label,i)=>{
   const x=430+i*72;p.panel('detail-menu-'+i,x,520,54,54,'#32655CDF','#DFCEA0',27,['detail:portrait','detail:biography','detail:technique','artifact:open'][i]);
   p.icon('detail-menu-icon-'+i,(['disciple','scroll','book','sword'] as const)[i],x+11,530,32,32,'#F5E6BE');
   p.text('detail-menu-label-'+i,label,x-4,576,62,24,20,ink);
 });
 p.paper('detail-lower-paper',28,610,694,421);
 p.panel('detail-info-paper',44,620,662,148,'#FFFFFF00');p.heading('detail-basic-title','基础属性',64,622,615);
 (['sword','alchemy','scroll'] as const).forEach((icon,i)=>{
   const x=61+i*213;p.panel('detail-stat-box-'+i,x,671,200,88,'#F7F4E8B3','#CFC3A4',8);
   p.panel('detail-stat-seal-'+i,x+13,686,53,53,'#C6D9CB7A',undefined,27);
   p.icon('detail-stat-icon-'+i,icon,x+23,695,34,34,jade);
   p.text('detail-stat-label-'+i,['天赋','炼丹','气运'][i],x+82,679,100,29,22,ink,'left');
   p.text('detail-stat-value-'+i,String([d.talent,d.alchemy,d.luck][i]),x+82,710,100,39,32,ink,'left');
 });
 p.panel('detail-combat-box',61,773,628,42,'#EEF0E5B3','#D4C5A0',6);
 (['heart','sword','shield'] as const).forEach((icon,i)=>{const x=73+[0,263,451][i];p.icon('detail-combat-icon-'+i,icon,x,783,23,23,jade);p.text('detail-combat-label-'+i,['生命','攻击','防御'][i],x+30,779,49,29,20,ink);p.text('detail-combat-value-'+i,[stats.hp+' / '+stats.maxHp,String(stats.attack),String(stats.defense)][i],x+83,779,i?83:158,29,21,ink,'left');});
 p.heading('detail-progress-title','修行进度',64,820,614);
 p.text('detail-progress-realm',realm+' · '+d.path,78,855,216,32,21,ink,'left');
 p.text('detail-progress-value',stats.xp+' / '+stats.cultivation.cultivationExpRequired,307,853,354,34,25,ink);
 p.bar('detail-progress',255,892,410,17,stats.xp/Math.max(1,stats.cultivation.cultivationExpRequired));
 p.panel('detail-artifact',61,919,628,101,'#F7F4E8A3','#D4C5A0',8);
 p.panel('detail-artifact-image-frame',76,927,85,85,'#D2DED1','#BBA877',7);
 p.image('detail-artifact-model','artifactAtlas',80,931,77,77,{crop:artifactArtCrop('sword_qingming_sword_box'),fit:'contain',opacity:0});
 p.icon('detail-artifact-empty','gift',95,945,48,48,muted);
 p.text('artifact-slot-label','法宝 · 尚未装备',178,924,439,32,25,ink,'left');
 p.text('artifact-slot-effect','游历山河，寻得本门法宝',178,958,439,56,19,muted,'left');
 p.tag('detail-artifact-change','›',628,944,42,54,'jade',30);p.items.find(e=>e.id==='detail-artifact-change')!.action='artifact:open';
 p.button('detail-cultivate','修行培养',40,1041,326,72,'cultivate:'+d.id,'jade',34);
 p.button('detail-growth','使用丹药',385,1041,326,72,'growth:'+d.id,'gold',34);
 [['detail-return','返回名册','roster'],['detail-lock',d.locked?'解除保护':'设为保护','lock:'+d.id],['detail-more','更多 ···','detail:more']].forEach(([id,label,action],i)=>{p.tag(id,label,40+i*228,1131,215,49,'jade',22);p.items.find(e=>e.id===id)!.action=action;});
 return p.finishContent(height,contentBottom,topInset);
}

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
