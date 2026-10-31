import {Element, IconName} from '../ui/HomeView';
import {combatPowerBadge} from '../ui/CombatPowerBadge';

interface HomePresentationState {
  height:number; top:number; bottom:number;
  sectName:string; sectRealm:string; combatPower:number; stones:number; herbs:number; tokens:number;
  disciples:number; capacity:number; recruitCost:number;
  alchemyStatus:string; explorationStatus:string; income:string;
  breakthroughReady:boolean; alchemyReady:boolean; explorationReady:boolean;
  next?:{label:string; action:string};
}

/** The home is a map: labels and task states stay with their destinations. */
export function homePresentation(s:HomePresentationState):Element[] {
  const items:Element[]=[];
  const ink='#173E43', gold='#C4A265', cream='#F7EBD0';
  const panel=(id:string,x:number,y:number,w:number,h:number,fill:string,stroke=gold,radius=10,action?:string)=>{
    const item:Element={id,kind:'panel',x,y,w,h,fill,stroke,strokeWidth:2.2,radius,action};items.push(item);return item;
  };
  const text=(id:string,value:string,x:number,y:number,w:number,h:number,size=24,color=cream,align:'left'|'center'='center')=>{
    const item:Element={id,kind:'text',text:value,x,y,w,h,size,lineHeight:size*1.1,color,align,font:'roster'};items.push(item);return item;
  };
  const icon=(id:string,name:IconName,x:number,y:number,size:number,color=gold)=>items.push({id,kind:'icon',icon:name,x,y,w:size,h:size,color,strokeWidth:3});
  const diamond=(id:string,x:number,y:number,size:number,fill:string)=>{
    const item=panel(id,x,y,size,size,fill,gold,0);item.points=[.5,0,1,.5,.5,1,0,.5];return item;
  };
  const recruitY=s.height-s.bottom-202;
  const mapTop=Math.max(0,s.top-60), foregroundY=recruitY-81;
  const mapY=(ratio:number)=>mapTop+(foregroundY-mapTop)*ratio/.86;
  const skyEnd=mapY(.15);
  // Reserve the same foreground space with and without a task reminder. The
  // cloud-only end of the illustration absorbs different phone/safe-area sizes.
  // Extend only the sky behind the status bar and WeChat capsule. Terrain and
  // building labels keep their shared anchors below the interactive safe area.
  items.push({id:'home-sky',kind:'image',image:'sect',x:0,y:0,w:750,h:skyEnd,fit:'stretch',crop:{x:0,y:0,w:1,h:.15}});
  items.push({id:'landscape',kind:'image',image:'sect',x:0,y:skyEnd,w:750,h:foregroundY-skyEnd,fit:'stretch',crop:{x:0,y:.15,w:1,h:.71}});
  items.push({id:'home-foreground',kind:'image',image:'sect',x:0,y:foregroundY,w:750,h:s.height-foregroundY,fit:'stretch',crop:{x:0,y:.86,w:1,h:.14}});

  // Keep the ornamental portrait and parchment identity above the open flame.
  const hy=Math.min(s.top-8,48);
  items.push({id:'home-header-art',kind:'image',image:'homeHeader',x:8,y:hy,w:580,h:207,fit:'stretch',clip:true,
    clipPoints:[0,0,1,0,1,.49,.32,.49,.32,1,0,1]});
  text('sect-name',s.sectName,199,hy+60,144,36,30,ink,'left').font='brush';
  const realmTitle=`${s.sectRealm}宗门`;
  panel('home-realm-tab',361,hy+64,137,34,'#F7EDDAF5','#BBA06B',5);
  text('sect-level',realmTitle,367,hy+65,125,31,21,'#576854');
  items.push(...combatPowerBadge('sect-power',s.combatPower,176,hy+107,426,96,{featured:true,caption:'总战力'}));
  items.push({id:'home-avatar',kind:'image',image:'disciplePortrait1',x:41,y:hy+53,w:114,h:114,fit:'cover',crop:{x:.04,y:.005,w:.59,h:.39},clip:true,clipShape:'ellipse'});
  const settingsY=Math.max(hy+22,s.top+8);
  const settings=panel('settings',656,settingsY,67,70,'#0F4452E8','#E8C783',0,'settings');settings.points=[.5,0,.88,.16,1,.5,.88,.84,.5,1,.12,.84,0,.5,.12,.16];settings.strokeWidth=2.5;
  panel('home-settings-inner',662,settingsY+6,55,58,'#1B5260','#78B8BB',0).points=[.5,0,.88,.16,1,.5,.88,.84,.5,1,.12,.84,0,.5,.12,.16];
  diamond('home-settings-gem',686,settingsY-7,8,'#58C9D0');
  icon('settings-icon','settings',673,settingsY+18,33,'#F5D99D');
  panel('home-settings-tassel',688,settingsY+70,3,27,'#C5A46A','#00000000',0);
  diamond('home-settings-drop',684,settingsY+93,11,'#6BAEA9');

  const iy=Math.max(hy+210,s.top+80);
  panel('home-help',30,iy,214,53,'#174D4BEF','#D5BD83',9,'help:open:journey');
  text('home-help-label','入门指南  ?',30,iy,214,53,26,'#FFF0CB','center').font='roster';
  panel('home-friends',260,iy,132,53,'#174D4BEF','#D5BD83',9,'friends:open');
  text('home-friends-label','好友榜',260,iy,132,53,25,'#FFF0CB');
  panel('income-shadow',413,iy+5,310,54,'#12394477','#00000000',12);
  const income=panel('income-entry',408,iy,316,53,'#F7EDDBF5','#B88C4D',9,'income');income.strokeWidth=2.7;
  panel('income-inset',414,iy+5,304,43,'#FFFFFF00','#DDC699',6);
  diamond('income-gem-left',400,iy+18,16,'#C9A56C');
  diamond('income-gem-right',716,iy+18,16,'#C9A56C');
  icon('income-icon','lotus',427,iy+13,27,'#9A7438');
  text('income-label',s.income.replace('静修收益','离线收益'),463,iy+7,243,39,20,'#312E2A');
  panel('income-notice',710,iy-5,15,15,'#C83730','#FFE5BA',8);

  const hallY=Math.max(iy+70,mapY(.36));
  panel('hall-plaque',279,hallY,192,50,'#F4EAD5F2',gold,12);
  text('hall-title','宗门大殿',288,hallY+4,174,42,28,ink);
  diamond('hall-gem-left',267,hallY+18,14,'#D2BC83');
  diamond('hall-gem-right',469,hallY+18,14,'#D2BC83');

  const destinations:[string,string,IconName,number,number,string,boolean][]=[
    ['disciple','弟子殿','disciple',42,.48,`弟子 ${s.disciples} / ${s.capacity}`,s.breakthroughReady],
    ['alchemy','炼丹房','alchemy',501,.515,s.alchemyStatus,s.alchemyReady],
    ['exploration','探索台','exploration',76,.675,s.explorationStatus,s.explorationReady],
    ['dungeon','试炼峰','dungeon',495,.72,'青云山外',false],
  ];
  for(const [module,title,symbol,x,ratio,status,ready] of destinations){
    // Leave a visible gap above the next-step reminder on short phones.
    const w=208,h=module==='dungeon'?128:88,y=module==='dungeon'?Math.min(mapY(ratio),recruitY-71-h-14):mapY(ratio);
    panel(`hotspot-shadow-${module}`,x+2,y+5,w,h,'#142D3933','#00000000',13);
    const plaque=panel(`hotspot-${module}`,x,y,w,h,'#173E43F2',gold,12,`module:${module}`);
    plaque.strokeWidth=2;
    panel(`hotspot-paper-${module}`,x+3,y+3,w-6,47,'#F5EBD7','#E4D2AB',10);
    text(`hotspot-label-${module}`,title,x+14,y+4,w-28,44,30,ink);
    icon(`hotspot-icon-${module}`,symbol,x+19,y+60,21,'#DCC696');
    text(`hotspot-status-${module}`,status,x+48,y+53,w-61,30,21,ready?'#FFE3A2':'#E5E8D6');
    diamond(`hotspot-pin-${module}`,x+w/2-6,y-17,12,'#F3DFAC');
    panel(`hotspot-tie-${module}`,x+w/2-1,y-5,2,8,gold,'#00000000',0);
    if(module==='dungeon'){
      panel('home-dungeon-rule',x+17,y+88,w-34,1,'#9DB9AA80','#00000000',0);
      text('home-dungeon-cta','进入秘境  ›',x+13,y+92,w-26,29,22,'#F7DC9E');
    }
    if(ready){
      const id=module==='disciple'?'hotspot-dot':`hotspot-notice-${module}`;
      panel(id,x+w-13,y-5,14,14,'#B44F42','#F9DEAD',7);
    }
  }

  // Recruitment keeps one purpose; receipts and tutorial steps have their own entry.
  if(s.next){
    panel('home-next-action',145,recruitY-71,460,49,'#F7EEDCEB',gold,10,s.next.action);
    icon('home-next-icon','scroll',161,recruitY-59,24,'#806842');
    text('home-next-label',s.next.label+'  ›',193,recruitY-65,395,37,21,ink);
  }
  const full=s.disciples>=s.capacity;
  items.push({id:'home-recruit-art',kind:'image',image:'recruitPlaque',x:108,y:recruitY-10,w:534,h:171,fit:'stretch'});
  const button=panel('recruit',135,recruitY+15,480,121,'#FFFFFF00','#00000000',8,full?'nav:disciple':'recruit');
  button.hit={x:135,y:recruitY+15,w:480,h:121};
  icon('recruit-icon',full?'disciple':'token',187,recruitY+59,35,'#F7DB95');
  text('recruit-label',full?'管理弟子':'招募弟子',282,recruitY+34,236,52,44,'#FFF1D5').font='brush';
  panel('home-recruit-rule',298,recruitY+91,222,1,'#C6AD7E99','#00000000',0);
  text('home-recruit-detail',full?'宗门名额已满':`招募令 ${s.tokens}  ·  每次 ${s.recruitCost} 枚`,283,recruitY+97,237,27,20,'#E0D9BB');
  text('home-recruit-arrow','›',544,recruitY+47,33,47,41,'#F7DC98');
  return items;
}
