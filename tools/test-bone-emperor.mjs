import {build} from 'esbuild';
import assert from 'node:assert/strict';

const out=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController';export * from './assets/scripts/rogue/PathRun';export * from './assets/scripts/rogue/PathCombatView';export * from './assets/scripts/rogue/DungeonConfig';export * from './assets/scripts/progression/RealmData';`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const {HomeController,PathRun,combatWorld,combatHud,DUNGEONS,boneCollapseHit,cultivationFromLevel}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const memory=new Map(),home=new HomeController(1334,56,32,{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)}),id=home.disciples.state.disciples[0].id,store=home.rogue.store,cfg=DUNGEONS.spirit_transformation;
assert.equal(cfg.realm,'spirit_transformation');assert.equal(cfg.duration,300);assert.equal(cfg.bossAt,230);assert.equal(cfg.bossTimeoutAt,300);
assert.equal(store.start(id,[],'spirit_transformation').result.ok,false,'realm gate');
home.adventure.state.training[id]=cultivationFromLevel(13);
assert.ok(store.start(id,[],'spirit_transformation').result.ok);assert.ok(store.settle(true,0,[],store.state.pending.id).ok);assert.equal(store.state.clearedDungeons.spirit_transformation,1);
const base=store.snapshot(id);
const mobs=new PathRun(base,[],2,()=>.5,'spirit_transformation'),hound=mobs.spawn('wolf',0),guard=mobs.spawn('elite',Math.PI);
hound.x=mobs.x+100;hound.y=mobs.y+100;guard.x=mobs.x-100;guard.y=mobs.y+120;
const mobView=combatWorld(mobs,1334);assert.equal(mobView.find(e=>e.id==='mob-'+hound.id).image,'lavaHound');assert.equal(mobView.find(e=>e.id==='mob-'+guard.id).image,'infernalGuard');
const create=skill=>{const run=new PathRun(base,[],1,()=>.5,'spirit_transformation');run.time=cfg.bossAt;run.bossSpawned=true;run.attackClock=Infinity;run.invulnerable=Infinity;const boss=run.spawn('boss',0);boss.bornAt=0;boss.bossSkill=skill;boss.bossCooldown=0;run.update(.05);return {run,boss};};
for(const [skill,kind] of ['bone-spike-warning','bone-lantern-warning','bone-collapse-warning'].entries()){
 const {run,boss}=create(skill);assert.ok(run.effects.items.some(f=>f.active&&f.kind===kind),`${kind} missing`);
 const world=combatWorld(run,1334);assert.equal(world.find(e=>e.id==='arena').image,'chixiaCavern');assert.equal(world.find(e=>e.id==='mob-'+boss.id).image,'boneEmperor');assert.equal(new Set(world.map(e=>e.id)).size,world.length,'duplicate render ids');
 assert.ok(world.some(e=>e.id.startsWith(skill===0?'bone-spike-mark-':skill===1?'bone-lantern-warning-':'bone-collapse-sector-')),'warning must be visible');
 assert.equal(combatHud(run,1334,56).find(e=>e.id==='boss-name').text.includes('焚狱骨皇'),true);
 if(skill===1){for(let i=0;i<30;i++){while(run.choices.length)run.choose(0);run.update(.05);} assert.equal(run.boneLanterns.length,3);assert.ok(combatWorld(run,1334).some(e=>e.id==='bone-lantern-beam-0'));}
 if(skill===2){const warning=run.effects.items.find(e=>e.active&&e.kind===kind),a=Math.atan2(warning.ty-warning.y,warning.tx-warning.x);assert.equal(boneCollapseHit(warning.x+180*Math.cos(a),warning.y+180*Math.sin(a),warning.x,warning.y,warning.radius,a),false);assert.equal(boneCollapseHit(warning.x-180*Math.cos(a),warning.y-180*Math.sin(a),warning.x,warning.y,warning.radius,a),true);assert.equal(boneCollapseHit(warning.x,warning.y,warning.x,warning.y,warning.radius,a),false);}
}
const {run,boss}=create(1);run.damage(boss,boss.hp*.8,'sword');assert.equal(boss.phaseShown,true);assert.equal(run.boneLanterns.length,0);assert.equal(run.effects.items.some(e=>e.active&&e.kind==='bone-lantern-warning'),false);run.damage(boss,1e8,'sword');assert.equal(run.status,'win');
console.log('PASS fifth dungeon: realm gate, rewards and timeline, three visible boss warnings, lantern beams, collapse safe wedge and phase cleanup.');
