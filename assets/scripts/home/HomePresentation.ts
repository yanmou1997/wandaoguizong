import {Element, IconName} from '../ui/HomeView';

interface HomePresentationState {
  height:number; top:number; bottom:number;
  sectName:string; level:number; stones:number; herbs:number; tokens:number;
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
  const recruitY=s.height-s.bottom-132;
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

  // A single compact header leaves the entire lower frame to the sect scene.
  const hy=s.top-8;
  panel('home-header-shadow',25,hy+6,704,148,'#132F3940','#00000000',20);
  panel('top-paper',22,hy,706,146,'#183B40F5',gold,18);
  panel('home-header-inset',28,hy+6,694,134,'#FFFFFF00','#C4A26560',14);
  panel('portrait-ring',39,hy+17,78,78,'#EDE4CD',gold,39);
  items.push({id:'portrait',kind:'image',image:'disciplePortrait1',x:44,y:hy+22,w:68,h:68,fit:'cover',crop:{x:.12,y:.012,w:.36,h:.27},clip:true,clipShape:'ellipse'});
  text('sect-name',s.sectName,135,hy+12,350,48,38,cream,'left');
  text('sect-level',`宗门 Lv.${s.level}`,138,hy+64,280,28,21,'#D3BD8A','left');
  panel('home-header-rule',137,hy+98,561,1,'#C4A26555','#00000000',0);
  panel('settings',640,hy+16,66,66,'#2D5657',gold,33,'settings');
  icon('settings-icon','settings',658,hy+34,30,'#DEC58C');
  const resources:[IconName,string,number][]=[['stone','灵石',s.stones],['herb','灵草',s.herbs],['token','招募令',s.tokens]];
  resources.forEach(([name,label,value],i)=>{
    const x=39+i*228;
    panel(`resource-${i}`,x,hy+106,216,30,'#102F34A0','#6B8C7B80',15,'resource');
    icon(`resource-icon-${i}`,name,x+8,hy+110,22,i===0?'#9DDEE1':'#DAC183');
    text(`resource-label-${i}`,label,x+36,hy+108,i===2?82:52,26,20,cream,'left');
    text(`resource-value-${i}`,String(value),x+(i===2?116:88),hy+108,i===2?61:89,26,21,'#FFFFFF','left');
    text(`plus-${i}`,'+',x+185,hy+108,25,26,22,'#DDC28C');
  });

  const iy=hy+165;
  panel('income-entry',402,iy,304,52,'#F5EDDCEB',gold,10,'income');
  icon('income-icon','lotus',417,iy+13,26,'#7C653C');
  text('income-label',s.income.replace('静修收益','离线收益'),450,iy+7,241,38,20,ink);
  panel('income-tie',425,iy-18,2,18,'#B49458','#00000000',0);
  panel('income-tie-end',681,iy-18,2,18,'#B49458','#00000000',0);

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
    const y=mapY(ratio),w=208,h=module==='dungeon'?128:88;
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
  const shape=[.055,0,.945,0,1,.5,.945,1,.055,1,0,.5];
  const shadow=panel('home-recruit-shadow',143,recruitY+8,464,110,'#153A4666','#00000000',0);shadow.points=shape;
  const button=panel('recruit',137,recruitY,476,110,ink,'#D6B77B',0,full?'nav:disciple':'recruit');
  button.points=shape;button.gradient=['#356566','#183C41'];button.strokeWidth=2.5;
  const inset=panel('home-recruit-inset',145,recruitY+7,460,96,'#FFFFFF00','#B6BA8866',0);inset.points=shape;
  diamond('home-recruit-seal',163,recruitY+23,64,'#CDB47D');
  icon('recruit-icon',full?'disciple':'token',179,recruitY+39,32,'#25464A');
  text('recruit-label',full?'管理弟子':'招募弟子',246,recruitY+13,270,47,37,'#FAE8BD');
  text('home-recruit-detail',full?'宗门名额已满':`招募令 ${s.tokens}  ·  每次 ${s.recruitCost} 枚`,243,recruitY+65,285,27,20,'#CFD8BD');
  text('home-recruit-arrow','›',543,recruitY+34,30,42,36,'#DFC58D');
  return items;
}
