import {Element} from './HomeView';
import {AdventureStore} from '../progression/AdventureStore';
import {MAPS} from '../progression/AdventureData';
import {EXPLORATION_DISPLAY_ORDER,EXPLORATION_ROUTES,explorationMapPage} from '../progression/ExplorationData';
import {discipleArt} from '../disciple/DiscipleDossier';

/** Each destination has a complete painting, including its own paths and landmarks. */
export const REGION_ART=['explorationQingyun','explorationForest','explorationRuins','explorationAbyss','explorationMoonwood','explorationAncientArray','explorationThunderSea','explorationHeavenGate'] as const;
export const EXPLORE_SCENE_CROP={x:0,y:.22,w:1,h:.48};
const LANDMARKS=[
 ['山门','石阶','听风亭','云桥','问道台','仙山','云顶'],
 ['竹径','溪岸','竹海','灵泉','幽谷','花溪','隐庐'],
 ['古道','残垣','断碑','遗迹','石阵','古殿','秘藏'],
 ['隘口','赤崖','焚谷','深渊','悬桥','天门','禁地'],
 ['月径','幽林','灵泉','古桥','月华台','狐影阁','望月宫'],
 ['残阵','石阶','阵碑','悬桥','星盘','天枢台','九重阵眼'],
 ['海岸','雷桥','浮岛','避劫台','云阙','天雷殿','劫海之眼'],
 ['归途','云桥','莲台','仙阶','玉阙','问道门','归墟天门'],
];
const ROUTE_NODES=[[0,3,6],[0,1,3,5,6],[0,1,2,3,4,5,6]];
type Point={x:number;y:number};
type Rect={x:number;y:number;w:number;h:number};
export interface ExploreMapOptions {
 /** Absolute 750-wide logical canvas coordinates, never compressed by ModulePage. */
 mapTop:number;mapBottom:number;titleY:number;tabsY:number;
 viewportHeight?:number;showTabs?:boolean;showTitle?:boolean;showLocation?:boolean;
 /** Match the region image's cover viewport and crop exactly to pin paths to terrain. */
 backgroundRect?:Rect;backgroundCrop?:Rect;backgroundFit?:'cover'|'stretch';
}
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const bound=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
const CURVE_STEPS=16;
/** Normalised positions on the original 853 × 1844 paintings, not UI percentages.
 * Intermediate bends follow stairs, terraces and bridges even on a three-stop route. */
const TERRAIN:readonly (readonly (readonly [number,number])[])[]=[
 [[.30,.640],[.24,.638],[.19,.633],[.21,.594],[.295,.546],[.405,.521],[.45,.453],[.52,.466],[.49,.493],[.59,.479],[.61,.395],[.594,.374],[.625,.346],[.746,.343],[.814,.280]],
 [[.13,.640],[.18,.627],[.21,.610],[.285,.556],[.415,.511],[.49,.492],[.546,.492],[.66,.504],[.73,.456],[.685,.435],[.675,.403],[.747,.395],[.75,.362],[.666,.321],[.72,.280]],
 [[.23,.640],[.19,.640],[.16,.640],[.105,.636],[.18,.603],[.264,.604],[.34,.570],[.377,.537],[.5,.503],[.64,.493],[.71,.493],[.68,.465],[.60,.415],[.725,.392],[.81,.280]],
 [[.285,.640],[.25,.638],[.17,.635],[.184,.618],[.25,.565],[.344,.55],[.38,.520],[.434,.506],[.47,.477],[.574,.466],[.64,.467],[.671,.397],[.57,.359],[.728,.343],[.84,.280]],
 [[.51,.675],[.48,.66],[.43,.635],[.40,.610],[.48,.58],[.56,.555],[.55,.525],[.63,.50],[.68,.465],[.70,.44],[.60,.415],[.63,.38],[.66,.35],[.70,.315],[.74,.28]],
 [[.39,.675],[.37,.65],[.36,.625],[.35,.60],[.44,.57],[.52,.545],[.62,.52],[.70,.49],[.66,.465],[.57,.44],[.52,.415],[.47,.38],[.51,.345],[.53,.315],[.55,.28]],
 [[.42,.675],[.43,.65],[.45,.625],[.50,.60],[.60,.57],[.67,.545],[.69,.515],[.66,.49],[.61,.465],[.56,.44],[.53,.415],[.49,.38],[.50,.35],[.51,.315],[.52,.28]],
 [[.38,.675],[.37,.65],[.39,.625],[.44,.60],[.51,.575],[.56,.55],[.58,.52],[.62,.49],[.63,.465],[.59,.44],[.52,.415],[.47,.38],[.50,.35],[.51,.315],[.52,.28]],
];
const TERRAIN_NODE_INDICES=[2,4,6,8,10,12,14];
const LABEL_SIDES=[
 [1,-1,-1,1,1,-1,-1],
 [-1,-1,-1,1,-1,1,1],
 [-1,-1,-1,-1,1,-1,-1],
 [-1,-1,-1,1,1,-1,-1],
 [-1,1,-1,1,-1,1,-1],
 [1,-1,1,-1,1,-1,1],
 [-1,1,-1,1,-1,1,-1],
 [1,-1,1,-1,1,-1,1],
];

export function exploreNodeName(map:number,route:number,index:number){
 const nodes=ROUTE_NODES[route]??ROUTE_NODES[0];
 return LANDMARKS[map]?.[nodes[Math.max(0,Math.min(nodes.length-1,index))]]??'山间';
}

/** Same centre-cover calculation used by Canvas and Cocos image rendering. */
export function projectExploreTerrain(point:Point,viewport:Rect,crop:Rect=EXPLORE_SCENE_CROP,fit:'cover'|'stretch'='cover'):Point{
 if(fit==='stretch')return {x:viewport.x+(point.x-crop.x)/crop.w*viewport.w,y:viewport.y+(point.y-crop.y)/crop.h*viewport.h};
 const sourceW=853*crop.w,sourceH=1844*crop.h,zoom=Math.max(viewport.w/sourceW,viewport.h/sourceH);
 return {x:viewport.x+(viewport.w-sourceW*zoom)/2+(point.x-crop.x)*853*zoom,
  y:viewport.y+(viewport.h-sourceH*zoom)/2+(point.y-crop.y)*1844*zoom};
}

function curveAt(points:Point[],segment:number,t:number):Point{
 const a=points[Math.max(0,segment-1)],b=points[segment],c=points[Math.min(points.length-1,segment+1)],d=points[Math.min(points.length-1,segment+2)];
 const component=(k:'x'|'y')=>.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(-a[k]+3*b[k]-3*c[k]+d[k])*t*t*t);
 return {x:component('x'),y:component('y')};
}
function along(samples:Point[],t:number):Point{
 const distances=[0];for(let i=1;i<samples.length;i++)distances.push(distances[i-1]+Math.hypot(samples[i].x-samples[i-1].x,samples[i].y-samples[i-1].y));
 const target=clamp(t)*distances[distances.length-1],index=distances.findIndex((d,i)=>i>0&&d>=target);
 if(index<1)return samples[samples.length-1];
 const fraction=(target-distances[index-1])/Math.max(.001,distances[index]-distances[index-1]),a=samples[index-1],b=samples[index];
 return {x:a.x+(b.x-a.x)*fraction,y:a.y+(b.y-a.y)*fraction};
}
function prefix(samples:Point[],progress:number){
 if(progress>=1)return samples;
 const end=along(samples,progress),result=[samples[0]];let walked=0;
 const total=samples.slice(1).reduce((n,p,i)=>n+Math.hypot(p.x-samples[i].x,p.y-samples[i].y),0);
 for(let i=1;i<samples.length;i++){walked+=Math.hypot(samples[i].x-samples[i-1].x,samples[i].y-samples[i-1].y);if(walked>=total*progress)break;result.push(samples[i]);}
 result.push(end);return result;
}
const overlaps=(a:Rect,b:Rect)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));

export function exploreMapScene(store:AdventureStore,selected:number,routeIndex:number,now:number,origin:number,scale:number,options?:ExploreMapOptions){
 const e:Element[]=[],job=store.state.expedition,area=MAPS[selected],route=EXPLORATION_ROUTES[routeIndex];
 const legacyY=(v:number)=>origin+v*scale;
 const mapTop=options?.mapTop??legacyY(job?210:207),mapBottom=options?.mapBottom??legacyY(job?592:508);
 const tabsY=options?.tabsY??origin,titleY=options?.titleY??legacyY(job?24:88),traveler=store.disciples.find(job?.ids[0]??store.state.squad[0]);
 const panel=(id:string,rect:Rect,fill:string,stroke?:string,radius=0)=>{const item:Element={id,kind:'panel',...rect,fill,stroke,radius};e.push(item);return item;};
 const text=(id:string,value:string,rect:Rect,size=24,color='#173E3B')=>{const item:Element={id,kind:'text',text:value,...rect,size:Math.max(24,size),color,align:'center',font:'roster',lineHeight:Math.max(28,size*1.12)};e.push(item);return item;};
 if(!job&&options?.showTabs!==false)EXPLORATION_DISPLAY_ORDER.slice(explorationMapPage(selected)*4,explorationMapPage(selected)*4+4).forEach((i,slot)=>{
  const m=MAPS[i],chosen=i===selected,x=28+slot*175,locked=!!traveler&&!!store.explorationRequirement(i,traveler.id);
  const tab=panel('map-'+i,{x,y:tabsY,w:169,h:76},chosen?'#24544CF5':'#F8F3E5EB','#B8A16A',4);tab.action='map:'+i;tab.points=[.06,0,.94,0,1,.16,1,.84,.94,1,.06,1,0,.84,0,.16];tab.strokeWidth=2;
  text('map-name-'+i,m.name,{x:x+3,y:tabsY+6,w:163,h:30},25,chosen?'#F7E7B8':'#23483F');
  text('map-realm-'+i,locked?'需'+m.realm:m.realm,{x:x+3,y:tabsY+39,w:163,h:28},24,chosen?'#E8D49E':'#62776B');
 });
 if(options?.showTitle!==false){
  const title=text('explore-landscape-title',area.name,{x:38,y:titleY,w:job?480:625,h:78},64);title.font='brush';title.align='left';
  const subtitle=text('explore-landscape-subtitle',job?`${route.name} · ${route.nodes}处机缘`:area.subtitle,{x:46,y:titleY+80,w:530,h:34},26);subtitle.align='left';
 }
 const terrain=TERRAIN[selected].map(([x,y])=>({x,y}));
 const project=(p:Point):Point=>options?.backgroundRect?projectExploreTerrain(p,options.backgroundRect,options.backgroundCrop,options.backgroundFit):
  {x:p.x*750,y:mapTop+(p.y-.22)/.50*(mapBottom-mapTop)};
 const knots=terrain.map(project),indices=ROUTE_NODES[routeIndex],points=indices.map(i=>knots[TERRAIN_NODE_INDICES[i]]);
 const journeyPoints=[knots[0],...points];
 const curves=indices.map((node,segment)=>{
  const start=segment?TERRAIN_NODE_INDICES[indices[segment-1]]:0,end=TERRAIN_NODE_INDICES[node],samples:Point[]=[];
  for(let leg=start;leg<end;leg++)for(let step=0;step<CURVE_STEPS;step++)samples.push(curveAt(knots,leg,step/CURVE_STEPS));
  samples.push(knots[end]);return samples;
 });
 const ribbon=(id:string,samples:Point[],width:number,fill:string)=>{
  if(samples.length<2)return;
  const left:Point[]=[],right:Point[]=[];
  samples.forEach((point,i)=>{
   const a=samples[Math.max(0,i-1)],b=samples[Math.min(samples.length-1,i+1)],dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)||1;
   const nx=-dy/length*width/2,ny=dx/length*width/2;
   left.push({x:point.x+nx,y:point.y+ny});right.push({x:point.x-nx,y:point.y-ny});
  });
  const vertices=[...left,...right.reverse()],x=Math.min(...vertices.map(p=>p.x)),y=Math.min(...vertices.map(p=>p.y));
  const w=Math.max(.001,Math.max(...vertices.map(p=>p.x))-x),h=Math.max(.001,Math.max(...vertices.map(p=>p.y))-y);
  e.push({id,kind:'panel',x,y,w,h,fill,points:vertices.flatMap(point=>[(point.x-x)/w,(point.y-y)/h])});
 };
 curves.forEach((samples,segment)=>{
  const event=job?.events[segment],previousAt=segment?job?.events[segment-1]?.at:job?.startedAt;
  const progress=event&&previousAt!==undefined?clamp((now-previousAt)/Math.max(1,event.at-previousAt)):0;
  ribbon('explore-path-halo-'+segment,samples,15,'#F9E4A526');
  ribbon('explore-path-glow-'+segment,samples,7,'#FFE8A84D');
  ribbon('explore-path-'+segment,samples,2.6,job?'#E8D8A3A6':'#D7BA75E6');
  if(progress>0){const lit=prefix(samples,progress);ribbon('explore-path-lit-glow-'+segment,lit,8,'#FFE4A16B');ribbon('explore-path-lit-'+segment,lit,3,'#FFF9DA');}
 });
 const labels:Rect[]=[];
 points.forEach((point,i)=>{
  const visited=!!job&&!!job.events[i]&&job.events[i].at<=now,final=i===points.length-1;
  const preferred=LABEL_SIDES[selected][indices[i]],w=exploreNodeName(selected,routeIndex,i).length>2?110:92,h=37;
  const candidates=[{x:point.x+(preferred>0?18:-w-18),y:point.y+4,w,h},{x:point.x+(preferred>0?-w-18:18),y:point.y+4,w,h},{x:point.x-w/2,y:point.y+23,w,h},{x:point.x-w/2,y:point.y-62,w,h}].map(r=>({...r,x:bound(r.x,18,732-w),y:bound(r.y,mapTop,mapBottom-h)}));
  candidates.sort((a,b)=>labels.reduce((n,r)=>n+overlaps(a,{x:r.x-7,y:r.y-7,w:r.w+14,h:r.h+14}),0)-labels.reduce((n,r)=>n+overlaps(b,{x:r.x-7,y:r.y-7,w:r.w+14,h:r.h+14}),0));
  const caption=candidates[0];labels.push(caption);
  if(final)panel('explore-node-destination-'+i,{x:point.x-23,y:point.y-23,w:46,h:46},'#E9F8D425','#D7C48788',23).strokeWidth=2;
  panel('explore-node-seal-'+i,{x:point.x-13,y:point.y-13,w:26,h:26},'#F7E5AE','#9F7B39',13).strokeWidth=2;
  panel('explore-node-jewel-'+i,{x:point.x-8,y:point.y-8,w:16,h:16},visited?'#F7F2D4':'#3A8B77','#FFF3BF',8).strokeWidth=1.4;
  const label=panel('explore-node-'+i,caption,visited?'#FFF4D9F7':'#FCF5E3EE','#BDA16A',9);label.points=[0,.26,.06,.19,.09,.04,.2,0,.8,0,.91,.04,.94,.19,1,.26,.97,.5,1,.74,.94,.81,.91,.96,.8,1,.2,1,.09,.96,.06,.81,0,.74,.03,.5];label.strokeWidth=1.6;
  panel('explore-node-rule-'+i,{x:caption.x+14,y:caption.y+4,w:caption.w-28,h:1},'#D7C28D80');
  text('explore-node-caption-'+i,exploreNodeName(selected,routeIndex,i),{x:caption.x+5,y:caption.y+1,w:caption.w-10,h:35},24);
 });
 if(job){
  // Keep the companion anchored; route lighting and the letter carry travel progress.
  const point=journeyPoints[0];
  e.push({id:'explore-disciple-foot-shadow',kind:'panel',x:point.x-34,y:point.y-3,w:68,h:15,fill:'#16483C38',radius:8});
  e.push({id:'explore-disciple-foot-light',kind:'panel',x:point.x-25,y:point.y-6,w:50,h:12,fill:'#FFF5C67D',stroke:'#F8D987',strokeWidth:1.2,radius:6});
  const portrait=traveler?discipleArt(traveler).replace('disciplePortrait','explorePortrait') as Element['image']:'explorePortrait1' as Element['image'];
  e.push({id:'explore-disciple-marker',kind:'image',image:portrait,x:point.x-35,y:point.y-116,w:70,h:122,fit:'contain'});
  if(options?.showLocation!==false){
   const visited=job.events.filter(event=>event.at<=now).length;
   const status=now>=job.endsAt?'此行已毕 · 静候归宗':visited?`已行至${exploreNodeName(selected,routeIndex,visited-1)}`:'初入山河 · 云路徐行';
   const progress=job.events.length<route.nodes&&visited===job.events.length?'前路已封 · 正在归宗':`${visited} / ${route.nodes} 处机缘`;
   const w=244,h=74,candidates=[{x:point.x+48,y:point.y-98,w,h},{x:point.x-w-48,y:point.y-98,w,h},{x:point.x+45,y:point.y+24,w,h},{x:point.x-w-45,y:point.y+24,w,h}].map(r=>({...r,x:bound(r.x,22,728-w),y:bound(r.y,mapTop+6,mapBottom-h)}));
   candidates.sort((a,b)=>labels.reduce((n,r)=>n+overlaps(a,r),0)-labels.reduce((n,r)=>n+overlaps(b,r),0));
   const local=candidates[0],tag=panel('explore-location-wash',local,'#1A5149E8','#CEB677',15);tag.strokeWidth=1.5;
   text('explore-location',status,{x:local.x+7,y:local.y+5,w:w-14,h:32},24,'#FFF4D5');
   text('explore-location-progress',progress,{x:local.x+5,y:local.y+38,w:w-10,h:29},24,'#D8E8CE');
  }
 }
 return {elements:e,points:journeyPoints};
}

export interface ExploreSwitch {at:number;from:number;to:number;kind:'map'|'route'}
export const EXPLORE_SWITCH_MS=720;
export function animateExploreMap(items:Element[],change:ExploreSwitch|null,now:number){
 if(!change||now-change.at>=EXPLORE_SWITCH_MS)return;
 const art=items.find(e=>e.id==='world-map-art');if(!art)return;
 if(change.kind==='map'){
  // The projection stays stable: the scenery fades, while its terrain never slides
  // away from the live path and labels during rapid destination changes.
  art.camera=undefined;
  if(now-change.at<480)for(const layer of items.filter(item=>['world-map-fill','world-map-art','world-map-foreground'].includes(item.id))){
   const previous:Element={...layer,id:layer===art?'explore-map-outgoing':'explore-map-outgoing-'+layer.id,image:REGION_ART[change.from],camera:undefined,transition:{at:change.at,duration:480,exit:true}};
   items.splice(items.indexOf(layer)+1,0,previous);
  }
 }
 for(const item of items){
  if(item.id.startsWith('explore-node-')||item.id.startsWith('explore-path-')){
   const index=Number(item.id.match(/-(\d+)$/)?.[1]??0);
   item.transition={at:change.at+Math.min(index,6)*28,duration:380,fade:true};
  }else if(change.kind==='map'&&/^explore-landscape-(title|subtitle)$/.test(item.id))item.transition={at:change.at+100,duration:380,fade:true};
 }
}
