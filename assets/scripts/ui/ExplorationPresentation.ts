import {Element} from './HomeView';
import {exploreMapScene,REGION_ART,exploreNodeName,EXPLORE_SCENE_CROP} from './ExploreMap';
import {AdventureStore} from '../progression/AdventureStore';
import {MAPS} from '../progression/AdventureData';
import {EXPLORATION_DISPLAY_ORDER,EXPLORATION_ROUTES,explorationMapPage} from '../progression/ExplorationData';
import {realmName} from '../progression/RealmData';
import {discipleArt} from '../disciple/DiscipleDossier';
import {timeLabel} from '../alchemy/AlchemyData';
import {alchemyIconCrop,alchemyIconImage} from '../alchemy/AlchemyIcons';
import {ExplorationCanvas,exploreInsets,exploreCutout,explorationScrollMarker,EXPLORE_INK as INK,EXPLORE_MUTED as MUTED} from './ExplorationTheme';
import {ExplorationChances,MAX_EXPLORATION_CHANCES} from '../progression/ExplorationChances';

/** The frame stays anchored while the travel painting can unfold on short screens. */
export function explorationShell(top:number,height:number,stones:number,herbs:number,map:number,crystals=0,preparationBottom?:number,chances?:ExplorationChances,now=Date.now(),sharing=false,retryShare=false):Element[]{
 const p=new ExplorationCanvas(),inset=exploreInsets(top,height);
 p.panel('module-scene-bg',0,0,750,height,'#CCDCD8');
 if(preparationBottom!==undefined){
  const {rect,crop}=prepareGeometry(top,preparationBottom),foregroundY=rect.y+rect.h;
  // Adjacent source slices meet at the same pixel boundary, behind all controls.
  p.image('world-map-fill',REGION_ART[map],0,0,750,rect.y,{x:0,y:0,w:1,h:crop.y},'stretch');
  p.image('world-map-art',REGION_ART[map],rect.x,rect.y,rect.w,rect.h,crop,'stretch');
  p.image('world-map-foreground',REGION_ART[map],0,foregroundY,750,Math.max(1,height-foregroundY),{x:0,y:crop.y+crop.h,w:1,h:1-crop.y-crop.h},'stretch');
 }else{
  p.image('world-map-fill',REGION_ART[map],0,0,750,height,undefined,'cover');
  p.image('world-map-art',REGION_ART[map],0,0,750,height,undefined,'cover');
 }
 p.ornament('module-header-art','jadeButton',-18,inset.headerY,476,130);
 p.panel('module-back',22,inset.headerY+24,79,72,'#FFFFFF00',undefined,'nav:home');
 p.text('module-back-label','‹',28,inset.headerY+23,64,70,66,'#F8E5B9');
 p.text('module-title','山河游历',104,inset.headerY+28,279,63,48,'#FFF1CD','brush','left');
 const y=inset.resourceY;
 p.panel('module-resources',25,y-3,700,51,'#153E3FEE','#D6BD7E',undefined,7);
 p.panel('module-resource-rule-0',260,y+9,1,26,'#D6BD7E99');
 p.panel('module-resource-rule-1',488,y+9,1,26,'#D6BD7E99');
 p.image('module-stone-icon','alchemyItems',39,y+3,35,35,alchemyIconCrop('spirit_stone'));
 p.text('module-stone-label','灵石',81,y+6,51,32,23,'#E9DFC4','roster','left');
 p.text('module-stone',String(stones),139,y+4,112,36,27,'#FFF3D6','roster','left');
 p.push({id:'module-herb-icon',kind:'icon',icon:'herb',x:273,y:y+6,w:31,h:31,color:'#D0E1A2'});
 p.text('module-herb-label','灵草',312,y+6,51,32,23,'#E9DFC4','roster','left');
 p.text('module-herb',String(herbs),371,y+4,107,36,27,'#FFF3D6','roster','left');
 p.image('module-crystal-icon',alchemyIconImage('spirit_crystal'),502,y+3,35,35,alchemyIconCrop('spirit_crystal'));
 p.text('module-crystal-label','淬灵晶',544,y+6,72,32,22,'#E9DFC4','roster','left');
 p.text('module-crystal',String(crystals),622,y+4,91,36,27,'#FFF3D6','roster','left');
 if(chances){
  const full=chances.count===MAX_EXPLORATION_CHANCES,rowY=y+52;
  p.panel('explore-chances-panel',25,rowY,700,44,'#F6EFDEFA','#BC9D63',undefined,7);
  p.text('explore-chances-count','探索机会 '+chances.count+'/'+MAX_EXPLORATION_CHANCES,39,rowY+7,181,31,24,INK,'roster','left');
  p.text('explore-chances-recovery',full?'每半小时恢复 1 次':timeLabel(Math.max(0,Math.ceil((chances.nextRecoveryAt-now)/1000)))+' 后恢复 1 次',224,rowY+8,281,30,22,MUTED);
  p.panel('explore-share',521,rowY+2,201,40,full?'#65796B':sharing?'#476C61':'#315F55','#C3AD78',sharing?'blocked':'explore:share',6);
  p.text('explore-share-label',sharing?'转发中…':full?'机会已满':retryShare?'重试领取 +1':'转发 +1 次',525,rowY+6,193,31,23,'#FFF0C8','roster');
 }
 return p.e;
}

function prepareGeometry(top:number,bottom:number){
 const inset=exploreInsets(top,bottom);inset.bodyTop+=52;
 const available=bottom-inset.bodyTop;
 const compact=available<1080,cardH=compact?Math.max(186,available*.205):Math.min(282,available*.215);
 const footerY=bottom-(compact?134:151),companionH=compact?126:202,summaryH=64;
 const companionY=footerY-companionH-22,summaryY=companionY-summaryH-7,routeY=summaryY-cardH-7;
 const tabsH=compact?140:158,mapTop=inset.bodyTop+tabsH+7,mapBottom=routeY+13;
 const crop=EXPLORE_SCENE_CROP,rect={x:0,y:mapTop-15,w:750,h:Math.max(90,mapBottom-mapTop+30)};
 return {inset,compact,cardH,footerY,companionH,summaryH,companionY,summaryY,routeY,tabsH,mapTop,mapBottom,crop,rect};
}

/** Preparation fits the viewport; extra height belongs to the landscape. */
function prepareExplore(store:AdventureStore,top:number,bottom:number,now:number,map:number):Element[]{
 const {inset,compact,cardH,footerY,companionH,summaryH,companionY,summaryY,routeY,tabsH,mapTop,mapBottom,crop,rect}=prepareGeometry(top,bottom);
 const p=new ExplorationCanvas(),routeIndex=store.exploreRoute,route=EXPLORATION_ROUTES[routeIndex],traveler=store.disciples.find(store.state.squad[0]);
 const scene=exploreMapScene(store,map,routeIndex,now,0,1,{mapTop,mapBottom,titleY:0,tabsY:inset.bodyTop,showTabs:false,showTitle:false,backgroundRect:rect,backgroundCrop:crop,backgroundFit:'stretch'});
 scene.elements.forEach(item=>p.push(item));
 p.ornament('explore-title-cloud','cloud',-60,mapTop-30,compact?451:525,compact?149:195,.72);
 p.text('explore-landscape-title',MAPS[map].name,32,mapTop-2,compact?370:430,compact?70:101,compact?58:82,INK,'brush','left');
 p.text('explore-landscape-subtitle',MAPS[map].subtitle,42,mapTop+(compact?70:102),compact?357:455,31,compact?23:27,INK,'roster','left');
 const page=explorationMapPage(map),visible=EXPLORATION_DISPLAY_ORDER.slice(page*4,page*4+4),cardY=inset.bodyTop+40,mapCardH=tabsH-40;
 p.text('map-page-title',page?'化神—大乘 · 2 / 2':'练气—元婴 · 1 / 2',214,inset.bodyTop+3,322,34,25,INK,'roster');
 if(page)p.panel('map-page-prev',11,inset.bodyTop,145,39,'#315F55EB','#C3AD78','map-page:0',9);
 else p.panel('map-page-next',594,inset.bodyTop,145,39,'#315F55EB','#C3AD78','map-page:1',9);
 p.text('map-page-control',page?'‹ 前四境':'后四境 ›',page?16:599,inset.bodyTop+2,135,34,24,'#FFF0C8','roster');
 visible.forEach((i,slot)=>{
  const m=MAPS[i],x=7+slot*184,chosen=i===map,locked=traveler?!!store.explorationRequirement(i,traveler.id):!store.disciples.state.disciples.some(d=>!store.explorationRequirement(i,d.id));
  p.ornament('map-art-'+i,chosen?'jadeCard':'ivoryCard',x,cardY,182,mapCardH);
  p.panel('map-'+i,x+10,cardY+10,162,mapCardH-20,'#FFFFFF00',undefined,'map:'+i);
  const color=chosen?'#FFF0C8':locked?'#65766A':INK;
  p.text('map-name-'+i,m.name,x+24,cardY+mapCardH*.29,134,30,26,color,'brush');
  p.text('map-realm-'+i,m.realm,x+22,cardY+mapCardH*.58,138,27,20,chosen?'#F0DAB0':MUTED);
  if(locked){
   p.panel('map-lock-loop-'+i,x+84,cardY+4,14,15,'#FFFFFF00','#E5CA83',undefined,7).strokeWidth=2;
   p.panel('map-lock-'+i,x+80,cardY+13,22,17,'#DEC47E',undefined,undefined,4);
   p.panel('map-lock-key-'+i,x+90,cardY+18,3,7,'#35594D');
  }
 });
 EXPLORATION_ROUTES.forEach((r,i)=>{
  const chosen=i===routeIndex,baseX=2+i*249,x=baseX-(chosen?8:0),y=routeY+(chosen?-12:7),w=chosen?263:247,h=cardH+(chosen?12:-10);
  // Keep the whole selected face jade. A paper overlay here previously hid its state.
  p.ornament('route-art-'+i,chosen?'jadeCard':'ivoryCard',x,y,w,h);
  const innerX=x+w*.19,innerW=w*.62,nameY=y+h*.18,imageY=y+h*.36,imageH=h*.27;
  p.text('route-name-'+i,r.name.replace('路线',''),innerX,nameY,innerW,h*.17,compact?34:42,chosen?'#FFF0BD':INK,'brush');
  p.image('route-scene-'+i,REGION_ART[map],innerX,imageY,innerW,imageH,{x:.06+i*.20,y:.30+i*.08,w:.48,h:.28},'cover');
  p.panel('route-scene-frame-'+i,innerX,imageY,innerW,imageH,'#FFFFFF00',chosen?'#F0D58C':'#C5A972').strokeWidth=chosen?2:1;
  p.text('route-time-'+i,r.minutes+'分 · '+r.nodes+'处',innerX-3,y+h*.65,innerW+6,h*.12,compact?23:27,chosen?'#FFF0BD':'#6B5034','roster');
  p.panel('route-'+i,baseX+23,y+h*.16,201,h*.73,'#FFFFFF00',undefined,chosen?'explore:route-detail':'route:'+i);
 });
 const paper=(id:string,y:number,h:number)=>{
  p.panel(id,35,y,680,h,'#F8F0DEFA','#BC9D63',undefined,7);
  p.panel(id+'-inner',40,y+5,670,h-10,'#FFFFFF00','#DBC99C',undefined,4);
  for(const [i,x,yy] of [[0,47,y+10],[1,696,y+10],[2,47,y+h-17],[3,696,y+h-17]]){
   const jewel=p.panel(id+'-corner-'+i,x,yy,7,7,'#C8A667');jewel.points=[.5,0,1,.5,.5,1,0,.5];
  }
 };
 paper('explore-selected-paper',summaryY,summaryH);
 const statsY=summaryY+17;
 p.text('explore-selected-name',route.name,52,statsY,113,31,25,INK,'roster','left');
 p.text('explore-selected-reward','收获 ×'+route.rewardMultiplier.toFixed(2),170,statsY,141,31,24,INK,'roster','left');
 p.text('explore-selected-rare','稀有 ×'+route.rareMultiplier.toFixed(2),320,statsY,141,31,24,INK,'roster','left');
 p.text('explore-selected-risk','风险 '+Math.round(route.risk*100)+'%',470,statsY,119,31,24,'#A4362B','roster','left');
 p.text('explore-selected-more','路线详解 ›',591,statsY,108,31,23,INK);
 p.panel('explore-route-details-hit',35,summaryY,680,summaryH,'#FFFFFF00',undefined,'explore:route-detail');
 p.ornament('explore-companion-cloud','cloud',-35,companionY-9,820,companionH+84,.85);
 const portraitW=compact?204:300,portraitH=compact?174:278,infoX=compact?206:294;
 if(traveler){
  p.image('explore-traveler-portrait',exploreCutout(discipleArt(traveler)),compact?3:-4,companionY-(compact?12:26),portraitW,portraitH);
 }else p.text('explore-empty-companion-caption','待选',39,companionY+26,130,70,38,MUTED,'brush');
 p.panel('explore-traveler-rule',infoX-15,companionY+17,2,companionH-27,'#BBA06A88');
 p.text('explore-traveler-heading','同行弟子',infoX,companionY+12,150,30,23,MUTED,'roster','left');
 p.text('explore-traveler-name',traveler?.name??'尚未选择',infoX,companionY+(compact?39:49),242,compact?45:61,compact?37:49,INK,'brush','left');
 p.text('explore-traveler-stats',traveler?realmName(store.cultivation(traveler.id))+' · 气运 '+traveler.luck:'择一位弟子，共赴山河',infoX,companionY+(compact?88:120),compact?314:392,34,compact?24:27,INK,'roster','left');
 p.button('explore-traveler-choose',traveler?'更换':'选择',544,companionY+(compact?22:37),174,87,'squad:0',false,29);
 const busy=traveler&&store.busy(traveler.id),requirement=traveler?store.explorationRequirement(map,traveler.id):'';
 p.ornament('explore-footer-cloud','cloud',-28,footerY+13,806,142,.7);
 const empty=store.explorationChances(now).count===0;
 p.button('explore-main',!traveler?'选择游历弟子':busy?'更换空闲弟子':requirement?'境界不足':empty?'探索机会不足':'启程游历',42,footerY,666,compact?131:145,!traveler||busy?'squad:0':requirement?'explore:requirement':empty?'explore:chance-empty':'explore:start',false,compact?43:49);
 return [explorationScrollMarker('prepare',inset.bodyTop,bottom,bottom-inset.bodyTop),...p.e];
}

/** Real terrain and controls share one uncompressed coordinate system. */
export function formalExplore(store:AdventureStore,top:number,bottom:number,now:number,map:number,exploreAt=0):Element[]{
 if(!store.state.expedition)return prepareExplore(store,top+52,bottom,now,map);
 const insets=exploreInsets(top+52,bottom);insets.bodyTop+=52;
 const p=new ExplorationCanvas(insets.bodyTop,true),footer=new ExplorationCanvas();
 const job=store.state.expedition,selected=job.map,routeIndex=job.route,route=EXPLORATION_ROUTES[routeIndex];
 const traveler=store.disciples.find(job.ids[0]),seconds=Math.max(0,Math.ceil((job.endsAt-now)/1000));
 const visibleH=insets.bodyBottom-insets.bodyTop;
 const bodyH=Math.max(1230,visibleH),extra=bodyH-1230;
 const mapTop=p.origin+165,mapBottom=p.origin+795+extra;
 const rect={x:0,y:mapTop-60,w:750,h:mapBottom-mapTop+120},crop=EXPLORE_SCENE_CROP;
 const zoom=Math.max(rect.w/(853*crop.w),rect.h/(1844*crop.h)),fullW=853*zoom,fullH=1844*zoom;
 const background={x:rect.x+(rect.w-853*crop.w*zoom)/2-crop.x*fullW,y:rect.y+(rect.h-1844*crop.h*zoom)/2-crop.y*fullH,w:fullW,h:fullH};
 const scene=exploreMapScene(store,selected,routeIndex,now,0,1,{mapTop,mapBottom,titleY:p.origin,tabsY:p.origin,showTabs:false,showTitle:false,backgroundRect:rect,backgroundCrop:crop});
 // Soft, painted clouds sit behind lettering; they do not turn the scene into a white panel.
 p.ornament('explore-title-cloud','cloud',-48,-62,650,240,.75);
 p.text('explore-landscape-title',MAPS[selected].name,39,8,490,101,82,INK,'brush','left');
 p.text('explore-landscape-subtitle',`${route.name} · ${route.nodes}处机缘`,49,109,525,38,27,INK,'roster','left');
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
 }
 if(job){
  footer.ornament('explore-footer-cloud','cloud',-28,insets.footerY-20,806,260,.98);
  if(seconds)footer.button('journal-open','游历见闻',89,insets.footerY+51,572,140,'journal:open',false,43);
  else{footer.button('explore-main','领取游历收获',0,insets.footerY+60,468,123,'explore:collect',true,36);footer.button('journal-open','游历见闻',462,insets.footerY+68,288,106,'journal:open',false,29);}
 }
 footer.text('explore-scroll-hint','',206,insets.footerY+5,338,25,21,MUTED);
 if(job&&exploreAt&&now-exploreAt<1000){const pt=scene.points[0];p.push({id:'explore-depart-light-0',kind:'icon',icon:'lotus',x:pt.x-20,y:pt.y-20,w:40,h:40,color:'#F4D58E',transition:{at:exploreAt,duration:1000,dy:55,fade:true}});}
 return [explorationScrollMarker('active:'+job.startedAt,insets.bodyTop,insets.bodyBottom,bodyH,background),...p.e,...footer.e];
}
