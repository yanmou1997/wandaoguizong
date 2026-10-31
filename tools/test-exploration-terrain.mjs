import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController';export * from './assets/scripts/progression/RealmData';export * from './assets/scripts/ui/ExploreMap';`,resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false});
const {HomeController,cultivationFromLevel,exploreMapScene,projectExploreTerrain,EXPLORE_SCENE_CROP}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const close=(actual,expected,message)=>assert.ok(Math.abs(actual-expected)<1e-7,`${message}: expected ${expected}, received ${actual}`);
const closePoint=(actual,expected,message)=>{close(actual.x,expected.x,message+' x');close(actual.y,expected.y,message+' y');};

// Fixed numeric examples make the projection test independent of the production formula.
// A non-square viewport and an offset crop catch accidental cover fitting or ignored origins.
const viewport={x:37,y:91,w:800,h:240},crop={x:.125,y:.25,w:.5,h:.5};
for(const [point,expected] of [
 [{x:.125,y:.25},{x:37,y:91}],
 [{x:.625,y:.25},{x:837,y:91}],
 [{x:.125,y:.75},{x:37,y:331}],
 [{x:.625,y:.75},{x:837,y:331}],
 [{x:.375,y:.5},{x:437,y:211}],
 [{x:.25,y:.625},{x:237,y:271}],
])closePoint(projectExploreTerrain(point,viewport,crop,'stretch'),expected,'stretch maps cropped art to the full viewport');
closePoint(projectExploreTerrain({x:.19,y:.633},{x:0,y:390,w:750,h:820},undefined,'stretch'),{x:142.5,y:1095.5416666666667},'stretch uses the default scenic crop');

// Painted landmark coordinates are source-art fixtures, independent of the layout and projector.
const paintedNodes=[
 [[.19,.633],[.295,.546],[.45,.453],[.49,.493],[.61,.395],[.625,.346],[.814,.280]],
 [[.21,.610],[.415,.511],[.546,.492],[.73,.456],[.675,.403],[.75,.362],[.72,.280]],
 [[.16,.640],[.18,.603],[.34,.570],[.5,.503],[.71,.493],[.60,.415],[.81,.280]],
 [[.17,.635],[.25,.565],[.38,.520],[.47,.477],[.64,.467],[.57,.359],[.84,.280]],
 [[.43,.635],[.48,.58],[.55,.525],[.68,.465],[.60,.415],[.66,.35],[.74,.28]],
 [[.36,.625],[.44,.57],[.62,.52],[.66,.465],[.52,.415],[.51,.345],[.55,.28]],
 [[.45,.625],[.60,.57],[.69,.515],[.61,.465],[.53,.415],[.50,.35],[.52,.28]],
 [[.39,.625],[.51,.575],[.58,.52],[.63,.465],[.52,.415],[.50,.35],[.52,.28]],
];
const paintedStarts=[[.30,.640],[.13,.640],[.23,.640],[.285,.640],[.51,.675],[.39,.675],[.42,.675],[.38,.675]];
const routeNodes=[[0,3,6],[0,1,3,5,6],[0,1,2,3,4,5,6]];
// Recover a ribbon's centreline endpoints from its paired left/right vertices.
function pathEndpoint(path,end){
 const count=path.points.length/2,first=end?count/2-1:0,second=count-1-first;
 return {x:path.x+(path.points[first*2]+path.points[second*2])*path.w/2,y:path.y+(path.points[first*2+1]+path.points[second*2+1])*path.h/2};
}
for(const height of [1200,1334,1624,1800]){
 const data=new Map(),planning=new HomeController(height,185,65,{getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)});
 planning.screen='exploration';planning.adventure.state.squad=['d1'];planning.adventure.state.training.d1=cultivationFromLevel(22);
 for(let map=0;map<8;map++)for(let route=0;route<3;route++){
  planning.exploreMap=map;planning.adventure.exploreRoute=route;
  const items=planning.layout(),item=id=>{const result=items.find(e=>e.id===id);assert.ok(result,id+' exists');return result;};
  const layers=['world-map-fill','world-map-art','world-map-foreground'].map(item),art=layers[1],context=`${height}px map ${map} route ${route}`;
  for(const layer of layers){assert.equal(layer.fit,'stretch',context+': all painting slices stretch');assert.equal(layer.image,art.image);}
  close(layers[0].y,0,context+': painting begins at canvas top');
  close(layers[2].y+layers[2].h,height,context+': painting ends at canvas bottom');
  for(let i=1;i<layers.length;i++){
   close(layers[i-1].y+layers[i-1].h,layers[i].y,context+': destination slices meet without gaps');
   close(layers[i-1].crop.y+layers[i-1].crop.h,layers[i].crop.y,context+': source slices meet without gaps');
  }
  // Derive expected coordinates from the actual displayed art; do not call the projector under test.
  const expected=([x,y])=>({x:art.x+(x-art.crop.x)*art.w/art.crop.w,y:art.y+(y-art.crop.y)*art.h/art.crop.h});
  let previous=expected(paintedStarts[map]);
  routeNodes[route].forEach((node,index)=>{
   const anchor=expected(paintedNodes[map][node]),seal=item('explore-node-seal-'+index),path=item('explore-path-'+index);
   closePoint({x:seal.x+seal.w/2,y:seal.y+seal.h/2},anchor,context+': landmark '+node+' matches painted terrain');
   closePoint(pathEndpoint(path,false),previous,context+': path '+index+' begins at the previous anchor');
   closePoint(pathEndpoint(path,true),anchor,context+': path '+index+' ends at its landmark');
   previous=anchor;
  });
 }
}
const h=new HomeController(1624,185,65);h.adventure.state.squad=['d1'];h.adventure.state.training.d1=cultivationFromLevel(22);
let at=1800000000000;
const render=(map,route,now=at,height=700)=>{
 const mapTop=450,mapBottom=mapTop+height;
 return exploreMapScene(h.adventure,map,route,now,0,.2,{mapTop,mapBottom,titleY:220,tabsY:120,showTitle:false,showTabs:false,backgroundRect:{x:0,y:mapTop-60,w:750,h:height+120},backgroundCrop:EXPLORE_SCENE_CROP});
};
for(let map=0;map<8;map++)for(let route=0;route<3;route++){
 at+=30*60*1000;
 const scene=render(map,route),labels=scene.elements.filter(e=>/^explore-node-\d+$/.test(e.id));
 assert.equal(labels.length,[3,5,7][route]);
 assert.ok(!scene.elements.some(e=>e.id==='explore-landscape-title'||e.id.startsWith('map-')));
 for(const label of labels){assert.ok(label.w<=110);assert.ok(label.y>=450&&label.y+label.h<=1150);assert.ok(label.x>=0&&label.x+label.w<=750);}
 for(const caption of scene.elements.filter(e=>e.id.startsWith('explore-node-caption-')))assert.equal(caption.size,24);
 const first=scene.elements.find(e=>e.id==='explore-node-seal-0'),anchor=projectExploreTerrain({x:paintedNodes[map][0][0],y:paintedNodes[map][0][1]},{x:0,y:390,w:750,h:820});
 assert.ok(Math.abs(first.x+13-anchor.x)<.001&&Math.abs(first.y+13-anchor.y)<.001,'node uses exact source-art cover transform');
 const trail=scene.elements.find(e=>e.id==='explore-path-1');assert.ok(trail.points.length>120,'skipping stops retains the terrain bends');
 h.adventure.state.expedition=null;h.adventure.startExplore(map,at,route);const job=h.adventure.state.expedition;assert.ok(job);
 const during=render(map,route,at+100),marker=during.elements.find(e=>e.id==='explore-disciple-marker');
 assert.match(marker.image,/^explorePortrait\d+$/);assert.equal(marker.clipShape,undefined);assert.equal(marker.h,122);
 assert.ok(!during.elements.some(e=>e.id==='explore-disciple-ring'));
 const companion=scene=>scene.elements.filter(e=>e.id.startsWith('explore-disciple-'));
 const fixedCompanion=companion(during);
 for(const item of fixedCompanion){assert.equal(item.motion,undefined,'companion has no renderer animation');assert.equal(item.journey,undefined,'companion has no sampled journey');}
 for(const now of [at,job.events[0].at,Math.floor((at+job.endsAt)/2),job.endsAt+1])assert.deepEqual(companion(render(map,route,now)),fixedCompanion,'companion stays anchored throughout the trip');
 const ending=render(map,route,job.endsAt+1),endMarker=ending.elements.find(e=>e.id==='explore-disciple-marker');
 assert.ok(Math.abs(endMarker.x+35-ending.points[0].x)<.001&&Math.abs(endMarker.y+116-ending.points[0].y)<.001,'traveller remains at the painted starting anchor');
 assert.match(ending.elements.find(e=>e.id==='explore-location').text,/此行已毕/);
 assert.equal(ending.elements.find(e=>e.id==='explore-location-progress').text,`${job.events.length} / ${[3,5,7][route]} 处机缘`);
 job.events=job.events.slice(0,1);const short=render(map,route,job.endsAt-1),shortMarker=short.elements.find(e=>e.id==='explore-disciple-marker');
 assert.deepEqual(shortMarker,marker,'curtailed trips do not move the companion');
 assert.match(short.elements.find(e=>e.id==='explore-location-progress').text,/前路已封/);
 assert.match(short.elements.find(e=>e.id==='explore-location').text,/已行至/);
 h.adventure.state.expedition=null;
}
console.log('PASS terrain-anchored paths: eight backgrounds, three routes, four preparation sizes, exact stretch projection, seamless painting slices, path endpoints, readable labels, static companion, live progress, cover projection and curtailed event timing.');
