import assert from 'node:assert/strict';
import {build} from 'esbuild';

const bundle=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController'; export * from './assets/scripts/progression/RealmData';`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const {HomeController,cultivationFromLevel}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const levels=[1,4,7,13];
for(let map=0;map<4;map++){
 const game=new HomeController();
 assert.equal(game.adventure.setTeamMember('squad',0,'d1').ok,true);
 if(map>0){
  game.adventure.state.training.d1=cultivationFromLevel(levels[map]-1);
  const prior=JSON.stringify(game.adventure.state);
  assert.match(game.adventure.explorationRequirement(map),/需要.*境界/);
  assert.equal(game.adventure.startExplore(map,1_000_000).ok,false);
  assert.equal(JSON.stringify(game.adventure.state),prior);
  game.screen='exploration';game.exploreMap=map;
  assert.equal(game.layout().find(e=>e.id==='explore-main')?.action,'explore:requirement');
  assert.equal(game.layout().find(e=>e.id==='explore-main-label')?.text,'境界不足');
 }
 game.adventure.state.training.d1=cultivationFromLevel(levels[map]);
 assert.equal(game.adventure.explorationRequirement(map),'');
 assert.equal(game.adventure.startExplore(map,1_000_000).ok,true);
 assert.equal(game.adventure.state.expedition.map,map);
 assert.equal(game.adventure.state.expedition.ids[0],'d1');
}
const switcher=new HomeController();
switcher.adventure.state.training.d1=cultivationFromLevel(13);
switcher.adventure.setTeamMember('squad',0,'d1');
assert.equal(switcher.adventure.explorationRequirement(3),'');
switcher.adventure.setTeamMember('squad',0,'d2');
assert.match(switcher.adventure.explorationRequirement(3),/需要化神境界/);
assert.equal(switcher.adventure.startExplore(3,1_000_000).ok,false);
console.log('PASS exploration realm: each map threshold, blocked rewards, locked UI and revalidation after switching disciples.');
