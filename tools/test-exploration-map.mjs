import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController';export * from './assets/scripts/progression/RealmData';export * from './assets/scripts/progression/ExplorationData';export * from './assets/scripts/ui/SelectionMotion';`,resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false});
const {HomeController,cultivationFromLevel,selectionMotion,EXPLORATION_DISPLAY_ORDER}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
const game=new HomeController(1624,185,65,storage);game.screen='exploration';
const scenes=new Set(),controls=()=>game.layout().filter(e=>/^map-\d+$|^route-[0-2]$/.test(e.id)).map(e=>({id:e.id,x:e.x,y:e.y,w:e.w,h:e.h}));
const mapControls=()=>controls().filter(e=>/^map-\d+$/.test(e.id)),positions=()=>mapControls().map(({x,y,w,h})=>({x,y,w,h})),fixed=positions();
for(const map of EXPLORATION_DISPLAY_ORDER){
 game.activate('map:'+map);const items=game.layout();scenes.add(items.find(e=>e.id==='world-map-art').image);
 assert.deepEqual(positions(),fixed,'regional controls stay fixed across region and route changes');
 if(map){const art=items.find(e=>e.id==='world-map-art'),at=game.exploreSwitch.at;assert.equal(art.camera,undefined,'terrain and route must remain aligned during a switch');assert.ok(items.some(e=>e.id==='explore-map-outgoing'));
  game.tick(at+520);assert.ok(!game.layout().some(e=>e.id==='explore-map-outgoing'),'redraw after fade must not resurrect old scenery');
  game.tick(at+800);assert.equal(game.exploreSwitch,null);
 }
 for(let route=0;route<3;route++){
  game.activate('route:'+route);const layout=game.layout();assert.equal(layout.filter(e=>/^explore-node-\d+$/.test(e.id)).length,[3,5,7][route]);assert.deepEqual(positions(),fixed);
  const selectedControls=controls();assert.deepEqual(controls(),selectedControls,'repeated layout does not move the selected card');
  assert.equal(game.scrollExploration(400),false,'preparation stays fixed under a drag');assert.deepEqual(controls(),selectedControls,'drag does not move route touch targets');
 }
}
assert.equal(scenes.size,8,'eight independent regional image assets');
game.activate('map:0');assert.equal(game.layout().find(e=>e.id==='map-page-next')?.action,'map-page:1');game.activate('map-page:1');assert.equal(game.exploreMap,3);assert.deepEqual(mapControls().map(e=>e.id),['map-3','map-5','map-6','map-7']);game.activate('map-page:0');assert.equal(game.exploreMap,0);
game.activate('map:0');game.activate('map:2');game.activate('route:1');assert.equal(game.exploreMap,2);assert.equal(game.exploreSwitch.kind,'map');
const at=game.exploreSwitch.at;game.activate('map:2');game.activate('map:NaN');game.activate('route:9');assert.equal(game.exploreSwitch.at,at);
game.tick(at+800);assert.ok(!game.layout().some(e=>e.id==='explore-map-outgoing'));
const restored=new HomeController(1624,185,65,storage);assert.equal(restored.exploreMap,2);assert.equal(restored.adventure.exploreRoute,1);
game.adventure.state.training.d1=cultivationFromLevel(13);game.adventure.setTeamMember('squad',0,'d1');game.activate('explore:start');assert.ok(game.adventure.state.expedition);game.tick(Date.now()+1200);
game.activate('map:0');game.activate('route:0');assert.equal(game.exploreMap,2);assert.equal(game.adventure.exploreRoute,1);
const marker=game.layout().find(e=>e.id==='explore-disciple-marker');assert.equal(marker.motion,undefined,'traveller icon remains static');assert.equal(marker.journey,undefined,'traveller has no movement path');
for(const height of [1200,1334,1624,1800]){const h=new HomeController(height,185,65);h.screen='exploration';h.adventure.exploreRoute=2;const items=h.layout(),art=items.find(e=>e.id==='world-map-art');for(const node of items.filter(e=>/^explore-node-\d+$/.test(e.id)))assert.ok(node.x>=art.x&&node.y>=art.y&&node.x+node.w<=art.x+art.w&&node.y+node.h<=art.y+art.h,'nodes stay inside viewport');assert.equal(new Set(items.map(e=>e.id)).size,items.length);}
console.log('PASS regional scene identity, fixed controls, route nodes, camera bounds, fade cleanup, rapid/same/invalid selection, persisted choice, expedition lock and responsive map bounds.');
