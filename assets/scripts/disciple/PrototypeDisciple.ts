import {Element} from '../ui/HomeView';
import {Disciple,ActivityState,RECRUIT_RULES,TRAITS} from './DiscipleData';
import {CultivationState,initialCultivation,readyToBreakthrough,realmName} from '../progression/RealmData';
import {artifactArtCrop} from '../progression/ArtifactData';

import {Page,ink,jade,lightGold,muted,portrait,motto,pathIcon} from './DiscipleTheme';

function statusLabel(c:CultivationState,a:ActivityState){
  return a===ActivityState.ALCHEMY?'主炉中':a===ActivityState.EXPLORING?'游历中':a===ActivityState.DUNGEON?'副本中':readyToBreakthrough(c)?'可突破':'空闲';
}
export function approvedRoster(visible:Disciple[],height:number,pageCount:number,page:number,filter:string,sort:string,levels:Record<string,CultivationState>,activity:(id:string)=>ActivityState,navTop=height-140,totalCount=visible.length,pathFilter=filter,stateFilter=filter):Element[]{
  const p=new Page(height,navTop),top=Math.max(-24,(height-1334)*.13),cardTop=top+335,recruitY=p.navY-106;
  p.header('弟子名册','nav:home');
  p.panel('roster-count-wash',59,top+143,354,44,'#F8F5E77A',undefined,22);
  p.diamond('roster-count-mark',68,top+159,12,'#A78851');
  p.text('roster-count',`门下弟子 ${totalCount} / ${RECRUIT_RULES.capacity} 人`,91,top+144,390,43,26,ink,'left');
  p.rule('roster-count-rule',68,top+188,250);
  if(visible.length!==totalCount)p.text('roster-filter-count',`筛得 ${visible.length} 人`,535,top+150,146,34,20,muted);
  ['全部','剑修','儒修','御兽'].forEach((name,i)=>{
    const selected=pathFilter===name,x=63+i*161;
    p.tag('roster-filter-'+i,name,x,top+210,145,49,selected?'jade':'paper',27);
    p.items.find(e=>e.id==='roster-filter-'+i)!.action='filter:'+name;
    if(selected){p.panel('roster-filter-inset-'+i,x+5,top+214,135,41,'#FFFFFF00','#D5BD80',12);}
  });
  p.panel('roster-sort',65,top+278,143,42,'#F8F5EDEB','#BDAF90',21,'sort');
  p.text('roster-sort-label',sort+' ▾',65,top+278,143,42,23,ink);
  ['可突破','空闲','游历中'].forEach((name,i)=>{
    const selected=stateFilter===name,x=226+i*158;
    p.panel('roster-state-'+i,x,top+278,141,42,selected?jade:'#F8F5EDEB',selected?lightGold:'#BDAF90',21,'filter:'+name);
    p.text('roster-state-label-'+i,name,x,top+278,141,42,23,selected?'#FAEBCB':ink);
  });
  const shown=visible.slice(page*4,page*4+4),gap=12,cardH=(recruitY-21-cardTop-gap*3)/4;
  shown.forEach((d,i)=>{
    const y=cardTop+i*(cardH+gap),state=levels[d.id]??initialCultivation(),status=statusLabel(state,activity(d.id));
    p.parchment('roster-card-'+i,27,y,696,cardH);
    p.image('roster-portrait-'+i,portrait(d),33,y+6,243,cardH-12,{crop:{x:.01,y:.015,w:.55,h:.34}});
    p.panel('roster-portrait-rule-'+i,276,y+6,2,cardH-12,'#BA9F64');
    p.quality('roster-quality-'+i,d.quality,46,y+11,44,78,true);
    p.corners('roster-frame-'+i,31,y+4,688,cardH-8);
    const compact=cardH<155;
    p.text('roster-name-'+i,d.name,293,y+9,119,compact?39:44,compact?33:36,ink,'left');
    p.tag('roster-path-'+i,d.path,411,y+18,68,30,'paper',20);
    p.tag('roster-realm-'+i,realmName(state),487,y+18,106,30,'paper',19);
    p.panel('roster-status-'+i,601,y+17,106,32,status==='可突破'?'#B35148':status==='空闲'?'#548B7D':'#AB8549',undefined,16);
    p.text('roster-status-label-'+i,status,601,y+17,106,32,20,'#FFF6DE');
    if(status==='可突破')p.panel('roster-ready-'+i,695,y+10,13,13,'#C74137','#F2CA90',7);
    p.text('roster-motto-'+i,motto(d),295,y+(compact?49:cardH*.35),384,compact?22:29,compact?19:21,'#4E625A','left');
    const statY=y+cardH-(compact?55:61);
    ([['天赋',d.talent,pathIcon(d)],['炼丹',d.alchemy,'alchemy'],['气运',d.luck,'scroll']] as const).forEach(([label,value,icon],j)=>{
      const sx=293+j*126;
      if(j)p.panel('roster-stat-divider-'+i+'-'+j,sx-7,statY,1,47,'#D2C8B0');
      p.panel('roster-stat-seal-'+i+'-'+j,sx,statY+3,43,43,'#DCE6DACC',undefined,22);
      p.icon('roster-stat-icon-'+i+'-'+j,icon,sx+6,statY+9,31,31,'#47796D');
      p.text('roster-stat-label-'+i+'-'+j,label,sx+48,statY-1,73,25,19,'#59695E','left');
      p.text('roster-stat-value-'+i+'-'+j,String(value),sx+48,statY+22,73,compact?26:31,compact?25:27,ink,'left');
    });
    p.diamond('roster-card-arrow-seal-'+i,683,y+cardH*.53,26,'#C8B687');
    p.text('roster-card-chevron-'+i,'›',678,y+cardH*.53-7,36,40,35,jade);
    p.panel('roster-open-'+i,27,y,696,cardH,'#FFFFFF00',undefined,0,'detail:'+d.id);
    p.items[p.items.length-1].text='查看'+d.name+'详情';
  });
  if(!shown.length){p.parchment('roster-empty-paper',46,cardTop+25,658,246);p.icon('roster-empty-icon','lotus',345,cardTop+58,60,60,'#8A9C83');p.text('roster-empty','暂无符合条件的弟子',90,cardTop+126,570,50,28,jade);p.text('roster-empty-hint','再次点击状态筛选可取消筛选',90,cardTop+183,570,36,21,muted);}
  p.button('roster-prev','‹',72,recruitY+11,63,63,'page:prev','jade',38);
  p.items.find(e=>e.id==='roster-prev')!.disabled=page<=0;
  p.text('roster-page',`${page+1} / ${pageCount}`,143,recruitY+11,102,63,25,ink);
  p.button('roster-next','›',258,recruitY+11,63,63,'page:next','jade',38);
  p.items.find(e=>e.id==='roster-next')!.disabled=page>=pageCount-1;
  p.button('roster-recruit','招 募 弟 子',392,recruitY,328,82,'recruit','gold',35);
  p.nav();return p.items;
}
export function approvedDetail(d:Disciple,height:number,stats:{hp:number;maxHp:number;attack:number;defense:number;xp:number;cultivation:CultivationState;status:string},navTop=height-140):Element[]{
  const p=new Page(height,navTop),heroH=Math.min(height*.455,p.navY-602),contentBottom=p.navY-184;
  p.hero(d,heroH,'disciple-hero-name','detail-art');p.header('弟子详情','roster');
  const compact=heroH<510,nameY=heroH*(compact?.32:.365);
  p.quality('detail-grade',d.quality,448,nameY-49,89,39);
  p.text('detail-name',d.name,444,nameY,270,compact?74:91,compact?62:d.name.length>2?65:76,ink,'left');
  p.tag('detail-path',d.path,446,nameY+(compact?76:92),94,34,'paper',23);
  p.tag('detail-realm',realmName(stats.cultivation),551,nameY+(compact?76:92),143,34,'paper',22);
  p.text('detail-motto',motto(d),446,nameY+(compact?112:136),274,compact?30:43,22,ink,'left');
  p.tag('detail-trait',TRAITS[d.trait].name,446,nameY+(compact?146:183),163,compact?30:34,'paper',21);
  const arrowY=Math.min(heroH*.77,heroH-145);
  p.tag('detail-previous','‹',15,arrowY,40,53,'paper',35);p.items.find(e=>e.id==='detail-previous')!.action='detail-prev';
  p.tag('detail-next','›',695,arrowY,40,53,'paper',35);p.items.find(e=>e.id==='detail-next')!.action='detail-next';
  const quickY=heroH-79;
  ([['disciple','立绘','detail:portrait'],['book','传记','detail:biography'],['alchemy','丹药','growth:'+d.id],['scroll','法宝','artifact:open']] as const).forEach(([icon,label,action],i)=>{
    const x=468+i*65;
    p.panel('detail-quick-hit-'+i,x-5,quickY,61,73,'#FFFFFF00',undefined,0,action);
    p.items[p.items.length-1].text=label;
    p.panel('detail-quick-seal-'+i,x,quickY,47,47,'#49766ACC','#D4BF82',24);
    p.panel('detail-quick-ring-'+i,x+3,quickY+3,41,41,'#FFFFFF00','#F3EBD9A0',21);
    p.icon('detail-quick-icon-'+i,icon,x+9,quickY+8,30,30,'#F2E6BD');
    p.text('detail-quick-label-'+i,label,x-6,quickY+48,59,25,21,ink);
  });
  p.parchment('detail-info-paper',31,heroH-4,688,contentBottom-heroH+4);
  p.heading('detail-basic-title','基础属性',71,heroH+8,610);
  const statY=heroH+51,statH=92;
  ([['天赋',d.talent,pathIcon(d)],['炼丹',d.alchemy,'alchemy'],['气运',d.luck,'scroll']] as const).forEach(([label,value,icon],i)=>{
    const x=69+i*208;p.tag('detail-stat-box-'+i,'',x,statY,195,statH,'paper');
    p.panel('detail-stat-seal-'+i,x+18,statY+20,55,55,'#E1E7DAB0',undefined,28);
    p.icon('detail-stat-icon-'+i,icon,x+26,statY+28,39,39,'#49796B');
    p.text('detail-stat-label-'+i,label,x+103,statY+12,79,31,23,ink,'left');
    p.text('detail-stat-value-'+i,String(value),x+103,statY+43,79,43,35,jade,'left');
  });
  const combatY=statY+statH+9;
  p.panel('detail-combat-box',69,combatY,611,42,'#F8F5EAAA','#D0C3A4',5);
  ([['heart','生命',`${stats.hp} / ${stats.maxHp}`,247],['sword','攻击',String(stats.attack),174],['shield','防御',String(stats.defense),174]] as const).forEach(([icon,label,value,width],i)=>{
    const x=[81,328,502][i];if(i)p.panel('detail-combat-divider-'+i,x-8,combatY+7,1,28,'#D7C9AA');
    p.icon('detail-combat-icon-'+i,icon,x,combatY+9,25,25,'#777A67');
    p.text('detail-combat-label-'+i,label,x+32,combatY+3,49,36,21,ink,'left');
    p.text('detail-combat-value-'+i,value,x+87,combatY+3,width-96,36,23,ink,'left');
  });
  const progressY=combatY+52,progressH=86;
  p.panel('detail-progress-box',67,progressY,614,progressH,'#F6F3E69C','#CCC1A2',8);
  p.heading('detail-progress-title','修行进度',76,progressY+3,271);
  p.text('detail-progress-value',stats.cultivation.majorRealm==='immortal'?'道成飞升':`修为  ${stats.xp} / ${stats.cultivation.cultivationExpRequired}`,263,progressY+31,367,29,22,ink);
  p.bar('detail-progress',242,progressY+65,405,14,stats.xp/Math.max(1,stats.cultivation.cultivationExpRequired));
  const artY=contentBottom-107;
  if(artY-(progressY+progressH)>77){
    const traitY=progressY+progressH+14;
    p.icon('detail-trait-note-icon','lotus',82,traitY+7,42,42,'#739D8B');
    p.text('detail-trait-note-name',TRAITS[d.trait].name,139,traitY,479,29,23,ink,'left');
    p.text('detail-trait-note-body',TRAITS[d.trait].description,139,traitY+31,517,31,20,muted,'left');
  }
  p.panel('detail-artifact',67,artY,614,96,'#F8F5EBD9','#C9B688',8,'artifact:open');
  p.items[p.items.length-1].text='查看与更换法宝';
  p.diamond('detail-artifact-heading-mark',77,artY+21,14,'#B7985D');
  p.text('detail-artifact-heading','法宝',96,artY+10,54,38,23,ink,'left');
  p.panel('detail-artifact-image-frame',161,artY+7,81,81,'#234948','#D2B476',6);
  const previewId=d.path==='剑修'?'sword_qingming_sword_box':d.path==='儒修'?'scholar_shanhe_scroll':'beast_wanshou_bell';
  p.image('detail-artifact-model','artifactAtlas',165,artY+11,73,73,{crop:artifactArtCrop(previewId),fit:'contain',opacity:.8});
  p.text('artifact-slot-label','法宝 · 尚未装备',259,artY+11,364,36,25,ink,'left');
  p.text('artifact-slot-effect','游历山河，寻得本门法宝',259,artY+50,364,31,20,muted,'left');
  p.text('detail-artifact-chevron','›',643,artY+29,28,38,35,jade);
  const actionY=p.navY-173;
  p.button('detail-cultivate','修 行 培 养',72,actionY,292,78,'cultivate:'+d.id,'jade',31);
  p.button('detail-growth','使 用 丹 药',386,actionY,292,78,'growth:'+d.id,'gold',31);
  p.button('detail-return','‹  返回名册',49,p.navY-78,207,57,'roster','jade',23);
  p.button('detail-lock',d.locked?'解除保护':'设为保护',274,p.navY-78,202,57,'lock:'+d.id,'jade',23);
  p.button('detail-more','更多 ···',496,p.navY-78,207,57,'detail:more','jade',23);
  p.nav();return p.items;
}
export function approvedGrowth(d:Disciple,height:number,selected:'qi'|'body'|'blood',xp:number,required:number,attack:number,hp:number,counts:Record<'qi'|'body'|'blood',number>,action:string,feedback?:{before:number;after:number;name:string}|null):Element[]{
  const p=new Page(height),heroH=Math.min(590,height*.375,p.navY-663),progressY=heroH+2,cardsY=progressY+184,cardH=Math.min(350,Math.max(228,p.navY-244-cardsY));
  p.hero(d,heroH);p.header('丹养根骨','rogue:back');
  p.text('growth-poem','丹药入身\n永久成长',579,130,108,151,27,ink);
  p.parchment('growth-progress-paper',25,progressY,700,170);
  p.text('growth-progress-title','◇  修为进度',61,progressY+13,302,41,27,ink,'left');
  p.text('growth-progress-value',`修为  ${xp} / ${required}`,110,progressY+57,538,42,27,ink,'left');
  p.bar('growth-progress',105,progressY+111,540,18,xp/required);
  p.text('growth-progress-note','丹药化入经脉，修为渐长',148,progressY+136,453,31,19,muted);
  const options=[['qi','聚气丹','修为成长','#67B899'],['body','淬体丹','攻击永久+','#BD7A3E'],['blood','血元丹','生命永久+','#BC4B54']] as const;
  options.forEach(([id,label,effect,color],i)=>{
    const x=28+i*237,chosen=selected===id;
    p.panel('growth-pill-'+id,x,cardsY,221,cardH,chosen?'#FFF8E7F5':'#F7F3E8E9',chosen?'#E9C876':'#B7A47E',14,'rogue:growth:'+id);
    if(chosen)p.panel('growth-pill-selected-'+id,x+4,cardsY+4,213,cardH-8,'#FFFFFF00','#E7D28D',11);
    const orbY=cardsY+Math.max(19,(cardH-248)*.24);
    p.panel('growth-orb-aura-'+id,x+47,orbY,128,128,color+'34',undefined,64);
    p.image('growth-orb-art-'+id,'alchemyItems',x+34,orbY-10,154,154,{crop:{x:[.5,0,.25][i],y:[.2,.4,.4][i],w:.25,h:.2},fit:'contain'});
    p.text('growth-pill-name-'+id,label,x+12,cardsY+cardH-106,197,39,29,ink);
    p.text('growth-pill-effect-'+id,effect,x+12,cardsY+cardH-69,197,31,20,'#7E6D57');
    p.text('growth-pill-count-'+id,`库存 ${counts[id]}`,x+12,cardsY+cardH-38,197,31,20,counts[id]?ink:'#A45452');
  });
  const resultY=cardsY+cardH+12;
  p.parchment('growth-result-paper',32,resultY,686,114);
  p.text('growth-selected-name',options.find(v=>v[0]===selected)![1],117,resultY+12,233,45,29,ink,'left');
  p.text('growth-selected-effect',selected==='qi'?'修为 +300':selected==='body'?`攻击 ${attack} · 永久提升`:`生命 ${hp} · 永久提升`,355,resultY+12,316,45,25,jade);
  p.text('growth-feedback',feedback?`${feedback.name}  ${feedback.before} → ${feedback.after}`:'服用后效果永久保留',111,resultY+61,530,38,20,muted);
  const actionY=p.navY-94;
  p.button('growth-back','返回修行',32,actionY,280,77,'rogue:back','jade',28);
  p.button('growth-use',action==='growth:alchemy'?'前 往 炼 丹':action.startsWith('breakthrough:')?'破 境 问 道':'服 用 丹 药',327,actionY,390,77,action,'gold',29);
  p.nav();return p.items;
}
export {approvedTraining,approvedBreakthrough,approvedSuccess} from './PrototypeCultivation';
