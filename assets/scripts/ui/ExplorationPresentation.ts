import {Element} from './HomeView';
import {ModulePage} from './ModuleTheme';
import {exploreMapScene} from './ExploreMap';
import {AdventureStore} from '../progression/AdventureStore';
import {MAPS} from '../progression/AdventureData';
import {EXPLORATION_ROUTES} from '../progression/ExplorationData';
import {realmName} from '../progression/RealmData';
import {discipleArt} from '../disciple/DiscipleDossier';
import {timeLabel} from '../alchemy/AlchemyData';

const INK='#213C3A',JADE='#28594F',GOLD='#B69A5B',MUTED='#62776B';

/** Scenic exploration page; all expedition state stays in AdventureStore. */
export function formalExplore(store:AdventureStore,top:number,bottom:number,now:number,map:number,exploreAt=0):Element[]{
 const p=new ModulePage(top+52,bottom),job=store.state.expedition,selected=job?.map??map,area=MAPS[selected];
 const seconds=job?Math.max(0,Math.ceil((job.endsAt-now)/1000)):0,routeIndex=job?.route??store.exploreRoute,route=EXPLORATION_ROUTES[routeIndex];
 const scene=exploreMapScene(store,selected,routeIndex,now,p.origin,p.scale);p.e.push(...scene.elements);
 const chosenDisciple=store.disciples.find(store.state.squad[0]),selectedRequirement=chosenDisciple?store.explorationRequirement(selected,chosenDisciple.id):'';
 const visited=job?job.events.filter(v=>v.at<=now):[];
 if(job){
  const earnedStones=visited.reduce((n,v)=>n+v.stones,0),earnedHerbs=visited.reduce((n,v)=>n+v.herbs,0),latest=visited[visited.length-1],traveler=store.disciples.find(job.ids[0]);
  p.paper('explore-live-paper',24,608,702,306);
  p.text('explore-live-heading',seconds?'游历进行中 · 归期 '+timeLabel(seconds):'终点已至 · 游历归来',47,619,656,44,30,INK,'left');
  p.panel('explore-live-divider',47,667,656,1,GOLD);
  p.panel('explore-live-portrait-frame',44,684,122,131,'#EFE9D7',GOLD,undefined,4);
  if(traveler)p.image('explore-live-portrait',discipleArt(traveler),49,689,112,121,{x:.12,y:.025,w:.6,h:.36});
  p.text('explore-live-disciple',(traveler?.name??'弟子')+' · '+area.name+' · '+route.name,181,683,516,33,22,INK,'left');
  p.panel('explore-earnings-card',181,726,514,86,'#E4EBDC','#C4CBAF',undefined,5);
  p.text('explore-earnings-title','本 次 收 获',199,733,474,27,20,MUTED,'left');
  p.text('explore-live-loot','灵石 '+earnedStones+' · 灵草 '+earnedHerbs,199,766,474,32,26,JADE,'left');
  p.text('explore-event-title','最近见闻',47,833,123,29,22,'#8A7043','left');
  p.text('explore-event-body',latest?latest.node+' · '+latest.title:'弟子正循金线前行',181,830,516,55,22,INK,'left');
  p.button('journal-open','游 历 见 闻',493,935,210,58,'journal:open');
  if(seconds){
   p.paper('explore-main-status-paper',47,935,427,58);
   p.text('explore-main-status','游历中 · '+timeLabel(seconds)+' 后返回',54,935,413,58,25,JADE);
  }else p.button('explore-main','领 取 游 历 收 获',47,935,427,58,'explore:collect',true);
  if(latest&&now-latest.at<1100){
   p.icon('explore-event-flight','herb',467,778,31,'#C89E5C');
   const point=scene.points[Math.min(visited.length,scene.points.length-1)];
   p.e[p.e.length-1].transition={at:latest.at,duration:700,dx:point.x-467,dy:point.y-p.y(778),scale:.75};
  }
 }else{
  p.paper('explore-route-stage',24,608,702,238);
  p.text('explore-area-title','择 路 游 历',48,616,255,39,31,INK,'left');
  p.text('explore-area-note',selectedRequirement||'修为 · 灵草 · 材料 · 法宝',304,621,389,31,19,selectedRequirement?'#9B634B':MUTED);
  EXPLORATION_ROUTES.forEach((r,i)=>{
   const x=39+i*226,chosen=i===routeIndex,y=660;
   const card=p.panel('route-'+i,x,y,214,153,chosen?'#FAF0D6':'#FAF6E9',chosen?'#AE8C45':'#C8B982','route:'+i,5);card.strokeWidth=chosen?2.8:1.4;
   p.panel('route-inner-'+i,x+4,y+4,206,145,'#FFFFFF00',chosen?'#DEC182':'#DED1A6',undefined,3);
   p.image('route-scene-'+i,'gameplayAtlas',x+7,y+7,200,45,{x:1/3,y:.08+i*.19,w:1/3,h:.26},.96);
   p.panel('route-scene-shade-'+i,x+7,y+40,200,31,chosen?'#28594F':'#FBF6E9F2',chosen?'#C5AA6B':'#CBB982',undefined,3);
   p.text('route-name-'+i,r.name,x+7,y+40,200,31,23,chosen?'#F7E7B8':INK);
   p.text('route-time-'+i,r.minutes+' 分 · '+r.nodes+' 节点',x+8,y+75,198,24,20,INK);
   p.text('route-reward-'+i,'收获 ×'+r.rewardMultiplier.toFixed(2),x+8,y+100,198,24,19,chosen?'#886B35':MUTED);
   p.text('route-risk-'+i,'稀有 ×'+r.rareMultiplier.toFixed(2)+' · 险 '+Math.round(r.risk*100)+'%',x+7,y+125,200,24,18,chosen?'#886B35':MUTED);
   if(chosen){const seal=p.panel('route-selected-seal-'+i,x+99,y-7,16,16,'#DCC180','#AE8C45',undefined,0);seal.points=[.5,0,1,.5,.5,1,0,.5];}
  });
  p.text('explore-risk-note','每节点独立判险，失利仅减少该节点收获。',44,818,659,23,18,MUTED);
  const traveler=store.disciples.find(store.state.squad[0]),travelerBusy=traveler&&store.busy(traveler.id);
  p.paper('explore-traveler-paper',24,857,702,78);
  p.panel('explore-traveler-portrait-frame',36,864,99,64,'#EFE9D7',GOLD,undefined,3);
  if(traveler)p.image('explore-traveler-portrait',discipleArt(traveler),39,867,93,58,{x:.12,y:.025,w:.6,h:.36});
  else p.icon('explore-traveler-empty','disciple',68,879,30,MUTED);
  p.text('explore-traveler-name',traveler?'同行弟子  '+traveler.name:'选择游历弟子',151,864,346,31,25,INK,'left');
  p.text('explore-traveler-stats',traveler?realmName(store.cultivation(traveler.id))+' · 气运 '+traveler.luck+(travelerBusy?' · 任务中':''):'一人入山河 · 行经诸缘',151,895,346,28,20,MUTED,'left');
  p.button('explore-traveler-choose','更换弟子  ›',514,872,191,48,'squad:0');
  p.button('explore-main',!traveler?'先选游历弟子':travelerBusy?'弟子忙碌 · 更换':selectedRequirement?'境 界 不 足':'启 程 游 历',124,946,502,53,!traveler||travelerBusy?'squad:0':selectedRequirement?'blocked':'explore:start',true);
 }
 if(job&&exploreAt&&now-exploreAt<1200){
  p.icon('explore-depart-light-0','disciple',scene.points[0].x-18,(scene.points[0].y-p.origin)/p.scale-18,37,'#E7C46F');
  p.e[p.e.length-1].transition={at:exploreAt,duration:1000,dy:60,fade:true};
 }
 return p.e;
}
