import type {Element,IconName} from './HomeView';
import {EXPLORATION_AREAS,EXPLORATION_ROUTES} from '../progression/ExplorationData';
import {alchemyIconCrop,alchemyIconImage,AlchemyArtId} from '../alchemy/AlchemyIcons';
import {REGION_ART} from './ExploreMap';
import {ExplorationCanvas,EXPLORE_INK as INK,EXPLORE_MUTED as MUTED} from './ExplorationTheme';

/** A single selected route owns this sheet; other routes never enter its view model. */
export function explorationRouteDetail(map:number,routeIndex:number,height:number,top=56,bottom=32):Element[]{
 const route=EXPLORATION_ROUTES[routeIndex],area=EXPLORATION_AREAS[map];
 if(!route||!area)return [];
 const safeTop=Math.max(16,top+8),available=Math.max(1,height-bottom-16-safeTop);
 const cardH=Math.max(884,Math.min(974,available)),scale=Math.min(1,available/cardH);
 const originY=safeTop+(available-cardH*scale)/2,heroH=cardH-694;
 const p=new ExplorationCanvas();
 p.panel('modal-route-shadow',69,7,612,cardH,'#173E3B44',undefined,undefined,15);
 p.panel('modal-panel',75,0,600,cardH,'#F7EEDAFF','#B39554','blocked',12).strokeWidth=2.5;
 p.panel('modal-route-paper',86,11,578,cardH-22,'#FCF6E7','#D8BF83',undefined,7);
 // A portrait sheet keeps straight borders; the horizontal scroll's rollers
 // cannot be stretched vertically without overwhelming the route information.
 for(const [i,x,yy,dx,dy] of [[0,95,20,1,1],[1,655,20,-1,1],[2,95,cardH-20,1,-1],[3,655,cardH-20,-1,-1]]){
  p.panel('modal-route-corner-'+i+'-h',dx>0?x:x-25,yy,25,2,'#B69757');
  p.panel('modal-route-corner-'+i+'-v',x,dy>0?yy:yy-25,2,25,'#B69757');
  p.panel('modal-route-corner-'+i+'-jade',x+dx*7-3,yy+dy*7-3,6,6,'#487362','#BCA266',undefined,2);
 }
 p.panel('modal-route-title-rule-left',247,22,102,1,'#D5BC81');
 p.panel('modal-route-title-rule-right',401,22,102,1,'#D5BC81');
 p.text('modal-route-title-jewel','✦',359,7,32,30,23,'#B39554');
 p.text('modal-route-name',route.name.replace('路线',''),137,28,476,54,46,INK,'brush');
 p.panel('modal-route-close',631,20,58,58,'#426B5BF2','#E3C784','explore:route-close',29);
 p.text('modal-route-close-label','×',632,21,56,55,40,'#FFF1CC');
 let y=94;
 p.image('modal-route-scene',REGION_ART[map],132,y,486,heroH,{x:.06+routeIndex*.20,y:.30+routeIndex*.08,w:.48,h:.28},'cover');
 p.panel('modal-route-scene-frame',132,y,486,heroH,'#FFFFFF00','#B89E66');
 y+=heroH+12;
 const descriptions=[
  '沿山径徐行，安稳寻访机缘。\n风险较低，适合从容游历。',
  '深入山林秘境，探访灵泉古迹。\n机缘更多，也需留意沿途风险。',
  '踏入险地深处，追寻珍稀机缘。\n收获更盛，沿途风险亦更高。',
 ];
 p.text('modal-route-summary',descriptions[routeIndex],133,y,484,60,25,INK,'roster','left').lineHeight=30;
 y+=68;
 p.text('modal-route-info-heading','路线信息',133,y,484,32,28,INK,'roster','left');
 p.panel('modal-route-info-rule',133,y+35,484,1,'#B99A5B65');
 y+=38;
 const rows:{id:string;label:string;value:string;icon:IconName;color?:string}[]=[
  {id:'time',label:'预计时间',value:route.minutes+'分',icon:'moon'},
  {id:'nodes',label:'地点数量',value:route.nodes+'处',icon:'exploration'},
  {id:'risk',label:'风险',value:Math.round(route.risk*100)+'%',icon:'alchemy',color:'#BB392E'},
  {id:'reward',label:'收获倍率',value:'×'+route.rewardMultiplier.toFixed(2),icon:'gift'},
  {id:'rare',label:'稀有倍率',value:'×'+route.rareMultiplier.toFixed(2),icon:'lotus'},
 ];
 for(const row of rows){
  p.push({id:'modal-route-'+row.id+'-icon',kind:'icon',icon:row.icon,x:139,y:y+6,w:28,h:28,color:row.color??'#557B67'});
  p.text('modal-route-'+row.id+'-label',row.label,179,y,270,42,26,MUTED,'roster','left');
  p.text('modal-route-'+row.id,row.value,474,y,142,42,27,row.color??INK);
  y+=42;
 }
 y+=10;
 p.text('modal-route-loot-heading','可能获得',133,y,484,32,28,INK,'roster','left');
 p.panel('modal-route-loot-rule',133,y+35,484,1,'#B99A5B65');
 y+=38;
 const loot:{id:string;label:string;art?:AlchemyArtId;icon?:IconName;fill:string}[]=[
  {id:'stone',label:'灵石',art:'spirit_stone',fill:'#447B68'},
  {id:'herb',label:'灵草',icon:'herb',fill:'#557B51'},
  {id:'crystal',label:'淬灵晶',art:'spirit_crystal',fill:'#5A6284'},
  {id:'material',label:'灵材',art:area.drops[0][0],fill:'#8F764D'},
 ];
 loot.forEach((item,i)=>{
  const x=145+i*119;
  p.panel('modal-route-loot-'+item.id+'-frame',x,y,80,65,item.fill,'#C3AB6D',undefined,6);
  if(item.art)p.image('modal-route-loot-'+item.id+'-art',alchemyIconImage(item.art),x+12,y+4,56,57,alchemyIconCrop(item.art));
  else p.push({id:'modal-route-loot-'+item.id+'-art',kind:'icon',icon:item.icon,x:x+19,y:y+10,w:44,h:44,color:'#E3D58B'});
  p.text('modal-route-loot-'+item.id+'-label',item.label,x-10,y+67,100,26,22,MUTED);
 });
 y+=100;
 p.button('modal-route-confirm','确认选择',153,y,444,100,'explore:route-confirm',false,36);
 const scrim:Element={id:'modal-scrim',kind:'panel',x:0,y:0,w:750,h:height,fill:'#142D2BB8',action:'blocked'};
 // Small windows keep the entire sheet, including both exits, above safe insets.
 for(const item of p.e){
  item.x=375+(item.x-375)*scale;item.y=originY+item.y*scale;item.w*=scale;item.h*=scale;
  if(item.size)item.size*=scale;
  if(item.lineHeight)item.lineHeight*=scale;
  if(item.radius)item.radius*=scale;
 }
 return [scrim,...p.e];
}
