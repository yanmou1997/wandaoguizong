import assert from 'node:assert/strict';
import {build} from 'esbuild';

const bundle=await build({stdin:{contents:"export * from './assets/scripts/home/HomeController';export * from './assets/scripts/rogue/PathRun';export * from './assets/scripts/rogue/PathCombatView';export * from './assets/scripts/rogue/CombatFrameCache';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',tsconfig:'tsconfig.check.json'});
const {HomeController,PathRun,combatWorld,CombatFrameCache}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const data=new Map(),home=new HomeController(1334,56,32,{getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)});
function make(dungeon='qi_refining'){
 const run=new PathRun(home.rogue.store.snapshot('d1'),[],1,()=>.5,dungeon);
 run.invulnerable=1e6;run.spawnStep=()=>{};run.attackClock=1e6;
 return run;
}
const cache=new CombatFrameCache();let run=make(),height=1334,assetVersion=0,joystick=null,generated=0,drawn=0,lastElements;
const render=()=>{generated++;lastElements=combatWorld(run,height);drawn++;};
const refresh=()=>cache.update(run,height,assetVersion,joystick,render);
assert.equal(refresh(),true);assert.ok(lastElements.length>0);
run.update(.05);assert.equal(refresh(),true,'active simulation draws the new frame');

// Pausing freezes real world geometry; repeated frames must call neither the
// generator nor renderer, while resuming restarts normal simulation drawing.
home.rogue.run=run;home.rogue.action('rogue:pause');assert.equal(refresh(),true);
let before=generated,world=JSON.stringify(lastElements);
for(let i=0;i<600;i++){run.update(1/60);assert.equal(refresh(),false);}
assert.equal(generated,before);assert.equal(drawn,before);assert.equal(JSON.stringify(combatWorld(run,height)),world);
home.rogue.action('rogue:pause');assert.equal(refresh(),true,'resume state changes invalidate even before a simulation tick');
run.update(.05);assert.equal(refresh(),true);

// Trigger actual upgrade choices, then select a real upgrade without advancing
// revision. The new route/level effect still needs one fresh world frame.
run.xp=run.xpNeeded;run.update(.05);assert.ok(run.choices.length);assert.equal(refresh(),true);
before=generated;
for(let i=0;i<600;i++){run.update(1/60);assert.equal(refresh(),false);}
assert.equal(generated,before);const choiceRevision=run.revision;
assert.ok(run.choose(0));assert.equal(run.revision,choiceRevision);assert.equal(refresh(),true);
run.update(.05);assert.equal(refresh(),true);

// Finish through the controller's normal exit confirmation; a result screen
// retains its world without allocating and redrawing it beneath the HUD.
home.rogue.action('rogue:pause');refresh();home.rogue.action('rogue:exit');home.rogue.action('rogue:exit');
assert.equal(run.status,'lose');assert.equal(refresh(),true);before=generated;
for(let i=0;i<600;i++){run.update(1/60);assert.equal(refresh(),false);}
assert.equal(generated,before);

// Frozen views still respond to viewport/resources and every visible joystick
// change, including mutation of the same input object and its removal.
height=1688;assert.equal(refresh(),true);assert.equal(refresh(),false);
assetVersion++;assert.equal(refresh(),true);assert.equal(refresh(),false);
joystick={x:140,y:1000,dx:0,dy:0};assert.equal(refresh(),true);assert.equal(refresh(),false);
for(const field of ['x','y','dx','dy']){joystick[field]++;assert.equal(refresh(),true,field+' mutation invalidates');assert.equal(refresh(),false);}
joystick={...joystick};assert.equal(refresh(),false,'equivalent joystick object does not redraw');
joystick=null;assert.equal(refresh(),true,'removing the joystick clears its existing drawing');assert.equal(refresh(),false);

// New runs can share both their numeric run ID and revision; object identity
// must invalidate a world left over from a previous run.
run=make();refresh();const original=run;
run=make();assert.equal(run.id,original.id);assert.equal(run.revision,original.revision);assert.equal(refresh(),true);
before=generated;assert.equal(cache.update(null,height,assetVersion,null,render),false);assert.equal(generated,before);
assert.equal(refresh(),true,'empty-run reset releases the previous identity');cache.reset();assert.equal(refresh(),true);

// Final-dungeon pause intentionally removes the current hazard without ticking
// the simulation. This transition must not leave its old visual cached.
run=make('mahayana');home.rogue.run=run;run.beginFinalSkill('corruption');refresh();
const revision=run.revision;assert.ok(run.finalCast);home.rogue.action('rogue:pause');assert.equal(run.finalCast,null);
assert.equal(run.revision,revision);assert.equal(refresh(),true,'pause-cleared final hazard redraws');assert.equal(refresh(),false);

// Failed draws cannot make the cache suppress a necessary retry.
assetVersion++;assert.throws(()=>cache.update(run,height,assetVersion,null,()=>{throw new Error('draw failed');}),/draw failed/);
assert.equal(refresh(),true);assert.equal(generated,drawn);
console.log('PASS combat frame cache: 1800 frozen real-run frames skip generation/draw; pause/resume, choices, result, new run, resize, assets, mutable/removable joystick, final hazard cleanup and draw retry.');
