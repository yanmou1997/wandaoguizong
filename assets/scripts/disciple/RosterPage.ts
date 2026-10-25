import {Element} from '../ui/HomeView';
import {Disciple,ActivityState,PATHS,RECRUIT_RULES} from './DiscipleData';
import {CultivationState,initialCultivation,readyToBreakthrough,realmName} from '../progression/RealmData';
import {Page,ink,jade,muted,portrait} from './DiscipleTheme';
import {combatPowerBadge} from '../ui/CombatPowerBadge';

function statusLabel(c:CultivationState,a:ActivityState,trialCleared:boolean){
  return a===ActivityState.ALCHEMY?'主炉中':a===ActivityState.EXPLORING?'游历中':a===ActivityState.DUNGEON?'副本中':readyToBreakthrough(c)?trialCleared?'可突破':'待通关':'空闲';
}
function control(p:Page,id:string,text:string,x:number,y:number,w:number,h:number,selected:boolean,action?:string,size=25){
  if(selected){p.panel(id,x,y,w,h,jade,'#CFB676',10,action);p.panel(id+'-inset',x+4,y+4,w-8,h-8,'#FFFFFF00','#E5D6AC',8);}
  else{
    p.panel(id,x,y,w,h,'#F9F5E8F0','#C4AE7C',id==='roster-sort'||id.startsWith('roster-state-')?h/2:0,action);
    const shape=[0,.23,.065,0,.935,0,1,.23,1,.77,.935,1,.065,1,0,.77];
    if(id!=='roster-sort'&&!id.startsWith('roster-state-')){
      p.items[p.items.length-1].points=shape;
      p.panel(id+'-edge',x+3,y+3,w-6,h-6,'#FFFFFF00','#D8C69F',0);
      p.items[p.items.length-1].points=shape;
    }
  }
  p.text(id+'-label',text,x+9,y+3,w-18,h-6,size,selected?'#FFF0C8':ink);
}

export function approvedRoster(visible:Disciple[],height:number,pageCount:number,page:number,filter:string,sort:string,levels:Record<string,CultivationState>,activity:(id:string)=>ActivityState,contentBottom=height-32,totalCount=visible.length,pathFilter=filter,stateFilter=filter,topInset=0,powers:Record<string,number>={},trialCleared:(id:string)=>boolean=()=>true):Element[]{
  const p=new Page(height,contentBottom),top=Math.max(0,topInset-90)+Math.max(-23,(height-1334)*.10);
  const cardTop=top+316,recruitY=p.contentBottom-100,gap=12,cardH=(recruitY-8-cardTop-gap*3)/4;
  p.header('弟子名册','nav:home');
  for(const item of p.items)if(item.id.startsWith('disciple-header-'))item.y+=Math.max(0,topInset-90);
  p.panel('roster-count-wash',62,top+144,283,42,'#F9F5E49C',undefined,19);
  p.diamond('roster-count-mark',68,top+156,12,'#A78851');
  p.text('roster-count',`门下弟子 ${totalCount} / ${RECRUIT_RULES.capacity} 人`,91,top+142,345,42,25,ink,'left');
  p.rule('roster-count-rule',69,top+184,244);
  if(visible.length!==totalCount)p.text('roster-filter-count',`筛得 ${visible.length} 人`,533,top+150,146,30,20,muted);
  ['全部',...PATHS].forEach((name,i)=>control(p,'roster-filter-'+i,name,56+i*220,top+201,204,54,pathFilter===name,'filter:'+name,27));
  control(p,'roster-sort',sort+' ▾',65,top+265,143,42,false,'sort',23);
  ['可突破','空闲','游历中'].forEach((name,i)=>control(p,'roster-state-'+i,name,225+i*157,top+265,143,42,stateFilter===name,'filter:'+name,22));
  visible.slice(page*4,page*4+4).forEach((d,i)=>{
    const y=cardTop+i*(cardH+gap),state=levels[d.id]??initialCultivation(),status=statusLabel(state,activity(d.id),trialCleared(d.id)),compact=cardH<190,dense=compact;
    p.panel('roster-card-'+i,17,y,716,cardH,'#FFFFFF00');
    p.panel('roster-paper-'+i,30,y+7,689,cardH-14,'#FAF6E7');
    p.image('roster-mountains-'+i,'discipleLandscape',454,y+13,251,cardH-26,{crop:{x:.5,y:.57,w:.44,h:.31},opacity:.20});
    p.image('roster-portrait-'+i,portrait(d),32,y+8,237,cardH-16,{crop:{x:.005,y:.012,w:.56,h:.35}});
    p.quality('roster-quality-'+i,d.quality,54,y+22,39,compact?69:79,true);
    p.diamond('roster-quality-crown-'+i,68,y+18,10,'#F2DB95');
    p.panel('roster-quality-cord-'+i,72,y+(compact?92:102),1,12,'#D2B56F');
    p.diamond('roster-quality-bead-'+i,69,y+(compact?102:112),7,'#90B9A0');
    const nameY=y+cardH*.10,nameH=compact?33:43,tagY=nameY+8;
    p.text('roster-name-'+i,d.name,289,nameY,117,nameH,d.name.length>2?(compact?32:35):(compact?38:43),'#112D30','left');
    control(p,'roster-path-'+i,d.path,413,tagY,69,30,false,undefined,19);
    p.items.find(e=>e.id==='roster-path-'+i+'-label')!.color='#596D8C';
    control(p,'roster-realm-'+i,realmName(state),488,tagY,103,30,false,undefined,18);
    p.items.find(e=>e.id==='roster-realm-'+i+'-label')!.color='#786788';
    if(status==='空闲')control(p,'roster-status-'+i,status,598,tagY-3,108,37,true,undefined,21);
    else{
      p.panel('roster-status-'+i,599,tagY,106,30,status==='可突破'?'#963E35':'#9B743C','#D9BA77',12);
      p.panel('roster-status-inset-'+i,603,tagY+3,98,24,'#FFFFFF00','#EED6A2A0',10);
      p.text('roster-status-label-'+i,status,602,tagY,99,30,20,'#FFF2D4');
    }
    if(status==='可突破')p.panel('roster-ready-'+i,697,tagY-6,13,13,'#D93F2F','#FFDC8C',7);
    const powerY=Math.max(nameY+nameH+5,tagY+37,y+cardH*.36)-2,powerH=compact?48:60;
    p.items.push(...combatPowerBadge('roster-power-'+i,powers[d.id]??0,302,powerY,354,powerH));
    const iconSize=dense?30:Math.min(57,cardH*.29),statY=Math.max(powerY+powerH+3,dense?y+cardH-43:y+cardH*.53);
    (['rosterTalent','rosterAlchemy','rosterFortune'] as const).forEach((art,j)=>{
      const sx=288+j*136;
      if(j)p.panel('roster-stat-divider-'+i+'-'+j,sx-4,statY+(dense?5:13),1,dense?22:43,'#D5C59C85');
      p.image('roster-stat-icon-'+i+'-'+j,art,sx-2,statY-2,iconSize+4,iconSize+4,{fit:'contain',clip:false});
      const tx=sx+iconSize+8;
      p.text('roster-stat-label-'+i+'-'+j,['天赋','炼丹','气运'][j],tx,statY, dense?35:51,23,dense?16:compact?18:19,'#33453F','left');
      p.text('roster-stat-value-'+i+'-'+j,String([d.talent,d.alchemy,d.luck][j]),tx+(dense?37:0),statY+(dense?0:24),dense?36:51,28,compact?23:27,'#173331','left');
      Object.assign(p.items[p.items.length-1],{font:'serif',bold:true});
    });
    p.diamond('roster-card-arrow-seal-'+i,690,y+cardH*.48,24,'#C4B58E');
    p.text('roster-card-chevron-'+i,'›',685,y+cardH*.48-7,34,37,34,jade);
    p.panel('roster-ornate-frame-'+i,23,y+2,704,cardH-4,'#FFFFFF00','#BDA76A',9);
    p.panel('roster-inner-frame-'+i,29,y+7,692,cardH-14,'#FFFFFF00','#D9C99B',7);
    p.corners('roster-corner-'+i,27,y+6,696,cardH-12);
    p.panel('roster-portrait-rule-'+i,269,y+8,1,cardH-16,'#BDA76A');
    p.panel('roster-open-'+i,17,y,716,cardH,'#FFFFFF00',undefined,0,'detail:'+d.id);
    p.items[p.items.length-1].text='查看'+d.name+'详情';
  });
  if(!visible.length){p.parchment('roster-empty-paper',46,cardTop+25,658,246);p.image('roster-empty-icon','rosterTalent',339,cardTop+54,72,72,{fit:'contain'});p.text('roster-empty','暂无符合条件的弟子',90,cardTop+134,570,43,28,jade);p.text('roster-empty-hint','再次点击状态筛选可取消筛选',90,cardTop+183,570,36,21,muted);}
  control(p,'roster-prev','‹',52,recruitY+23,78,45,true,'page:prev',35);
  p.items.find(e=>e.id==='roster-prev')!.disabled=page<=0;
  p.text('roster-page',`${page+1} / ${pageCount}`,143,recruitY+23,110,45,25,ink);
  control(p,'roster-next','›',277,recruitY+23,78,45,true,'page:next',35);
  p.items.find(e=>e.id==='roster-next')!.disabled=page>=pageCount-1;
  p.button('roster-recruit','招募弟子',388,recruitY+12,328,72,'recruit','gold',35);
  p.items[p.items.length-1].font='brush';
  for(const item of p.items)if(item.kind==='text'){item.font??='roster';item.lineHeight??=(item.size??23)*1.15;}
  return p.items;
}
