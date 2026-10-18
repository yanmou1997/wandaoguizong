import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController';export * from './assets/scripts/progression/RealmData';export * from './assets/scripts/ui/ExploreMap';`,resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false});
const {HomeController,cultivationFromLevel,exploreMapScene,projectExploreTerrain,EXPLORE_SCENE_CROP}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const h=new HomeController(1624,185,65);h.adventure.state.squad=['d1'];h.adventure.state.training.d1=cultivationFromLevel(16);
const at=1800000000000;
const render=(map,route,now=at,height=700)=>{
 const mapTop=450,mapBottom=mapTop+height;
 return exploreMapScene(h.adventure,map,route,now,0,.2,{mapTop,mapBottom,titleY:220,tabsY:120,showTitle:false,showTabs:false,backgroundRect:{x:0,y:mapTop-60,w:750,h:height+120},backgroundCrop:EXPLORE_SCENE_CROP});
};
for(let map=0;map<4;map++)for(let route=0;route<3;route++){
 const scene=render(map,route),labels=scene.elements.filter(e=>/^explore-node-\d+$/.test(e.id));
 assert.equal(labels.length,[3,5,7][route]);
 assert.ok(!scene.elements.some(e=>e.id==='explore-landscape-title'||e.id.startsWith('map-')));
 for(const label of labels){assert.ok(label.w<=110);assert.ok(label.y>=450&&label.y+label.h<=1150);assert.ok(label.x>=0&&label.x+label.w<=750);}
 for(const caption of scene.elements.filter(e=>e.id.startsWith('explore-node-caption-')))assert.equal(caption.size,24);
 const first=scene.elements.find(e=>e.id==='explore-node-seal-0'),anchor=projectExploreTerrain([{x:.19,y:.633},{x:.21,y:.610},{x:.16,y:.640},{x:.17,y:.635}][map],{x:0,y:390,w:750,h:820});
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
console.log('PASS terrain-anchored paths: four backgrounds, three routes, readable labels, static companion, live progress, cover projection and curtailed event timing.');
