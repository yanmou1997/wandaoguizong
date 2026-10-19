import {disciplePortrait} from './DiscipleAppearance';
import {Element} from '../ui/HomeView';
import {Disciple} from './DiscipleData';
import {ink,jade,gold,lightGold,muted} from './DiscipleTheme';
import {CultivationPage} from './CultivationPage';
export interface TrainingDisplay {busyLabel?:string;immortal?:boolean;overflow?:number}
export interface BreakthroughDisplay {baseChance:number;insight:number;pillStocks:number[];guaranteed:boolean;forced:boolean;reason?:string}
const percent=(value:number)=>Math.round(value*100)+'%';
const BREAKTHROUGH_LAYERS:NonNullable<Element['layer']>[]=['SceneBackground','Portrait','PortraitAmbientFX','ContentBackground','ContentText','FunctionalUI','Decoration','TransitionFX','SystemSafeArea'];
function breakthroughLayer(e:Element):NonNullable<Element['layer']>{
 if(e.id==='disciple-scene-bg')return 'SceneBackground';
 if(e.id==='break-hero-art')return 'Portrait';
 if(e.id.startsWith('break-portrait-mist-'))return 'PortraitAmbientFX';
 if(/-frame-|-(?:corner|inner)(?:-|$)/.test(e.id))return 'Decoration';
 if(e.id==='BreakthroughChanceRing'||e.id.startsWith('disciple-header-')||e.id.startsWith('break-chance')||e.id.startsWith('break-basis')||e.id.startsWith('break-talent')||e.id.startsWith('break-source-')||e.id.startsWith('break-pill-')||e.id.startsWith('break-return')||e.id.startsWith('break-begin')||e.id.startsWith('break-name-plaque'))return 'FunctionalUI';
 if(e.kind==='text')return 'ContentText';
 return 'ContentBackground';
}

export function approvedTraining(d:Disciple,height:number,realm:string,xp:number,required:number,stones:number,pills:number,gainStone:number,gainPill:number,ready:boolean,busy:boolean,contentBottom=height-32,display:TrainingDisplay={},topInset=0):Element[]{
 const p=new CultivationPage();p.hero(d,650,'training-name','detail-art');p.header('修行阁','training:back');
 p.items.find(e=>e.id==='disciple-hero-name-plaque')!.action='training:choose';
 p.seal('training-realm',550,338,330,true);
 const major=realm.replace(/(初期|中期|后期)$/,''),stage=realm.match(/(初期|中期|后期)$/)?.[0]??'道成';
 p.text('training-realm',display.immortal?'飞\n升':major.split('').join('\n'),494,265,112,147,major.length>2?40:62,'#183C3B');p.items[p.items.length-1].lineHeight=69;
 p.tag('training-stage',stage,478,454,145,40,'paper',28);
 p.text('training-talent',d.path+' · 天赋 '+d.talent,420,501,269,34,23,ink);
 p.text('training-verse','云上有清光，心中自有道。\n以道养人，与天同修。',401,545,311,66,21,ink);p.items[p.items.length-1].lineHeight=31;
 [['training-prev','‹','training:prev',343],['training-next','›','training:next',693]].forEach(([id,label,action,x])=>{p.tag(String(id),String(label),Number(x),478,40,48,'jade',30);p.items.find(e=>e.id===id)!.action=String(action);});
 p.paper('training-paper',28,650,694,380);p.heading('training-progress-title','修行进度',66,665,612);
 p.text('training-progress-caption','修为',94,722,99,41,30,ink,'left');
 p.text('training-progress-value',display.immortal?'道成飞升':xp+' / '+required,209,720,450,43,32,ink,'left');
 p.bar('training-progress',98,784,560,22,display.immortal?1:xp/Math.max(1,required));
 p.diamond('training-progress-gem',95+544*Math.min(1,xp/Math.max(1,required)),783,24,'#E2BC68');
 p.text('training-tip',busy?d.name+(display.busyLabel??'任务进行中'):display.immortal?'大道已成，静观山海。':ready?'修为已满，可破境问道。':'道阻且长，行则将至。',80,824,591,32,22,muted);
 p.heading('training-resource-title','修行资源',66,868,612);
 p.panel('training-resource-box',61,924,628,88,'#FFFFFF00');
 [0,1].forEach(i=>{const x=61+i*321;p.panel('training-resource-card-'+i,x,924,307,88,'#FFFFFF00',undefined,0,i?'training:alchemy':'training:resources');p.image(i?'training-pill-icon':'training-stone-icon','alchemyItems',x+18,939,61,61,{crop:{x:i?.5:0,y:i?.2:0,w:.25,h:.2},fit:'contain'});p.text('training-resource-caption-'+i,i?'聚气丹':'灵石',x+95,931,173,28,21,ink,'left');p.text(i?'training-pills':'training-stones',String(i?pills:stones),x+95,962,173,37,30,ink,'left');});
 if(busy){p.button('training-view-task','查看任务',35,1047,327,110,'training:task');p.button('training-change','更换弟子',387,1047,327,110,'training:choose','gold');}
 else if(display.immortal)p.button('training-change','择选同门 · 继续培养',80,1047,590,110,'training:choose');
 else if(ready)p.button('breakthrough-open','破境问道',80,1047,590,110,'breakthrough:open','gold',42);
 else{
   p.button('train-stone',stones>=100?'打坐修行':'灵石不足',35,1047,327,110,stones>=100?'train:stone':'training:stones','jade',33);
   p.button('train-pill',pills?'服用1颗':'前往炼丹',387,1047,327,110,pills?'train:pill':'training:alchemy','gold',33);
   p.text('train-stone-note','消耗100 · 预计+'+gainStone,60,1160,279,27,20,ink);
   p.text('train-pill-note','库存'+pills+' · 预计+'+gainPill+'修为',398,1160,302,27,20,ink);
 }
 return p.finishContent(height,contentBottom,topInset);
}

export function approvedBreakthrough(d:Disciple,height:number,from:string,to:string,xp:number,required:number,chance:number,pillBonus:number,stones:number,stoneCost:number,herbs:number,herbCost:number,pillIndex:number,canBegin:boolean,contentBottom=height-32,display:BreakthroughDisplay={baseChance:chance-pillBonus,insight:0,pillStocks:[0,0,0,0],guaranteed:chance-pillBonus>=1,forced:false},topInset=0):Element[]{
 const p=new CultivationPage();
 // Keep the live portrait independent of the landscape. Its last 140px fade
 // into the scene before the parchment begins, so the card has no hard crop.
 p.image('break-hero-art',disciplePortrait(d),0,76,750,580,{crop:{x:0,y:.12,w:1,h:.53},fit:'cover',fadeBottom:140});
 for(let i=0;i<15;i++)p.panel('break-portrait-mist-'+i,0,516+i*7,750,8,`#F8F5E9${Math.round(3+i*.85).toString(16).padStart(2,'0')}`);
 p.header('破境问道','breakthrough:back');
 p.tag('break-name-plaque',d.name.split('').join('\n'),47,146,70,243,'jade',34);p.items[p.items.length-1].lineHeight=43;
 p.text('break-vertical-title','破\n境\n问\n道',630,168,83,315,63,ink);p.items[p.items.length-1].lineHeight=76;
 p.paper('break-paper',28,600,694,162);
 p.text('break-current-caption','当前境界',108,608,212,30,22,ink);p.text('break-target-caption','目标境界',432,608,212,30,22,ink);
 p.tag('break-current',from,100,643,228,44,'jade',27);p.tag('break-target',to,427,643,228,44,'gold',27);
 p.text('break-arrow','»',343,641,65,48,43,'#B58B39');
 p.text('break-requirement','修为条件 '+xp+' / '+required+' · '+(xp>=required?'已达瓶颈':'尚未达成'),87,695,576,31,22,ink);
 p.bar('break-progress',126,736,498,13,xp/Math.max(1,required));
 p.image('break-chance-panel','rosterJade',28,770,694,170,{fit:'stretch',crop:{x:0,y:.1,w:1,h:.8}});
 // Reserve a fixed central column for the chance ring. Source labels stay in
 // the two outer columns, clear of the ring artwork and its glow.
 p.seal('break-chance',376,855,184);
 p.items.find(e=>e.id==='break-chance-art')!.id='BreakthroughChanceRing';
 p.text('break-chance-caption','破境机缘',316,814,120,28,20,'#EEE4C3');
 p.text('break-chance',percent(chance),310,850,132,53,44,'#FFE9AB');
 p.text('break-basis','天赋基础\n'+percent(display.baseChance),123,805,145,60,23,'#F4E8BC');p.items[p.items.length-1].lineHeight=31;
 p.text('break-talent','天赋 '+d.talent,126,864,137,27,18,'#D8DDC3');
 ['感悟','破境丹'].forEach((label,i)=>p.text('break-source-'+i,label+' +'+percent([display.insight,pillBonus][i]),490,803+i*31,137,28,19,'#F3E9C9','left'));
 p.text('break-source-2',display.forced?'特质 · 突破必成':'特质 · 无额外加成',490,865,137,27,16,'#F3E9C9','left');
 p.paper('break-cost-paper',28,947,694,165);
 p.image('break-cost-stone-art','alchemyItems',57,957,39,39,{crop:{x:0,y:0,w:.25,h:.2},fit:'contain'});
 p.text('break-cost-stones','灵石 '+stoneCost+' / 当前 '+stones,104,958,289,34,21,stones>=stoneCost?ink:'#A15443','left');
 p.image('break-cost-herb-art','alchemyItems',410,957,37,39,{crop:{x:.25,y:0,w:.25,h:.2},fit:'contain'});
 p.text('break-cost-herbs','灵草 '+herbCost+' / 当前 '+herbs,455,958,242,34,21,herbs>=herbCost?ink:'#A15443','left');
 const labels=['不使用','凡品','良品','上品','极品'],bonuses=[0,5,8,12,18];
 labels.forEach((label,i)=>{
   const x=43+i*134,selected=pillIndex===i,stock=i?display.pillStocks[i-1]??0:0,disabled=i>0&&(display.guaranteed||stock===0);
   p.tag('break-pill-'+i,'',x,1005,127,67,selected?'gold':'paper');const el=p.items.find(e=>e.id==='break-pill-'+i)!;el.action=disabled?undefined:'breakthrough:pill:'+i;el.disabled=disabled;
   if(i){p.image('break-pill-art-'+i,'alchemyItems',x+4,1020,37,38,{crop:{x:[0,.5,.75,.5,.25][i],y:[0,.2,.6,.6,.4][i],w:.25,h:.2},fit:'contain',opacity:disabled?.4:1});p.text('break-pill-label-'+i,label+' x'+stock,x+43,1010,81,26,18,disabled?muted:selected?'#FFF1D0':ink);p.text('break-pill-bonus-'+i,'+'+bonuses[i]+'%',x+43,1040,81,26,20,disabled?muted:selected?'#FFF1D0':ink);}
   else p.text('break-pill-label-0',label,x+5,1022,117,34,24,selected?'#FFF1D0':ink);
 });
 p.text('break-keep-note',display.reason||(display.guaranteed?'当前必成，无需使用破境丹':'失败保留境界、修为与永久属性；感悟 +'+percent(Math.max(0,Math.min(.05,.25-display.insight)))+'；成功提升境界与属性'),52,1080,647,26,17,display.reason?'#A15443':ink);
 p.button('break-return','返回修行',35,1120,303,74,'breakthrough:back','jade',33);
 p.button('break-begin',canBegin?'开始突破':'条件未满足',359,1120,356,74,canBegin?'breakthrough:begin':'blocked','gold',34);
 p.items.find(e=>e.id==='break-begin')!.disabled=!canBegin;
 const items=p.finishContent(height,contentBottom,topInset);
 for(const item of items)item.layer=breakthroughLayer(item);
 return items.sort((a,b)=>BREAKTHROUGH_LAYERS.indexOf(a.layer!)-BREAKTHROUGH_LAYERS.indexOf(b.layer!));
}

export function approvedSuccess(height:number,from:string,to:string,hpBefore:number,hpAfter:number,attackBefore:number,attackAfter:number,name:string,portrait?:Element['image']):Element[]{
 const p=new CultivationPage();
 p.image('success-hero-art',portrait??'disciplePortrait1',0,145,750,1000,{fit:'contain'});
 p.text('success-sect','青云仙宗 · 问道录',167,35,416,39,24,ink);
 p.image('success-title-art','rosterJade',171,90,408,111,{fit:'stretch'});
 p.text('success-title','破境功成',232,112,286,60,50,'#FFF0C8');p.items[p.items.length-1].font='brush';
 const glyphX=422,glyphY=263;
 p.text('success-glyph-shadow','成',glyphX+3,glyphY+4,216,216,160,'#95672E');p.items[p.items.length-1].font='brush';
 p.text('success-glyph','成',glyphX,glyphY,216,216,160,'#DDB660');p.items[p.items.length-1].font='brush';
 p.text('success-blessing','金光照命 · 道境新开',388,566,294,42,24,ink);
 p.image('success-name-plaque','rosterJade',238,693,274,70,{fit:'stretch'});
 p.text('success-name',name,279,707,192,39,33,'#FFF0C8');p.items[p.items.length-1].font='brush';
 p.paper('success-scroll',45,775,660,349);
 p.panel('success-realm-paper',62,790,626,152,'#FFFFFF00');p.section('break-result-heading','境 界 突 破',95,783,560);
 [0,1].forEach(i=>{const x=101+i*320;p.image('success-realm-plaque-'+i,i?'rosterRecruit':'rosterJade',x,843,225,74,{fit:'stretch'});p.text(i?'success-to':'success-from',i?to:from,x+22,860,181,38,29,'#FFF0C8');p.items[p.items.length-1].font='brush';});
 p.text('success-arrow','➜',345,851,60,55,46,'#B6832F');
 p.panel('success-paper',62,951,626,173,'#FFFFFF00');p.section('success-stats-title','属 性 提 升',93,955,564);
 const row=(id:string,label:string,before:number,after:number,y:number,icon:'heart'|'sword')=>{
   p.rule(id+'-rule',105,y+47,540);p.icon(id+'-icon',icon,125,y+9,29,29,jade);
   p.text(id+'-caption',label,177,y+4,93,39,26,ink,'left');p.text(id,String(before),298,y+4,71,39,23,ink);p.text(id+'-arrow','→',381,y+4,34,39,26,muted);p.text(id+'-after',String(after),427,y+4,73,39,24,jade);p.text(id+'-delta','+'+(after-before)+' ↑',557,y+4,96,39,25,jade);
 };
 row('break-hp','生命',hpBefore,hpAfter,1003,'heart');row('success-attack','攻击',attackBefore,attackAfter,1056,'sword');
 p.button('success-continue','继续修行',183,1138,384,85,'breakthrough:close-result','jade',43);
 p.text('success-motto','◇  天地有序，一念可成  ◇',182,1253,386,38,23,ink);
 return p.finishCeremony(height);
}
