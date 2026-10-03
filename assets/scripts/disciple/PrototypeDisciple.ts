import {Element,IconName} from '../ui/HomeView';
import {Disciple,ActivityState,RECRUIT_RULES,TRAITS} from './DiscipleData';
import {CultivationState,initialCultivation,readyToBreakthrough,realmName} from '../progression/RealmData';
import {artifactArtCrop} from '../progression/ArtifactData';

// Live layout only. Prototype screenshots are never rendered.
const W=750,ink='#183C3B',jade='#20554F',gold='#C7A768',lightGold='#E8D5A1',muted='#63766F';
const portrait=(d:Disciple):Element['image']=>d.id==='d4'?'discipleMaleV2':d.order%4===0?'discipleFemaleV2':d.order%4===1?'discipleMale':d.order%4===2?'discipleFemale':'discipleMaleV2';
const motto=(d:Disciple)=>d.id==='d2'?'心有明月，落笔生花。':d.id==='d3'?'与山海为伴，听万物之声。':d.id==='d4'?'与剑同行，心向云巅。':'以道养人，与天同修。';
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const pathIcon=(d:Disciple):IconName=>d.path==='剑修'?'sword':d.path==='儒修'?'book':'beast';
const secondary=(d:Disciple)=>d.path==='剑修'?'剑道':d.path==='儒修'?'学识':'御兽';
class Page {
  items:Element[]=[];navY:number;
  constructor(readonly h:number,navTop=h-140){this.navY=navTop;this.image('disciple-scene-bg','discipleLandscape',0,0,W,h);}
  panel(id:string,x:number,y:number,w:number,h:number,fill:string,stroke?:string,radius=0,action?:string,gradient?:[string,string]){
    this.items.push({id,kind:'panel',x,y,w,h,fill,stroke,strokeWidth:stroke?1.5:0,radius,action,gradient});
  }
  text(id:string,value:string,x:number,y:number,w:number,h:number,size=23,color=ink,align:'left'|'center'='center'){
    this.items.push({id,kind:'text',x,y,w,h,text:value,size,color,align,font:/^(disciple-header-title|roster-name-|detail-name$|training-realm$|break-vertical-title$|success-glyph$)/.test(id)?'brush':undefined});
  }
  image(id:string,image:Element['image'],x:number,y:number,w:number,h:number,extra:Partial<Element>={}){
    this.items.push({id,kind:'image',image,x,y,w,h,fit:'cover',clip:true,...extra});
  }
  icon(id:string,name:IconName,x:number,y:number,w:number,h:number,color=jade){this.items.push({id,kind:'icon',icon:name,x,y,w,h,color});}
  diamond(id:string,x:number,y:number,s:number,color=gold){this.panel(id,x,y,s,s,'#FFFFFF00',color,0);const e=this.items[this.items.length-1];e.points=[.5,0,1,.5,.5,1,0,.5];}
  rule(id:string,x:number,y:number,w:number){this.panel(id,x,y,w,1,'#C9B588');this.diamond(id+'-gem',x+w/2-5,y-5,11,'#B6945C');}
  corners(id:string,x:number,y:number,w:number,h:number){
    const t=gold;
    [[x,y,1,1],[x+w-23,y,-1,1],[x,y+h-23,1,-1],[x+w-23,y+h-23,-1,-1]].forEach(([cx,cy,dx,dy],i)=>{
      this.panel(id+'-line-a-'+i,cx,cy,23,2,t);this.panel(id+'-line-b-'+i,cx,cy,2,23,t);
      this.diamond(id+'-jewel-'+i,cx+dx*7+(dx<0?19:0),cy+dy*7+(dy<0?19:0),8,'#D5BB7B');
    });
  }
  heading(id:string,value:string,x:number,y:number,w:number){
    this.diamond(id+'-mark',x,y+10,17,'#B89B63');
    this.text(id,value,x+27,y,w-185,38,27,ink,'left');
    this.panel(id+'-line',x+w-147,y+22,108,1,'#BCA97C');
    this.diamond(id+'-end',x+w-35,y+17,9,'#B89B63');
  }
  tag(id:string,value:string,x:number,y:number,w:number,h:number,theme:'paper'|'jade'|'gold'='paper',size=20){
    this.panel(id,x,y,w,h,theme==='jade'?jade:theme==='gold'?'#9D7240':'#F8F4E9',theme==='jade'||theme==='gold'?'#E3CC8B':'#C8B58D',0);
    const e=this.items[this.items.length-1];e.points=[0,.25,.07,0,.93,0,1,.25,1,.75,.93,1,.07,1,0,.75];
    this.text(id+'-label',value,x+3,y+1,w-6,h-2,size,theme==='paper'?ink:'#FFF0CF');
  }
  parchment(id:string,x:number,y:number,w:number,h:number){
    this.panel(id,x,y,w,h,'#F9F5E9F5','#BDA36F',0);this.items[this.items.length-1].skin='paper';
    this.panel(id+'-inner',x+6,y+6,w-12,h-12,'#FFFFFF00','#D8C99E',2);
    this.corners(id+'-corner',x+7,y+7,w-14,h-14);
  }
  button(id:string,label:string,x:number,y:number,w:number,h:number,action:string,theme:'jade'|'gold'='jade',size=29){
    this.panel(id,x,y,w,h,theme==='jade'?jade:'#A57B43',theme==='jade'?'#D6BF7E':'#F1D99B',0,action);
    this.items[this.items.length-1].skin=theme;
    this.panel(id+'-line',x+6,y+6,w-12,h-12,'#FFFFFF00','#E7D49A80',0);
    this.diamond(id+'-left',x+16,y+h/2-5,10,'#E3D09B');
    this.diamond(id+'-right',x+w-26,y+h/2-5,10,'#E3D09B');
    this.text(id+'-label',label,x+19,y+3,w-38,h-6,size,'#FFF2D5');
  }
  header(title:string,action:string){
    this.panel('disciple-header-plaque',0,0,424,75,'#173F3BDD','#BCA66C');
    this.items[this.items.length-1].points=[0,0,1,0,.96,.35,.86,.77,.72,1,0,1];
    this.panel('disciple-header-rule',0,70,365,2,'#BDA569');
    this.panel('disciple-header-back',7,4,86,62,'#173E3A',gold,0,action);
    this.items[this.items.length-1].points=[.45,0,.85,.1,1,.5,.85,.9,.45,1,.1,.9,0,.5,.1,.1];
    this.text('disciple-header-arrow','❮',17,6,61,58,39,'#F4E2B5');
    this.text('disciple-header-title',title,111,7,282,57,38,'#F9ECCE','left');
    this.diamond('disciple-header-decor',398,26,17,'#DAC78D');
  }
  nav(){
    this.panel('disciple-nav-bg',0,this.navY,W,this.h-this.navY,'#123735F4','#BCAA77');
    this.panel('disciple-nav-top-line',0,this.navY+2,W,1,'#D9BC7A');
    (['home','disciple','alchemy','exploration','dungeon'] as const).forEach((name,i)=>{
      const x=i*150,selected=name==='disciple';
      if(selected){this.panel('disciple-nav-selected-'+name,x+5,this.navY+2,140,100,'#2A645D88',gold,4);this.panel('disciple-nav-selected-line-'+name,x+14,this.navY+8,122,1,'#DCC180');}
      this.panel('disciple-nav-hit-'+name,x,this.navY,150,108,'#FFFFFF00',undefined,0,'nav:'+name);
      this.icon('disciple-nav-icon-'+name,name,x+51,this.navY+(selected?9:15),48,48,selected?lightGold:'#8FAEAA');
      this.text('disciple-nav-label-'+name,['宗门','弟子','炼丹','探索','副本'][i],x,this.navY+64,150,32,23,selected?'#F8E6BC':'#A8BDB5');
    });
  }
  hero(d:Disciple,height:number,nameId='disciple-hero-name',artId='disciple-hero-art'){
    this.image(artId,portrait(d),0,0,W,height,{crop:{x:0,y:0,w:1,h:.55}});
    this.panel('disciple-hero-wash',411,87,339,height-87,'#F9F8E283',undefined,0,undefined,['#F8F6E38C','#EDF2ECE8']);
    const plaqueH=Math.min(291,height-154);
    this.panel('disciple-hero-name-plaque',47,114,71,plaqueH,jade,gold,0);this.items[this.items.length-1].skin='jade';
    this.diamond('disciple-hero-plaque-top',77,104,12,'#E6CC84');
    this.text(nameId,d.name.split('').join('\n'),56,137,53,Math.min(210,height-180),33,'#FFEBC5');
    this.tag('disciple-hero-path',d.path,59,Math.min(365,height-80),48,40,'paper',21);
    this.panel('disciple-hero-tassel',81,114+plaqueH,2,42,'#D9BC78');
    this.diamond('disciple-hero-tassel-jewel',75,153+plaqueH,14,'#71A99A');
  }
  bar(id:string,x:number,y:number,w:number,h:number,ratio:number){
    this.panel(id+'-track',x,y,w,h,'#D9DCCB','#B59C69',h/2);
    if(ratio>0)this.panel(id,x+2,y+2,Math.max(4,(w-4)*clamp(ratio)),h-4,'#2D9C89',undefined,(h-4)/2,undefined,['#51B39A','#187B70']);
  }
}
function statusLabel(c:CultivationState,a:ActivityState){
  return a===ActivityState.ALCHEMY?'主炉中':a===ActivityState.EXPLORING?'游历中':a===ActivityState.DUNGEON?'副本中':readyToBreakthrough(c)?'可突破':'空闲';
}
export function approvedRoster(visible:Disciple[],height:number,pageCount:number,page:number,filter:string,sort:string,levels:Record<string,CultivationState>,activity:(id:string)=>ActivityState,navTop=height-140):Element[]{
  const p=new Page(height,navTop),top=Math.max(0,(height-1280)*.16),cardTop=top+322,recruitY=p.navY-103;
  p.header('弟子名册','nav:home');
  p.diamond('roster-count-mark',66,top+151,11,'#A78851');
  p.text('roster-count',`门下弟子 ${visible.length} / ${RECRUIT_RULES.capacity} 人`,91,top+137,405,43,24,ink,'left');
  p.rule('roster-count-rule',69,top+179,290);
  ['全部','剑修','儒修','御兽'].forEach((name,i)=>{
    const selected=filter===name,x=58+i*161;
    p.panel('roster-filter-'+i,x,top+198,148,51,selected?jade:'#F9F3E8EE',selected?lightGold:'#BFA97A',0,'filter:'+name);
    p.items[p.items.length-1].skin=selected?'jade':'paper';
    p.text('roster-filter-label-'+i,name,x,top+200,148,47,25,selected?'#FAEBCB':ink);
  });
  p.panel('roster-sort',58,top+260,145,45,'#F8F2E8EE','#BFA97A',22,'sort');
  p.text('roster-sort-label',sort+' ▾',58,top+261,145,43,21,ink);
  ['可突破','空闲','忙碌'].forEach((name,i)=>{
    const selected=filter===name,x=216+i*158;
    p.panel('roster-state-'+i,x,top+260,147,45,selected?jade:'#F8F2E8EE',selected?lightGold:'#BFA97A',22,'filter:'+name);
    p.text('roster-state-label-'+i,name,x,top+261,147,43,21,selected?'#FAEBCB':ink);
  });
  const shown=visible.slice(page*4,page*4+4),gap=10,cardH=(recruitY-17-cardTop-gap*3)/4;
  shown.forEach((d,i)=>{
    const y=cardTop+i*(cardH+gap),state=levels[d.id]??initialCultivation(),status=statusLabel(state,activity(d.id));
    p.parchment('roster-card-'+i,25,y,700,cardH);
    p.image('roster-portrait-'+i,portrait(d),32,y+6,240,cardH-12,{crop:{x:0,y:0,w:.7,h:.36}});
    p.panel('roster-portrait-rule-'+i,272,y+6,2,cardH-12,'#C6AA74');
    p.tag('roster-quality-'+i,d.quality,43,y+13,52,71,d.quality==='上品'?'gold':'jade',21);
    p.panel('roster-quality-tassel-'+i,69,y+83,1,19,'#CEAF6B');
    const extra=Math.max(0,cardH-175),nameY=y+13;
    p.text('roster-name-'+i,d.name,289,nameY,120,47,36,ink,'left');
    p.tag('roster-path-'+i,d.path,409,nameY+8,80,32,'paper',19);
    p.tag('roster-realm-'+i,realmName(state),492,nameY+8,104,32,'paper',18);
    p.tag('roster-status-'+i,status,600,nameY+8,105,34,status==='可突破'?'gold':'jade',19);
    if(status==='可突破')p.diamond('roster-ready-'+i,692,nameY+3,12,'#A8463E');
    p.text('roster-motto-'+i,motto(d),289,y+60+extra*.20,384,30,19,'#536864','left');
    p.panel('roster-stat-rule-'+i,290,y+99+extra*.48,382,1,'#D3C5A2');
    const values=[['天赋',d.talent,'sword'],[secondary(d),d.alchemy,pathIcon(d)],['气运',d.luck,'herb']] as const;
    values.forEach(([label,value,icon],j)=>{
      const sx=291+j*126;
      if(j)p.panel('roster-stat-divider-'+i+'-'+j,sx-7,y+110+extra*.66,1,47,'#D2C8B0');
      p.panel('roster-stat-seal-'+i+'-'+j,sx,y+111+extra*.66,37,37,'#E2EAE2','#C9D2BC',19);
      p.icon('roster-stat-icon-'+i+'-'+j,icon,sx+5,y+116+extra*.66,27,27,'#4D7E78');
      p.text('roster-stat-label-'+i+'-'+j,label,sx+43,y+108+extra*.66,79,25,17,'#5D716B','left');
      p.text('roster-stat-value-'+i+'-'+j,String(value),sx+43,y+131+extra*.66,78,32,25,ink,'left');
    });
    p.tag('roster-card-chevron-'+i,'❯',673,y+Math.max(94,cardH-78),32,39,'paper',22);
    p.panel('roster-open-'+i,25,y,700,cardH,'#FFFFFF00',undefined,0,'detail:'+d.id);
  });
  if(!shown.length)p.text('roster-empty','此道途暂未有弟子',90,cardTop+160,570,90,30,jade);
  p.button('roster-prev','❮',66,recruitY+10,65,66,'page:prev','jade',27);
  p.text('roster-page',`${page+1} / ${pageCount}`,137,recruitY+10,102,66,22,ink);
  p.button('roster-next','❯',239,recruitY+10,65,66,'page:next','jade',27);
  p.button('roster-recruit','招 募 弟 子',372,recruitY,338,85,'recruit','gold',33);
  p.nav();return p.items;
}
export function approvedDetail(d:Disciple,height:number,stats:{hp:number;maxHp:number;attack:number;defense:number;xp:number;cultivation:CultivationState;status:string},navTop=height-140):Element[]{
  const p=new Page(height,navTop),heroH=Math.min(height*.53,580+Math.max(0,height-1280)*.72),contentBottom=p.navY-179;
  p.hero(d,heroH,'disciple-hero-name','detail-art');p.header('弟子详情','roster');
  p.tag('detail-grade',d.quality,453,heroH*.29,101,39,d.quality==='上品'?'gold':'jade',22);
  p.text('detail-name',d.name,426,heroH*.38,283,82,60,ink,'left');
  p.tag('detail-path',d.path,430,heroH*.53,101,39,'paper',21);
  p.tag('detail-realm',realmName(stats.cultivation),542,heroH*.53,133,39,'paper',20);
  p.text('detail-motto',motto(d),428,heroH*.62,284,48,23,ink,'left');
  p.tag('detail-trait',TRAITS[d.trait].name,430,heroH*.70,183,39,'paper',21);
  p.tag('detail-previous','❮',14,heroH*.76,58,63,'jade',28);p.items[p.items.length-2].action='detail-prev';
  p.tag('detail-next','❯',678,heroH*.76,58,63,'jade',28);p.items[p.items.length-2].action='detail-next';
  const quickY=heroH-84;
  ([['moon','丹养','growth:'+d.id],['scroll','法宝','artifact:open'],['shield','保护','lock:'+d.id],['meditate','修行','cultivate:'+d.id]] as const).forEach(([icon,label,action],i)=>{
    const x=451+i*69;
    p.panel('detail-quick-hit-'+i,x,quickY,58,73,'#FFFFFF00',undefined,0,action);
    p.panel('detail-quick-seal-'+i,x+6,quickY,47,47,'#32645DD9','#D4BF82',24);
    p.icon('detail-quick-icon-'+i,icon,x+15,quickY+8,29,29,'#F2E6BD');
    p.text('detail-quick-label-'+i,label,x,quickY+48,58,25,18,ink);
  });
  p.parchment('detail-info-paper',25,heroH-5,700,contentBottom-heroH+15);
  const y=heroH+8;
  p.heading('detail-basic-title','基础属性',63,y,375);
  const statY=y+45,statH=Math.min(96,(contentBottom-y)*.24);
  ([['天赋',d.talent,'sword'],[secondary(d),d.alchemy,pathIcon(d)],['气运',d.luck,'herb']] as const).forEach(([label,value,icon],i)=>{
    const x=62+i*215;p.panel('detail-stat-box-'+i,x,statY,198,statH,'#F8F7EFEF','#CCBC95',3);
    p.panel('detail-stat-seal-'+i,x+16,statY+20,57,57,'#E5EDE6','#D4D7BF',29);
    p.icon('detail-stat-icon-'+i,icon,x+26,statY+29,38,38,'#507E73');
    p.text('detail-stat-label-'+i,label,x+90,statY+13,94,33,21,ink,'left');
    p.text('detail-stat-value-'+i,String(value),x+90,statY+44,94,43,34,jade,'left');
  });
  const combatY=statY+statH+8;
  p.panel('detail-combat-box',62,combatY,626,46,'#F7F4E9EC','#D0C3A4',3);
  ([['heart','生命',`${stats.hp}/${stats.maxHp}`],['sword','攻击',String(stats.attack)],['shield','防御',String(stats.defense)]] as const).forEach(([icon,label,value],i)=>{
    const x=77+i*201;if(i)p.panel('detail-combat-divider-'+i,x-12,combatY+10,1,27,'#D7C9AA');
    p.icon('detail-combat-icon-'+i,icon,x,combatY+10,26,26,'#787967');
    p.text('detail-combat-label-'+i,label,x+31,combatY+5,52,36,20,ink,'left');
    p.text('detail-combat-value-'+i,value,x+81,combatY+5,110,36,20,ink,'left');
  });
  const progressY=combatY+55;
  p.heading('detail-progress-title','修行进度',65,progressY,342);
  p.text('detail-progress-value',`修为  ${stats.xp} / ${stats.cultivation.cultivationExpRequired}`,319,progressY+1,338,35,21,ink);
  p.bar('detail-progress',226,progressY+42,414,15,stats.xp/stats.cultivation.cultivationExpRequired);
  const artY=Math.max(progressY+65,contentBottom-104);
  if(artY-progressY>145){
    const traitY=progressY+71;
    p.panel('detail-trait-note',62,traitY,626,62,'#F8F5E9C9','#D5C69E',2);
    p.icon('detail-trait-note-icon','lotus',80,traitY+10,40,40,'#739D8B');
    p.text('detail-trait-note-name',TRAITS[d.trait].name,135,traitY+5,160,28,22,ink,'left');
    p.text('detail-trait-note-body',TRAITS[d.trait].description,135,traitY+31,509,24,18,muted,'left');
  }
  p.panel('detail-artifact',61,artY,628,91,'#F7F5EAF0','#C9B688',3,'artifact:open');
  p.diamond('detail-artifact-heading-mark',74,artY+20,15,'#B7985D');
  p.text('detail-artifact-heading','法宝',97,artY+9,56,39,24,ink,'left');
  p.panel('detail-artifact-image-frame',154,artY+7,78,77,'#153C3E','#D2B476',3);
  const previewId=d.path==='剑修'?'sword_qingming_sword_box':d.path==='儒修'?'scholar_shanhe_scroll':'beast_wanshou_bell';
  p.image('detail-artifact-model','artifactAtlas',158,artY+10,70,70,{crop:artifactArtCrop(previewId),fit:'contain',opacity:.78});
  p.text('artifact-slot-label','法宝 · 尚未装备',249,artY+11,389,37,24,ink,'left');
  p.text('artifact-slot-effect','游历山河，寻得本门法宝',249,artY+45,389,31,18,muted,'left');
  p.tag('detail-artifact-chevron','❯',642,artY+30,34,34,'paper',20);
  const actionY=p.navY-160;
  p.button('detail-cultivate','修 行 培 养',28,actionY,340,76,'cultivate:'+d.id,'jade',30);
  p.button('detail-growth','使 用 丹 药',382,actionY,340,76,'growth:'+d.id,'gold',30);
  p.button('detail-return','❮  返回名册',26,p.navY-75,211,61,'roster','jade',22);
  p.button('detail-lock',d.locked?'◈  解除保护':'◈  设为保护',261,p.navY-75,215,61,'lock:'+d.id,'jade',22);
  p.button('detail-more','更多  ···',500,p.navY-75,224,61,'dismiss:'+d.id,'jade',22);
  p.nav();return p.items;
}
export function approvedTraining(d:Disciple,height:number,realm:string,xp:number,required:number,stones:number,pills:number,gainStone:number,gainPill:number,ready:boolean,busy:boolean):Element[]{
  const p=new Page(height),heroH=Math.min(height*.56,630+Math.max(0,height-1280)*.72),mainBottom=p.navY-157,major=realm.replace(/初期|中期|后期/g,'');
  p.hero(d,heroH,'training-name');p.header('修 行 阁','training:back');
  const ringY=heroH*.25,ringX=418;
  p.panel('training-realm-outer',ringX-14,ringY-14,274,274,'#DBF0E3AA','#C6A76B',137);
  p.panel('training-realm-ring',ringX,ringY,246,246,'#E9E7D3CB','#64A9A2',123);
  p.panel('training-realm-inner',ringX+16,ringY+16,214,214,'#F7F1E5EA','#D6B46D',107);
  p.panel('training-realm-core',ringX+29,ringY+29,188,188,'#F9F8ECEA','#E2CE9A',94);
  [[ringX+117,ringY-21],[ringX+117,ringY+244],[ringX-19,ringY+117],[ringX+249,ringY+117]].forEach(([x,y],i)=>p.diamond('training-realm-jewel-'+i,x,y,12,'#C69954'));
  p.diamond('training-realm-crown',ringX+110,ringY-36,26,'#D5BA79');
  p.text('training-realm',major.split('').join('\n'),ringX+53,ringY+39,141,139,61,ink);
  p.tag('training-stage',realm.slice(-2),ringX+58,ringY+181,130,48,'paper',24);
  p.panel('training-realm-beam',ringX+121,ringY+260,2,53,'#CDA963');
  p.diamond('training-realm-beam-end',ringX+116,ringY+306,12,'#75B1A3');
  p.text('training-verse','云上有清光，心中自有道。',362,heroH-90,358,42,21,ink);
  p.text('training-verse-second','以道养人，与天同修。',383,heroH-55,322,37,19,ink);
  p.tag('training-side-insight','修\n行\n感\n悟',681,148,48,112,'jade',18);
  p.items[p.items.length-2].action='training:insight';
  p.tag('training-side-log','修\n行\n志',681,274,48,101,'gold',18);
  p.items[p.items.length-2].action='training:log';
  p.parchment('training-paper',28,heroH-5,694,mainBottom-heroH+16);
  const y=heroH+9;
  p.heading('training-progress-title','修行进度',65,y,395);
  p.diamond('training-progress-seal',77,y+61,19,'#B7995D');
  p.text('training-progress-value',`修为  ${xp} / ${required}`,113,y+49,528,44,30,ink,'left');
  p.bar('training-progress',115,y+105,542,19,xp/required);
  p.diamond('training-progress-start',109,y+106,17,'#C9AB67');
  p.diamond('training-progress-end',649,y+106,17,'#C9AB67');
  p.text('training-tip',ready?'道心已满，可破境问道。':busy?'弟子正在执行任务':'道阻且长，行则将至。',91,y+133,565,39,20,muted);
  p.rule('training-section-rule',59,y+188,631);
  p.heading('training-resource-title','修行资源',65,y+199,395);
  const resourceY=y+251;
  p.panel('training-stone-resource',61,resourceY,297,75,'#F8F6EDEE','#D2BF98',2);
  p.image('training-stone-icon','alchemyItems',78,resourceY+4,67,67,{crop:{x:0,y:0,w:.25,h:.2},fit:'contain'});
  p.text('training-stone-name','灵石',148,resourceY+7,111,30,21,ink,'left');
  p.text('training-stones',String(stones),148,resourceY+32,139,38,32,jade,'left');
  p.text('training-stone-arrow','❯',319,resourceY+17,28,40,23,ink);
  p.panel('training-pill-resource',387,resourceY,297,75,'#F8F6EDEE','#D2BF98',2);
  p.image('training-pill-icon','alchemyItems',402,resourceY+4,67,67,{crop:{x:.5,y:.2,w:.25,h:.2},fit:'contain'});
  p.text('training-pill-name','聚气丹',472,resourceY+7,130,30,21,ink,'left');
  p.text('training-pills',String(pills),472,resourceY+32,139,38,32,jade,'left');
  p.text('training-pill-arrow','❯',647,resourceY+17,28,40,23,ink);
  if(mainBottom-resourceY>150){
    const noteY=resourceY+92;
    p.rule('training-long-note-rule',129,noteY,493);
    p.icon('training-long-note-icon','lotus',352,noteY+18,46,46,'#B99F69');
    p.text('training-long-note','静心吐纳，聚天地灵气于一身',146,noteY+57,458,36,20,muted);
  }
  const actionY=p.navY-146;
  const stoneAction=busy?'training:task':ready?'breakthrough:open':stones>=100?'train:stone':'training:stones';
  const pillAction=busy?'training:choose':ready?'breakthrough:open':pills?'train:pill':'training:alchemy';
  if(ready){
    p.button('training-breakthrough','破 境 问 道',88,actionY,574,125,'breakthrough:open','gold',34);
    p.text('training-breakthrough-note','修为已满 · 前往突破',114,actionY+79,522,32,19,'#F8E9C4');
    p.panel('breakthrough-open',0,0,1,1,'#FFFFFF00',undefined,0,'breakthrough:open');
  }else{
    p.button('train-stone','打 坐 修 行',30,actionY,335,125,stoneAction,'jade',31);
    const stoneLabel=p.items.find(e=>e.id==='train-stone-label');if(stoneLabel){stoneLabel.x=98;stoneLabel.y=actionY+16;stoneLabel.w=246;stoneLabel.h=54;}
    p.icon('train-stone-meditate','meditate',52,actionY+31,51,51,'#E9D7A8');
    p.text('train-stone-note',`消耗100灵石 · 预计+${gainStone}`,44,actionY+78,307,33,18,'#EEDFB9');
    p.button('train-pill','服 用 1 颗',382,actionY,338,125,pillAction,'gold',31);
    const pillLabel=p.items.find(e=>e.id==='train-pill-label');if(pillLabel){pillLabel.x=456;pillLabel.y=actionY+16;pillLabel.w=244;pillLabel.h=54;}
    p.image('train-pill-art','alchemyItems',401,actionY+28,61,61,{crop:{x:.5,y:.2,w:.25,h:.2},fit:'contain'});
    p.text('train-pill-note',`库存${pills} · 预计+${gainPill}修为`,396,actionY+78,310,33,18,'#F8E9C4');
  }
  p.nav();return p.items;
}
export function approvedGrowth(d:Disciple,height:number,selected:'qi'|'body'|'blood',xp:number,required:number,attack:number,hp:number,counts:Record<'qi'|'body'|'blood',number>,action:string,feedback?:{before:number;after:number;name:string}|null):Element[]{
  const p=new Page(height),heroH=Math.min(590,height*.375),progressY=heroH+2,cardsY=progressY+184,cardH=Math.min(350,Math.max(248,p.navY-310-cardsY));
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
export function approvedBreakthrough(d:Disciple,height:number,from:string,to:string,xp:number,required:number,chance:number,pillBonus:number,stones:number,stoneCost:number,herbs:number,herbCost:number,pillIndex:number,canBegin:boolean):Element[]{
  const p=new Page(height),heroH=Math.min(height*.48,520+Math.max(0,height-1280)*.6),panelY=heroH-12,actionY=p.navY-91;
  p.image('break-hero-art',d.order%2===0?'ritualFemale':'ritualMale',0,0,W,heroH,{crop:{x:0,y:0,w:1,h:.76}});
  p.panel('break-hero-wash',425,96,325,heroH-96,'#F4F5D8B5',undefined,0,undefined,['#E8F0D6AE','#EFF2E7DD']);
  p.header('破境问道','breakthrough:back');
  p.panel('break-name-plaque',49,118,68,281,jade,gold,18);
  p.text('break-name',d.name.split('').join('\n'),57,144,51,192,31,'#FFF0C9');
  p.text('break-vertical-title','破\n境\n问\n道',582,126,100,306,55,ink);
  p.parchment('break-paper',28,panelY,694,actionY-panelY-8);
  p.text('break-current-caption','当 前 境 界',92,panelY+10,217,34,20,muted);
  p.text('break-target-caption','目 标 境 界',440,panelY+10,217,34,20,muted);
  p.panel('break-current',94,panelY+50,210,62,jade,lightGold,24);
  p.text('break-current-label',from,94,panelY+50,210,62,27,'#FFF0CF');
  p.text('break-arrow','❯❯',323,panelY+59,100,49,35,'#B18B48');
  p.panel('break-target',445,panelY+50,210,62,'#F5EBD6',gold,24);
  p.text('break-target-label',to,445,panelY+50,210,62,27,ink);
  p.text('break-requirement',`修为条件  ${xp} / ${required}  ·  ${xp>=required?'已达瓶颈':'尚未达成'}`,117,panelY+120,516,39,22,ink);
  p.bar('break-progress',127,panelY+169,496,16,xp/required);
  const chanceY=panelY+196;
  p.panel('break-chance-panel',51,chanceY,648,134,jade,gold,11);
  p.panel('break-chance-ring',294,chanceY-16,163,163,'#23645A',lightGold,82);
  p.text('break-chance-caption','破境机缘',304,chanceY+7,143,40,22,'#F6E9C4');
  p.text('break-chance',`${Math.round(chance*100)}%`,297,chanceY+48,157,70,48,'#FFDE91');
  p.text('break-basis','天赋基础\n'+Math.round((chance-pillBonus)*100)+'%',71,chanceY+28,165,76,22,'#FFF3D9');
  p.text('break-bonus',`感悟 +${Math.round(pillBonus*100)}%\n破境丹辅助`,506,chanceY+28,174,76,20,'#FFF3D9');
  p.text('break-source-bonus',`破境丹 +${Math.round(pillBonus*100)}%`,505,chanceY+101,176,25,18,'#F4DFB5');
  const costY=chanceY+147;
  p.text('break-cost-stones',`灵石 ${stoneCost} / 当前 ${stones}`,64,costY,285,45,21,ink);
  p.text('break-cost-herbs',`灵草 ${herbCost} / 当前 ${herbs}`,370,costY,301,45,21,ink);
  const pillY=costY+52;
  if(chance>=1){
    p.panel('break-guaranteed-panel',68,pillY+34,615,79,'#EAF2E8','#C6B887',10);
    p.text('break-no-pill','当前必成，无需使用破境丹',82,pillY+43,587,61,24,jade);
  }else{
    p.text('break-pill-title','◇  辅助丹药',60,pillY,300,37,23,ink,'left');
    ['不使用','凡品 +5%','良品 +8%','上品 +12%','极品 +18%'].forEach((label,i)=>{
      const x=48+i*132,selected=pillIndex===i;
      p.panel('break-pill-'+i,x,pillY+42,123,86,selected?jade:'#F9F4E9',selected?lightGold:'#C8B48D',8,'breakthrough:pill:'+i);
      if(i)p.image('break-pill-art-'+i,'alchemyItems',x+34,pillY+44,55,55,{crop:{x:[0,.5,.75,.5,.25][i],y:[0,.2,.6,.6,.4][i],w:.25,h:.2},fit:'contain'});
      p.text('break-pill-label-'+i,label,x+5,pillY+(i?98:53),113,i?27:61,18,selected?'#FFEBC4':ink);
    });
  }
  if(actionY-(pillY+128)>68)p.text('break-keep-note','突破失败不掉境界，修为和永久属性保留；感悟 +5%。',77,actionY-61,596,40,19,muted);
  p.button('break-return','返回修行',29,actionY,321,79,'breakthrough:back','jade',30);
  p.button('break-begin','开 始 突 破',369,actionY,351,79,canBegin?'breakthrough:begin':'blocked','gold',30);
  p.nav();return p.items;
}
export function approvedSuccess(height:number,from:string,to:string,hpBefore:number,hpAfter:number,attackBefore:number,attackAfter:number,name:string,portrait?:'discipleFemale'|'discipleMale'):Element[]{
  const p=new Page(height),heroH=Math.min(height*.59,690+Math.max(0,height-1280)*.6),cardY=heroH-24;
  p.image('success-hero-art',portrait==='discipleFemale'?'successFemale':'successMale',0,0,W,heroH,{crop:{x:0,y:0,w:1,h:.84}});
  p.header('破境功成','breakthrough:close-result');
  p.panel('success-name-plaque',46,181,66,217,jade,gold,18);
  p.text('success-name',name.split('').join('\n'),54,199,49,160,29,'#FFEDC5');
  p.panel('success-medallion',433,142,248,248,'#E6D4A58A','#EED494',124);
  p.text('success-glyph','成',464,168,188,194,112,'#9A6B29');
  p.parchment('success-paper',28,cardY,694,height-cardY-222);
  p.text('break-result-heading','境 界 提 升',141,cardY+13,467,54,34,ink);
  p.panel('success-from',114,cardY+81,222,67,'#F5F0E2',gold,21);
  p.text('success-from-label',from,114,cardY+81,222,67,29,ink);
  p.text('success-arrow','➜',347,cardY+89,59,48,38,'#B48D49');
  p.panel('success-to',414,cardY+81,220,67,'#FAF4DF',gold,21);
  p.text('success-to-label',to,414,cardY+81,220,67,29,ink);
  p.text('success-stats-title','─  属 性 提 升  ─',148,cardY+175,453,42,26,'#91744E');
  p.panel('success-stats-paper',69,cardY+224,612,133,'#F9F4E8','#CBB98A',10);
  p.text('break-hp',`♥  生命    ${hpBefore}  →  ${hpAfter}     +${hpAfter-hpBefore} ↑`,94,cardY+232,560,56,25,jade);
  p.panel('success-stats-rule',92,cardY+291,566,1,'#D4C7A7');
  p.text('success-attack',`⚔  攻击    ${attackBefore}  →  ${attackAfter}     +${attackAfter-attackBefore} ↑`,94,cardY+295,560,56,25,jade);
  p.button('success-continue','继 续 修 行',154,height-156,442,91,'breakthrough:close-result','jade',35);
  p.text('success-motto','天地有序 · 一念可成',191,height-60,368,36,20,'#6F6858');
  return p.items;
}
