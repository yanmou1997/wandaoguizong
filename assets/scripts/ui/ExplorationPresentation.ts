import {Element} from './HomeView';
import {exploreMapScene,REGION_ART,exploreNodeName,EXPLORE_SCENE_CROP} from './ExploreMap';
import {AdventureStore} from '../progression/AdventureStore';
import {MAPS} from '../progression/AdventureData';
import {EXPLORATION_ROUTES} from '../progression/ExplorationData';
import {realmName} from '../progression/RealmData';
import {discipleArt} from '../disciple/DiscipleDossier';
import {timeLabel} from '../alchemy/AlchemyData';
import {alchemyIconCrop} from '../alchemy/AlchemyIcons';
import {ExplorationCanvas,exploreInsets,exploreCutout,explorationScrollMarker,EXPLORE_INK as INK,EXPLORE_MUTED as MUTED} from './ExplorationTheme';

/** The frame stays anchored while the travel painting can unfold on short screens. */
export function explorationShell(top:number,height:number,stones:number,herbs:number,map:number):Element[]{
 const p=new ExplorationCanvas(),inset=exploreInsets(top,height);
 p.panel('module-scene-bg',0,0,750,height,'#CCDCD8');
 p.image('world-map-fill',REGION_ART[map],0,0,750,height,undefined,'cover');
 p.image('world-map-art',REGION_ART[map],0,0,750,height,undefined,'cover');
 p.ornament('module-header-art','jadeButton',-18,inset.headerY,476,130);
 p.panel('module-back',22,inset.headerY+24,79,72,'#FFFFFF00',undefined,'nav:home');
 p.text('module-back-label','‹',28,inset.headerY+23,64,70,66,'#F8E5B9');
 p.text('module-title','山河游历',104,inset.headerY+28,279,63,48,'#FFF1CD','brush','left');
 const y=inset.resourceY;
 const bar=p.panel('module-resources',34,y,560,45,'#214F46C7',undefined,undefined,20);bar.gradient=['#214F46D4','#214F46A8'];
 p.image('module-stone-icon','alchemyItems',48,y+2,37,39,alchemyIconCrop('spirit_stone'));
 p.text('module-stone','灵石 '+stones,90,y+3,235,37,25,'#FFF4DA','roster','left');
 p.panel('module-resource-rule',322,y+10,1,25,'#D5C193A8');
 p.push({id:'module-herb-icon',kind:'icon',icon:'herb',x:349,y:y+7,w:32,h:32,color:'#BBD395'});
 p.text('module-herb','灵草 '+herbs,392,y+3,182,37,25,'#FFF4DA','roster','left');
 return p.e;
}

/** Real terrain and controls share one uncompressed coordinate system. */
export function formalExplore(store:AdventureStore,top:number,bottom:number,now:number,map:number,exploreAt=0):Element[]{
 const insets=exploreInsets(top+52,bottom),p=new ExplorationCanvas(insets.bodyTop,true),footer=new ExplorationCanvas();
 const job=store.state.expedition,selected=job?.map??map,routeIndex=job?.route??store.exploreRoute,route=EXPLORATION_ROUTES[routeIndex];
 const traveler=store.disciples.find(job?.ids[0]??store.state.squad[0]),seconds=job?Math.max(0,Math.ceil((job.endsAt-now)/1000)):0;
 const visibleH=insets.bodyBottom-insets.bodyTop;
 const routeY=Math.max(555,Math.min(785,visibleH-342)),companionY=routeY+380;
 const bodyH=job?Math.max(1230,visibleH):companionY+298,extra=job?bodyH-1230:0;
 const mapTop=p.origin+(job?165:235),mapBottom=p.origin+(job?795+extra:routeY+5);
 const rect={x:0,y:mapTop-60,w:750,h:mapBottom-mapTop+120},crop=EXPLORE_SCENE_CROP;
 const zoom=Math.max(rect.w/(853*crop.w),rect.h/(1844*crop.h)),fullW=853*zoom,fullH=1844*zoom;
 const background={x:rect.x+(rect.w-853*crop.w*zoom)/2-crop.x*fullW,y:rect.y+(rect.h-1844*crop.h*zoom)/2-crop.y*fullH,w:fullW,h:fullH};
 const scene=exploreMapScene(store,selected,routeIndex,now,0,1,{mapTop,mapBottom,titleY:p.origin+(job?0:124),tabsY:p.origin,showTabs:false,showTitle:false,backgroundRect:rect,backgroundCrop:crop});
 // Soft, painted clouds sit behind lettering; they do not turn the scene into a white panel.
 p.ornament('explore-title-cloud','cloud',-48,job?-62:87,650,240,.75);
 if(!job){
  MAPS.forEach((m,i)=>{
   const x=7+i*184,chosen=i===selected;
   p.ornament('map-art-'+i,chosen?'jadeCard':'ivoryCard',x,0,182,122);
   p.panel('map-'+i,x+10,10,162,94,'#FFFFFF00',undefined,'map:'+i);
   p.text('map-name-'+i,m.name,x+29,37,124,32,26,chosen?'#FFF0C8':INK,'brush');
   p.text('map-realm-'+i,m.realm,x+29,72,124,27,21,chosen?'#F0DAB0':MUTED);
  });
 }
 const titleY=job?8:130;
 p.text('explore-landscape-title',MAPS[selected].name,39,titleY,job?490:650,101,82,INK,'brush','left');
 p.text('explore-landscape-subtitle',job?`${route.name} · ${route.nodes}处机缘`:MAPS[selected].subtitle,49,titleY+101,525,38,27,INK,'roster','left');
 scene.elements.forEach(item=>p.push(item));
 if(job){
  p.panel('explore-clock-cord',639,-12,2,39,'#BFA068');
  p.ornament('explore-clock','pendant',552,16,176,196);
  p.text('explore-clock-title',seconds?'归期':'归来',579,84,124,32,25,INK);
  p.text('explore-clock-value',seconds?timeLabel(seconds):'已抵宗门',571,120,137,40,seconds?34:24,INK);
  const visited=job.events.filter(v=>v.at<=now),latest=visited[visited.length-1],mult=traveler?.trait==='fortune_child'?2:1;
  const earnedStones=visited.reduce((n,v)=>n+v.stones,0)*mult,earnedHerbs=visited.reduce((n,v)=>n+v.herbs,0)*mult;
  const letterY=815+extra;
  p.silk('explore-live-paper',4,letterY,742,330);
  p.text('explore-live-heading',seconds?'山间来信':'归宗来信',206,letterY+59,338,49,39,INK,'brush');
  if(traveler)p.image('explore-live-portrait',exploreCutout(discipleArt(traveler)),86,letterY+84,116,161);
  const node=exploreNodeName(selected,routeIndex,Math.max(0,visited.length-1));
  const narrative=!seconds?`${traveler?.name??'弟子'}已平安归来。\n此行所得，静候掌门查收。`:latest?`${traveler?.name??'弟子'}行至${node}，${latest.title}。\n${visited.length>=job.events.length?(job.events.length<route.nodes?'前路已封，正在归宗途中。':'山河已览，正在归宗途中。'):latest.dangerFailure?'险途已过，仍在循路前行。':'正向'+exploreNodeName(selected,routeIndex,visited.length)+'前行。'}`:`${traveler?.name??'弟子'}已踏入山河。\n沿着云路，静候第一处机缘。`;
  p.text('explore-event-body',narrative,211,letterY+116,415,97,25,INK,'roster','left').lineHeight=34;
  p.image('explore-earned-stone-art','alchemyItems',211,letterY+221,31,34,alchemyIconCrop('spirit_stone'));
  p.text('explore-live-loot','灵石 '+earnedStones,249,letterY+222,171,33,25,INK,'roster','left');
  p.push({id:'explore-earned-herb-art',kind:'icon',icon:'herb',x:448,y:p.origin+letterY+225,w:28,h:28,color:'#4A765A'});
  p.text('explore-live-loot-herb','灵草 '+earnedHerbs,484,letterY+222,153,33,25,INK,'roster','left');
  p.text('explore-main-status',seconds?'游历仍在继续，可稍后归来查看':'行囊已满，此行见闻皆已记下',65,1174+extra,620,37,25,INK);
 }else{
  p.ornament('explore-route-cloud','cloud',-24,routeY-60,793,410,.88);
  EXPLORATION_ROUTES.forEach((r,i)=>{
   const x=2+i*249,chosen=i===routeIndex,y=routeY+(chosen?-14:0);
   p.ornament('route-art-'+i,chosen?'jadeCard':'ivoryCard',x,y,247,330);
   p.panel('route-'+i,x+23,routeY+28,201,274,'#FFFFFF00',undefined,'route:'+i);
   p.text('route-name-'+i,r.name.replace('路线',''),x+45,y+56,156,49,40,chosen?'#FFF0C8':INK,'brush');
   p.image('route-scene-'+i,REGION_ART[selected],x+54,y+108,140,54,{x:.06+i*.20,y:.30+i*.08,w:.48,h:.28},'cover');
   p.panel('route-time-wash-'+i,x+47,y+166,152,126,chosen?'#17463DEB':'#FBF2DEEB');
   p.text('route-time-'+i,r.minutes+'分 · '+r.nodes+'处',x+48,y+168,150,29,24,chosen?'#FFF0C8':INK);
   p.text('route-risk-'+i,'风险 '+Math.round(r.risk*100)+'%',x+45,y+201,156,29,25,chosen?'#F8D69D':'#944F39');
   p.text('route-reward-'+i,'收获 ×'+r.rewardMultiplier.toFixed(2),x+45,y+235,156,28,24,chosen?'#F6EACB':INK);
   p.text('route-rare-'+i,'稀有 ×'+r.rareMultiplier.toFixed(2),x+45,y+263,156,28,24,chosen?'#E0D3AE':MUTED);
  });
  p.panel('explore-route-details-hit',543,routeY+328,174,46,'#FFFFFF00',undefined,'explore:routes');
  p.text('explore-route-details-label','路线详解 ›',545,routeY+334,166,32,24,INK);
  p.ornament('explore-companion-cloud','cloud',115,companionY-12,661,310,.92);
  if(traveler)p.image('explore-traveler-portrait',exploreCutout(discipleArt(traveler)),-30,companionY-53,318,333);
  else{
   p.ornament('explore-empty-companion','pendant',61,companionY-14,119,202);
   p.text('explore-empty-companion-caption','待\n君',95,companionY+56,47,76,26,INK,'brush');
  }
  p.text('explore-traveler-heading','同行弟子',279,companionY+39,271,33,24,MUTED,'roster','left');
  p.text('explore-traveler-name',traveler?.name??'待择同游之人',278,companionY+75,430,58,traveler?49:39,INK,'brush','left');
  p.text('explore-traveler-stats',traveler?realmName(store.cultivation(traveler.id))+' · 气运 '+traveler.luck:'择一位弟子，共赴山河',280,companionY+139,427,33,25,INK,'roster','left');
  p.button('explore-traveler-choose',traveler?'更换 ›':'选弟子 ›',497,companionY+174,244,79,'squad:0',false,26);
  const busy=traveler&&store.busy(traveler.id),requirement=traveler?store.explorationRequirement(selected,traveler.id):'';
  p.text('explore-risk-note',requirement?'此境需更高修为，可更换弟子或游历地区':'每处机缘独立判险，失利仅影响该处收获',128,companionY+260,575,30,22,requirement?'#935F43':MUTED);
  footer.ornament('explore-footer-cloud','cloud',-28,insets.footerY-20,806,260,.98);
  footer.text('explore-footer-selection',traveler?`${traveler.name} · ${route.name} · 风险 ${Math.round(route.risk*100)}%`:`${route.name} · 风险 ${Math.round(route.risk*100)}% · 待选弟子`,60,insets.footerY+33,630,30,23,INK);
  footer.button('explore-main',!traveler?'选择游历弟子':busy?'更换空闲弟子':requirement?'境界不足':'启程游历',42,insets.footerY+55,666,139,!traveler||busy?'squad:0':requirement?'explore:requirement':'explore:start',false,49);
 }
 if(job){
  footer.ornament('explore-footer-cloud','cloud',-28,insets.footerY-20,806,260,.98);
  if(seconds)footer.button('journal-open','游历见闻',89,insets.footerY+51,572,140,'journal:open',false,43);
  else{footer.button('explore-main','领取游历收获',0,insets.footerY+60,468,123,'explore:collect',true,36);footer.button('journal-open','游历见闻',462,insets.footerY+68,288,106,'journal:open',false,29);}
 }
 footer.text('explore-scroll-hint','',206,insets.footerY+5,338,25,21,MUTED);
 if(job&&exploreAt&&now-exploreAt<1000){const pt=scene.points[0];p.push({id:'explore-depart-light-0',kind:'icon',icon:'lotus',x:pt.x-20,y:pt.y-20,w:40,h:40,color:'#F4D58E',transition:{at:exploreAt,duration:1000,dy:55,fade:true}});}
 return [explorationScrollMarker(job?'active:'+job.startedAt:'prepare',insets.bodyTop,insets.bodyBottom,bodyH,background),...p.e,...footer.e];
}
