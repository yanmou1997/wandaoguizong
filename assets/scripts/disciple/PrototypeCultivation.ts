import {Element} from '../ui/HomeView';
import {Disciple} from './DiscipleData';
import {Page,W,ink,jade,gold,lightGold,muted,motto} from './DiscipleTheme';

export interface TrainingDisplay {busyLabel?:string;immortal?:boolean;overflow?:number}
export interface BreakthroughDisplay {baseChance:number;insight:number;pillStocks:number[];guaranteed:boolean;forced:boolean;reason?:string}
const percent=(value:number)=>Math.round(value*100)+'%';

export function approvedTraining(d:Disciple,height:number,realm:string,xp:number,required:number,stones:number,pills:number,gainStone:number,gainPill:number,ready:boolean,busy:boolean,navTop=height-108,display:TrainingDisplay={}):Element[]{
  const p=new Page(height,navTop),heroH=Math.round(height*.495),panelY=heroH-4,panelBottom=p.navY-57;
  const unit=(panelBottom-panelY)/500,Y=(n:number)=>panelY+n*unit,H=(n:number)=>n*unit;
  const major=realm.replace(/初期|中期|后期/g,''),stage=realm===major?'圆满':realm.slice(-2);
  p.hero(d,heroH,'training-name');p.header('修 行 阁','training:back');
  const ringX=410,ringY=Math.max(168,heroH*.27),ringD=266;
  p.panel('training-realm-halo',ringX-16,ringY-16,ringD+32,ringD+32,'#BEDCD666','#F3E1A1',149);
  p.panel('training-realm-outer',ringX-7,ringY-7,ringD+14,ringD+14,'#B7D5C66B','#C6A76B',140);
  p.panel('training-realm-ring',ringX,ringY,ringD,ringD,'#5E958666','#D5BF83',133);
  p.panel('training-realm-inner',ringX+24,ringY+24,218,218,'#F8F5E5E8','#D5BD80',109);
  p.panel('training-realm-core',ringX+34,ringY+34,198,198,'#F8F6E6AC','#E2CE9A',99);
  for(let i=0;i<8;i++){const a=i*Math.PI/4,cx=ringX+133+Math.cos(a)*140,cy=ringY+133+Math.sin(a)*140;p.diamond('training-realm-jewel-'+i,cx-6,cy-6,12,i%2?lightGold:'#77B5A4');}
  p.diamond('training-realm-crown',ringX+118,ringY-34,30,'#D5BA79');
  p.diamond('training-realm-crown-inner',ringX+126,ringY-26,14,'#65A69A');
  p.text('training-realm',display.immortal?'仙\n成':major.split('').join('\n'),ringX+58,ringY+40,150,145,65,ink);
  p.items[p.items.length-1].lineHeight=70;
  p.tag('training-stage',stage,ringX+65,ringY+195,136,45,'paper',25);
  p.panel('training-realm-beam',ringX+132,ringY+275,2,44,'#CDA963');
  p.diamond('training-realm-beam-end',ringX+125,ringY+311,16,'#75B1A3');
  p.text('training-verse','云上有清光，心中自有道。',351,heroH-95,355,34,21,ink);
  p.text('training-verse-second',motto(d),357,heroH-61,343,32,20,ink);
  p.tag('training-side-insight','修\n行\n感\n悟',686,130,44,118,'jade',18);
  p.items.find(e=>e.id==='training-side-insight')!.action='training:insight';
  p.tag('training-side-log','修\n行\n志',686,264,44,104,'gold',18);
  p.items.find(e=>e.id==='training-side-log')!.action='training:log';
  p.panel('training-prev',19,heroH-184,48,65,'#204D4766',gold,0,'training:prev');
  p.text('training-prev-label','‹',22,heroH-184,42,63,42,'#FFF0CB');
  p.panel('training-next',686,heroH-184,48,65,'#204D4766',gold,0,'training:next');
  p.text('training-next-label','›',689,heroH-184,42,63,42,'#FFF0CB');
  p.items.find(e=>e.id==='disciple-hero-name-plaque')!.action='training:choose';
  p.parchment('training-paper',28,panelY,694,panelBottom-panelY);
  p.heading('training-progress-title','修行进度',64,Y(14),615);
  p.diamond('training-progress-seal',76,Y(73),19,'#B7995D');
  p.text('training-progress-value',display.immortal?'道境圆满 · 已飞升成仙':`修为   ${xp} / ${required}`,112,Y(59),533,H(45),29,ink,'left');
  p.bar('training-progress',115,Y(116),537,H(20),display.immortal?1:xp/Math.max(1,required));
  p.diamond('training-progress-start',107,Y(118),16,'#C9AB67');
  p.diamond('training-progress-end',644,Y(118),16,'#C9AB67');
  const tip=busy?`${d.name}${display.busyLabel??'任务进行中'}，完成后可继续修行。`:display.immortal?'大道已成，静观山海。':ready?display.overflow?`修为圆满 · 待吸收 ${display.overflow} 修为`:'修为已满，可破境问道。':'道阻且长，行则将至。';
  p.text('training-tip',tip,74,Y(149),600,H(33),20,muted);
  p.rule('training-section-rule',58,Y(198),633);
  p.heading('training-resource-title','修行资源',64,Y(210),615);
  const resourceY=Y(266),resourceH=H(78);
  p.panel('training-stone-resource',60,resourceY,296,resourceH,'#F7F4E8C9','#CBB991',4,'training:resources');
  p.image('training-stone-icon','alchemyItems',76,resourceY+H(8),60,H(62),{crop:{x:0,y:0,w:.25,h:.2},fit:'contain'});
  p.text('training-stone-name','灵石',151,resourceY+H(9),128,H(26),21,ink,'left');
  p.text('training-stones',String(stones),151,resourceY+H(34),144,H(38),31,jade,'left');
  p.text('training-stone-arrow','›',319,resourceY+H(17),27,H(42),35,ink);
  p.panel('training-pill-resource',386,resourceY,296,resourceH,'#F7F4E8C9','#CBB991',4,'training:alchemy');
  p.image('training-pill-icon','alchemyItems',401,resourceY+H(8),60,H(62),{crop:{x:.5,y:.2,w:.25,h:.2},fit:'contain'});
  p.text('training-pill-name','聚气丹',477,resourceY+H(9),128,H(26),21,ink,'left');
  p.text('training-pills',String(pills),477,resourceY+H(34),144,H(38),31,jade,'left');
  p.text('training-pill-arrow','›',645,resourceY+H(17),27,H(42),35,ink);
  const actionY=Y(364),actionH=H(117);
  if(busy){
    p.button('training-view-task','查 看 任 务',44,actionY,320,actionH,'training:task','jade',31);
    p.button('training-change','更 换 弟 子',386,actionY,320,actionH,'training:choose','gold',31);
  }else if(display.immortal){
    p.button('training-change','择 选 同 门 · 继 续 培 养',75,actionY,600,actionH,'training:choose','jade',28);
  }else if(ready){
    p.button('breakthrough-open','破 境 问 道',75,actionY,600,actionH,'breakthrough:open','gold',34);
    const label=p.items.find(e=>e.id==='breakthrough-open-label')!;label.y=actionY+H(14);label.h=H(57);
    p.text('training-breakthrough-note','修为圆满 · 前往突破大境界',102,actionY+H(76),546,H(28),20,'#F8E9C4');
  }else{
    p.button('train-stone',stones>=100?'打 坐 修 行':'灵 石 不 足',43,actionY,322,actionH,stones>=100?'train:stone':'training:stones','jade',30);
    const stoneLabel=p.items.find(e=>e.id==='train-stone-label')!;stoneLabel.x=113;stoneLabel.y=actionY+H(14);stoneLabel.w=231;stoneLabel.h=H(49);
    p.icon('train-stone-meditate','meditate',58,actionY+H(24),50,H(51),'#E9D7A8');
    p.text('train-stone-note',stones>=100?`消耗100 · 预计+${gainStone}`:'查看灵石获取途径',56,actionY+H(78),297,H(28),19,'#EEDFB9');
    p.button('train-pill',pills?'服 用 1 颗':'前 往 炼 丹',386,actionY,322,actionH,pills?'train:pill':'training:alchemy','gold',30);
    const pillLabel=p.items.find(e=>e.id==='train-pill-label')!;pillLabel.x=453;pillLabel.y=actionY+H(14);pillLabel.w=236;pillLabel.h=H(49);
    p.image('train-pill-art','alchemyItems',402,actionY+H(20),57,H(58),{crop:{x:.5,y:.2,w:.25,h:.2},fit:'contain'});
    p.text('train-pill-note',pills?`库存${pills} · 预计+${gainPill}修为`:'库存0 · 炼制聚气丹',397,actionY+H(78),301,H(28),19,'#F8E9C4');
  }
  for(const item of p.items)if(item.kind==='text'&&!item.text?.includes('\n')&&(item.size??0)>item.h)item.size=item.h;
  p.nav();return p.items;
}

export function approvedBreakthrough(d:Disciple,height:number,from:string,to:string,xp:number,required:number,chance:number,pillBonus:number,stones:number,stoneCost:number,herbs:number,herbCost:number,pillIndex:number,canBegin:boolean,navTop=height-108,display:BreakthroughDisplay={baseChance:chance-pillBonus,insight:0,pillStocks:[0,0,0,0],guaranteed:chance-pillBonus>=1,forced:false}):Element[]{
  const p=new Page(height,navTop),heroH=Math.round(height*.405),panelY=heroH,panelBottom=p.navY-9;
  const unit=(panelBottom-panelY)/700,Y=(n:number)=>panelY+n*unit,H=(n:number)=>n*unit;
  p.image('break-hero-art',d.order%2===0?'ritualFemale':'ritualMale',0,0,W,heroH,{crop:{x:0,y:0,w:1,h:.76}});
  p.panel('break-hero-wash',564,91,186,heroH-91,'#EEF3DE73',undefined,0,undefined,['#F2F0D775','#ECF1DFBF']);
  p.header('破 境 问 道','breakthrough:back');
  p.panel('break-name-plaque',48,124,69,Math.min(282,heroH-175),jade,gold,4);p.items[p.items.length-1].skin='jade';
  p.diamond('break-name-jewel',74,111,17,lightGold);
  p.text('break-name',d.name.split('').join('\n'),56,145,53,174,32,'#FFF0C9');
  p.tag('break-path',d.path.split('').join('\n'),61,330,43,60,'paper',21);
  p.panel('break-name-tassel',81,405,2,56,'#D5B877');
  p.text('break-vertical-title','破\n境\n问\n道',587,132,98,Math.min(312,heroH-144),57,ink);
  p.items[p.items.length-1].lineHeight=65;
  p.text('break-verse','道\n阻\n且\n长',702,heroH-152,25,123,20,ink);
  p.text('break-verse-second','行\n则\n将\n至',672,heroH-132,25,119,20,ink);
  p.parchment('break-paper',28,panelY,694,panelBottom-panelY);
  p.text('break-current-caption','当 前 境 界',101,Y(6),229,H(31),21,ink);
  p.text('break-target-caption','目 标 境 界',435,Y(6),229,H(31),21,ink);
  p.tag('break-current',from,108,Y(42),222,H(51),'jade',27);
  p.text('break-arrow','❯❯',349,Y(44),60,H(50),34,'#B18B48');
  p.tag('break-target',to,438,Y(42),222,H(51),'paper',27);
  p.rule('break-realm-rule',60,Y(106),630);
  p.text('break-requirement',`修为条件  ${xp} / ${required} · ${xp>=required?'已达瓶颈':'尚未达成'}`,103,Y(117),544,H(35),22,ink);
  p.bar('break-progress',178,Y(164),393,H(16),xp/Math.max(1,required));
  const chanceY=Y(204),chanceH=H(139),ringD=Math.min(186,H(164)),ringY=chanceY+(chanceH-ringD)/2;
  p.panel('break-chance-panel',43,chanceY,664,chanceH,jade,gold,1);p.corners('break-chance-corner',48,chanceY+5,654,chanceH-10);
  p.panel('break-chance-ring-outer',375-ringD/2-7,ringY-7,ringD+14,ringD+14,'#327A638E','#F2DE9B',(ringD+14)/2);
  p.panel('break-chance-ring',375-ringD/2,ringY,ringD,ringD,'#225C52','#D9BC70',ringD/2);
  p.diamond('break-chance-crown',367,ringY-12,16,'#F2D588');p.diamond('break-chance-tail',367,ringY+ringD-4,16,'#F2D588');
  p.text('break-chance-caption','破境机缘',295,ringY+ringD*.15,160,ringD*.23,22,'#F6E9C4');
  p.text('break-chance',percent(chance),287,ringY+ringD*.41,176,ringD*.43,49,'#FFDE91');
  p.text('break-basis','天赋基础\n'+percent(display.baseChance),69,chanceY+H(35),188,H(75),23,'#FFF3D9');
  p.items[p.items.length-1].lineHeight=30;
  p.text('break-insight-bonus',`感悟  +${percent(display.insight)}`,505,chanceY+H(23),180,H(33),20,'#FFF3D9');
  p.text('break-source-bonus',`破境丹  +${percent(pillBonus)}`,505,chanceY+H(61),180,H(33),20,'#FFF3D9');
  p.text('break-trait-bonus',display.forced?'特质 · 突破必成':'机缘随心，问道无惧',499,chanceY+H(99),192,H(27),17,'#E3D5AB');
  const costY=Y(365);
  p.diamond('break-cost-title-mark',50,costY+H(23),17,'#B89B63');
  p.text('break-cost-title','消耗资源',76,costY+H(9),140,H(38),26,ink,'left');
  p.image('break-cost-stone-art','alchemyItems',241,costY,45,H(52),{crop:{x:0,y:0,w:.25,h:.2},fit:'contain'});
  p.text('break-cost-stone-caption','消耗灵石',292,costY,164,H(25),18,ink,'left');
  p.text('break-cost-stones',`${stoneCost} / 当前 ${stones}`,292,costY+H(28),185,H(26),19,stones>=stoneCost?ink:'#A15443','left');
  p.panel('break-cost-divider',480,costY+H(4),1,H(48),'#CABD9D');
  p.image('break-cost-herb-art','alchemyItems',493,costY,45,H(52),{crop:{x:.25,y:0,w:.25,h:.2},fit:'contain'});
  p.text('break-cost-herb-caption','灵草',545,costY,131,H(25),18,ink,'left');
  p.text('break-cost-herbs',`${herbCost} / 当前 ${herbs}`,545,costY+H(28),149,H(26),19,herbs>=herbCost?ink:'#A15443','left');
  p.rule('break-cost-rule',51,Y(431),647);
  p.diamond('break-pill-title-mark',51,Y(450),17,'#B89B63');
  p.text('break-pill-title','辅助丹药',77,Y(440),143,H(38),26,ink,'left');
  p.text(display.guaranteed?'break-no-pill':'break-pill-note',display.guaranteed?'当前必成，无需使用破境丹':'选择破境丹，可提升本次突破成功率',239,Y(442),456,H(31),18,muted,'left');
  const cardY=Y(486),cardH=H(96),labels=['不使用','凡品','良品','上品','极品'],bonuses=[0,5,8,12,18];
  labels.forEach((label,i)=>{
    const x=49+i*132,selected=pillIndex===i,stock=i?display.pillStocks[i-1]??0:0,disabled=i>0&&(display.guaranteed||stock===0);
    p.panel('break-pill-'+i,x,cardY,123,cardH,selected?'#A77C42':'#F7F2E4E8',selected?'#F2D48D':'#CBBB99',3,disabled?undefined:'breakthrough:pill:'+i);
    p.items[p.items.length-1].disabled=disabled;
    if(selected){p.items[p.items.length-1].strokeWidth=3;p.corners('break-pill-selected-'+i,x+4,cardY+4,115,cardH-8);}
    if(i){
      p.image('break-pill-art-'+i,'alchemyItems',x+6,cardY+H(12),46,H(49),{crop:{x:[0,.5,.75,.5,.25][i],y:[0,.2,.6,.6,.4][i],w:.25,h:.2},fit:'contain',opacity:disabled?.55:1});
      p.text('break-pill-label-'+i,label,x+52,cardY+H(10),65,H(28),20,selected?'#FFF1D0':ink);
      p.text('break-pill-bonus-'+i,'+'+bonuses[i]+'%',x+52,cardY+H(38),65,H(27),21,selected?'#FFF1D0':ink);
      p.text('break-pill-stock-'+i,'库存 ×'+stock,x+4,cardY+H(69),115,H(25),18,selected?'#F4E5C1':disabled?'#978C77':muted);
    }else{
      p.text('break-pill-label-0','不使用',x+7,cardY+H(19),109,H(40),25,selected?'#FFF1D0':ink);
      p.text('break-pill-stock-0','—',x+7,cardY+H(65),109,H(25),22,selected?'#F4E5C1':muted);
    }
  });
  const note=display.reason||'失败不掉境界、修为与永久属性；感悟 +5%，上限25%。';
  p.text('break-keep-note',note,53,Y(590),644,H(29),18,display.reason?'#A15443':muted);
  p.button('break-return','返 回 修 行',31,Y(628),322,H(64),'breakthrough:back','jade',28);
  p.button('break-begin','开 始 突 破',371,Y(628),348,H(64),canBegin?'breakthrough:begin':'blocked','gold',28);
  for(const item of p.items)if(item.kind==='text'&&!item.text?.includes('\n')&&(item.size??0)>item.h)item.size=item.h;
  p.nav();return p.items;
}

export function approvedSuccess(height:number,from:string,to:string,hpBefore:number,hpAfter:number,attackBefore:number,attackAfter:number,name:string,portrait?:'discipleFemale'|'discipleMale'):Element[]{
  const p=new Page(height),heroH=Math.round(height*.54),cardY=heroH-10,cardBottom=height-243,unit=(cardBottom-cardY)/367,Y=(n:number)=>cardY+n*unit,H=(n:number)=>n*unit;
  // Keep the painted medallion anchored to its source coordinates at every height.
  const artY=62,artH=heroH+36-artY;
  p.image('success-hero-art',portrait==='discipleFemale'?'successFemale':'successMale',0,artY,W,artH,{crop:{x:0,y:0,w:1,h:artH/1000}});
  p.header('破 境 功 成','breakthrough:close-result');
  p.panel('success-name-plaque',45,184,69,220,jade,gold,4);p.items[p.items.length-1].skin='jade';
  p.diamond('success-name-crown',71,169,18,lightGold);
  p.text('success-name',name.split('').join('\n'),55,208,49,161,32,'#FFEDC5');
  p.panel('success-name-tassel',80,407,2,58,'#D5B877');p.diamond('success-name-gem',73,402,15,'#8AB5A1');
  p.text('success-glyph','成',portrait==='discipleFemale'?448:421,artY+115,180,186,123,'#A16A1A');
  p.parchment('success-paper',28,cardY,694,cardBottom-cardY);p.diamond('success-paper-crown',362,cardY-13,26,'#D2B779');
  p.text('break-result-heading','境 界 提 升',170,Y(15),410,H(46),32,ink);
  p.rule('success-realm-top-rule',62,Y(72),626);
  p.tag('success-from',from,117,Y(93),222,H(69),'paper',29);
  p.text('success-arrow','➜',347,Y(99),59,H(52),38,'#B48D49');
  p.tag('success-to',to,415,Y(93),220,H(69),'paper',29);
  p.rule('success-realm-bottom-rule',62,Y(180),626);
  p.text('success-stats-title','属 性 提 升',205,Y(192),340,H(36),25,'#91744E');
  p.panel('success-stats-paper',70,Y(239),610,H(109),'#F9F4E8D9','#CBB98A',5);
  const stat=(id:string,icon:'heart'|'sword',label:string,before:number,after:number,row:number)=>{
    p.icon(id+'-icon',icon,91,Y(row+8),31,H(33),'#8F805E');
    p.text(id+'-caption',label,134,Y(row),102,H(48),24,ink,'left');
    p.text(id,String(before),259,Y(row),109,H(48),26,ink);
    p.text(id+'-arrow','→',371,Y(row),41,H(48),26,'#B09959');
    p.text(id+'-after',String(after),419,Y(row),113,H(48),26,ink);
    p.text(id+'-delta','+'+(after-before)+' ↑',535,Y(row),128,H(48),27,jade);
  };
  stat('break-hp','heart','生命',hpBefore,hpAfter,243);
  p.panel('success-stats-rule',90,Y(292),570,1,'#D4C7A7');stat('success-attack','sword','攻击',attackBefore,attackAfter,296);
  p.button('success-continue','继 续 修 行',157,height-207,436,93,'breakthrough:close-result','jade',35);
  p.rule('success-motto-left',170,height-69,82);p.rule('success-motto-right',498,height-69,82);
  p.text('success-motto','天地有序 · 一念可成',249,height-89,252,39,20,'#6F6858');
  return p.items;
}
