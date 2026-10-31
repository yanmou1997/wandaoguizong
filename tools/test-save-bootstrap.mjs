import {build} from 'esbuild';
import assert from 'node:assert/strict';

const bundle=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController';export * from './assets/scripts/progression/WorldStorage';`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const {HomeController,WorldStorage,WORLD_KEY}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const coreKeys=['qingyun.sect.v1','qingyun.alchemy.v1','qingyun.adventure.v1'];
const core=home=>JSON.stringify([home.disciples.state,home.alchemy.state,home.adventure.state]);
const open=storage=>new HomeController(1334,56,32,storage);
const healthy=home=>{assert.equal(home.disciples.notice,'');assert.equal(home.alchemy.notice,'');assert.equal(home.adventure.notice,'');};
function disk(entries=[]){
 const data=new Map(entries);
 return {data,fail:false,failAt:0,writes:0,successfulWrites:0,getItem:key=>data.get(key)??null,setItem(key,value){
  this.writes++;
  if(this.fail||this.writes===this.failAt)throw Error('Injected storage failure');
  // Every successful root write must be reloadable, even when it only changes a UI preference.
  if(key===WORLD_KEY){const saved=JSON.parse(value);for(const name of coreKeys)assert.equal(typeof saved.values[name],'string',`missing ${name}`);}
  data.set(key,value);this.successfulWrites++;
 }};
}

// Guard the storage boundary itself: a caller cannot persist only one key as a world.
{
 const storage=disk(),world=new WorldStorage(storage);
 assert.throws(()=>world.setItem('qingyun.ui.test.v1','{}'),/尚未就绪/);
 assert.throws(()=>world.transaction(()=>world.setItem(coreKeys[0],'{}')),/尚未就绪/);
 assert.equal(storage.writes,0);
 assert.equal(world.getItem(coreKeys[0]),null,'the rejected transaction leaves no partial state');
}

// One transient failure on a fresh game's first save is retried with all core data intact.
{
 const storage=disk();storage.failAt=1;
 const home=open(storage);healthy(home);
 assert.ok(storage.successfulWrites>0,'startup preferences retry after the transient failure');
 const saved=JSON.parse(storage.getItem(WORLD_KEY));
 assert.ok(saved.values['qingyun.ui.firstLoop.v1']);
 assert.ok(saved.values['qingyun.ui.playerGuide.v1']);
 const expected=core(home),restored=open(storage);healthy(restored);
 assert.equal(core(restored),expected);
 assert.equal(restored.tutorialStage,0);
 assert.ok(restored.disciples.recruit(0).ok,'the reloaded game remains writable');
}

// A continuing outage writes nothing; retrying a preference must not commit failed recruitment/alchemy.
{
 const storage=disk();storage.fail=true;
 const home=open(storage),expected=core(home);
 assert.equal(storage.getItem(WORLD_KEY),null);
 assert.equal(home.disciples.recruit(0,'bootstrap:failed-recruit').ok,false);
 assert.equal(home.alchemy.start('qi',home.disciples.find('d2'),1_000_000,1,'bootstrap:failed-brew').ok,false);
 assert.equal(core(home),expected);
 assert.equal(storage.getItem(WORLD_KEY),null);
 storage.fail=false;
 home.activate('route:2');
 assert.ok(storage.getItem(WORLD_KEY),'preference save retries the prepared initial snapshot');
 const restored=open(storage);healthy(restored);
 assert.equal(core(restored),expected,'failed resource changes are not part of the retry baseline');
 assert.equal(restored.adventure.exploreRoute,2);
 assert.ok(restored.disciples.recruit(0,'bootstrap:failed-recruit').ok,'the failed action ID was not committed');
}

// Legacy split-key saves retain disciples, materials, training and the running trip on a failed merge.
{
 const source=disk(),fixture=open(source);
 assert.ok(fixture.adventure.run(()=>{fixture.disciples.state.tokens=3;fixture.disciples.find('d1').name='迁移弟子';fixture.alchemy.state.stones=123456;fixture.alchemy.state.herbs=91;return 'fixture';}).ok);
 assert.ok(fixture.adventure.train('d1',false).ok);
 assert.ok(fixture.adventure.setTeamMember('squad',0,'d1').ok);
 assert.ok(fixture.adventure.startExplore(0,Date.now(),0).ok);
 const expected=core(fixture),values=JSON.parse(source.getItem(WORLD_KEY)).values;
 const entries=coreKeys.map(key=>[key,values[key]]),legacy=disk(entries);legacy.failAt=1;
 const migrated=open(legacy);healthy(migrated);
 assert.equal(core(migrated),expected);
 assert.ok(legacy.getItem(WORLD_KEY),'restored exploration selection retries the merge');
 for(const [key,value] of entries)assert.equal(legacy.getItem(key),value,'legacy records remain byte-for-byte intact');
 const restored=open(legacy);healthy(restored);assert.equal(core(restored),expected);
}

// An already complete root stays intact when its startup write fails, then accepts a normal retry.
{
 const storage=disk(),first=open(storage);
 assert.ok(first.adventure.train('d1',false).ok);
 const saved=storage.getItem(WORLD_KEY),expected=core(first);
 storage.failAt=storage.writes+1;
 const resumed=open(storage);healthy(resumed);
 assert.equal(storage.getItem(WORLD_KEY),saved);
 assert.equal(core(resumed),expected);
 assert.ok(resumed.disciples.toggleLock('d2').ok);
 const restored=open(storage);healthy(restored);assert.equal(core(restored),core(resumed));
}

// Corrupt/unknown/incomplete roots are preserved and cannot be replaced with startup defaults.
for(const raw of ['{broken',JSON.stringify({version:99,values:{}}),JSON.stringify({version:3,values:{'qingyun.ui.playerGuide.v1':'{}'}})]){
 const storage=disk([[WORLD_KEY,raw]]),home=open(storage),world=new WorldStorage(storage);
 assert.ok(home.disciples.notice);assert.ok(home.alchemy.notice);assert.ok(home.adventure.notice);
 assert.equal(home.disciples.recruit(0).ok,false);
 assert.throws(()=>world.prepareInitialSnapshot(Object.fromEntries(coreKeys.map(key=>[key,'{}']))),/不可写/);
 assert.throws(()=>world.setItem('qingyun.ui.test.v1','{}'),/损坏存档/);
 assert.equal(storage.getItem(WORLD_KEY),raw);
 assert.equal(storage.writes,0);
}

// A tab whose initial save failed must still refuse to overwrite a game created by another tab.
{
 const storage=disk();storage.fail=true;
 const stale=open(storage),before=core(stale);storage.fail=false;
 const current=open(storage);assert.ok(current.adventure.train('d1',false).ok);
 const latest=storage.getItem(WORLD_KEY);
 stale.activate('route:2');
 assert.equal(stale.disciples.recruit(0).ok,false);
 assert.equal(stale.adventure.train('d1',false).ok,false);
 assert.equal(core(stale),before);
 assert.equal(storage.getItem(WORLD_KEY),latest);
 const alsoStale=open(storage),writer=open(storage);
 assert.ok(writer.disciples.toggleLock('d2').ok);
 const updated=storage.getItem(WORLD_KEY);
 assert.equal(alsoStale.disciples.recruit(0).ok,false);
 assert.equal(storage.getItem(WORLD_KEY),updated);
}

console.log('PASS save bootstrap: transient and sustained failures, safe preference retry, failed-action rollback, legacy merge, existing saves, corruption preservation and stale-window protection.');
