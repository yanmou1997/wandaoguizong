import {build} from 'esbuild';
import assert from 'node:assert/strict';

const out=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController';export * from './assets/scripts/rogue/PathRun';export * from './assets/scripts/rogue/PathCombatView';export * from './assets/scripts/rogue/DungeonConfig';export * from './assets/scripts/progression/RealmData';`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const {HomeController,PathRun,combatWorld,combatHud,DUNGEONS,cultivationFromLevel}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const memory=new Map(),home=new HomeController(1334,56,32,{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)}),id=home.disciples.state.disciples[0].id,store=home.rogue.store,cfg=DUNGEONS.integration;
assert.equal(cfg.realm,'integration');assert.equal(cfg.duration,325);assert.equal(cfg.bossAt,245);assert.equal(cfg.bossTimeoutAt,325);
assert.equal(store.start(id,[],'integration').result.ok,false,'sixth dungeon requires integration realm');
home.adventure.state.training[id]=cultivationFromLevel(16);
assert.ok(store.start(id,[],'integration').result.ok);assert.ok(store.settle(true,0,[],store.state.pending.id).ok);assert.equal(store.state.clearedDungeons.integration,1);
const base=store.snapshot(id);
for(const path of ['剑修','儒修']){
 const run=new PathRun({...base,path},[],17,()=>.5,'integration');run.attackClock=Infinity;run.invulnerable=Infinity;
 let recoveryAt=-1,bossAt=-1,peak=0;
 for(let frame=0;frame<8000&&run.time<cfg.bossAt+1;frame++){
  while(run.choices.length)run.choose(0);
  run.update(.05);
  const living=run.enemies.items.filter(e=>e.active&&e.hp>0);
  peak=Math.max(peak,living.length);
  if(run.recoveryStarted&&recoveryAt<0){recoveryAt=run.time;assert.ok(run.pickups.items.some(p=>p.active&&!p.natural&&p.healRatio===.3));}
  if(run.boss&&bossAt<0)bossAt=run.time;
  if(frame%10===0)for(const enemy of living)if(enemy.kind!=='boss')run.damage(enemy,1e8,'sword');
 }
 assert.ok(Math.abs(recoveryAt-230)<.06,`${path}: recovery at ${recoveryAt}`);
 assert.ok(Math.abs(bossAt-245)<.06,`${path}: boss at ${bossAt}`);
 assert.equal(run.beastTideSpawned[0],46);
 assert.equal(run.eliteWaveSpawned,true);
 assert.ok(peak<=40,`${path}: ${peak} enemies`);
}
{const run=new PathRun(base,[],9,()=>.5,'integration'),hound=run.spawn('wolf',0),guard=run.spawn('elite',Math.PI);hound.x=run.x+100;hound.y=run.y+100;guard.x=run.x-100;guard.y=run.y+100;const world=combatWorld(run,1334);assert.equal(world.find(e=>e.id==='mob-'+hound.id).image,'voidHound');assert.equal(world.find(e=>e.id==='mob-'+guard.id).image,'astralSentinel');}
const make=skill=>{const run=new PathRun(base,[],21,()=>.5,'integration');run.time=cfg.bossAt;run.bossSpawned=true;run.attackClock=Infinity;run.invulnerable=Infinity;const boss=run.spawn('boss',0);boss.bornAt=0;boss.bossSkill=skill;boss.bossCooldown=0;run.update(.05);while(run.choices.length)run.choose(0);return {run,boss};};
{
 const {run,boss}=make(0),warning=run.effects.items.find(f=>f.active&&f.kind==='ancient-pillar-warning');assert.ok(warning);
 const world=combatWorld(run,1334);assert.equal(world.find(e=>e.id==='arena').image,'ninefoldArena');assert.equal(world.find(e=>e.id==='mob-'+boss.id).image,'tianshuGolem');assert.ok(world.some(e=>e.id.startsWith('ancient-strike-ground-')));assert.ok(combatHud(run,1334,56).find(e=>e.id==='boss-name').text.includes('天枢镇界傀'));assert.equal(new Set(world.map(e=>e.id)).size,world.length);
 warning.x=run.ancientPillars[0].x;warning.y=run.ancientPillars[0].y;for(let i=0;i<30;i++){run.update(.05);while(run.choices.length)run.choose(0);}assert.ok(run.ancientPillars[0].brokenUntil>run.time);assert.ok(run.ancientExposedUntil>run.time);
 const hp=boss.hp;run.damage(boss,100,'sword');assert.ok(hp-boss.hp>100,'exposed core multiplies damage');
}
{
 const {run}=make(1);assert.ok(run.ancientCurseUntil>run.time);assert.ok(combatWorld(run,1334).some(e=>e.id==='ancient-cleanse-eye'));
 run.x=run.ancientCleanse.x;run.y=run.ancientCleanse.y;run.update(.05);assert.equal(run.ancientCurseUntil,0);assert.ok(run.ancientBuffUntil>run.time);assert.ok(run.attack>base.attack);
}
{
 const {run,boss}=make(2),challenge=run.ancientChallenge;assert.equal(challenge.points.length,3);assert.ok(combatWorld(run,1334).some(e=>e.id==='ancient-safe-platform'));
 for(const point of challenge.points.slice(0,2)){run.x=point.x;run.y=point.y;run.update(.05);while(run.choices.length)run.choose(0);}assert.equal(run.ancientChallenge,null);assert.ok(run.ancientExposedUntil>run.time);
 run.damage(boss,boss.maxHp*.55,'sword');assert.equal(boss.phaseShown,true);assert.equal(run.ancientChallenge,null);run.damage(boss,1e9,'sword');assert.equal(run.status,'win');
}
console.log('PASS sixth dungeon: integration gate, two career timelines, boss art, pillar counter, curse cleanse, timed array challenge, exposed core and phase victory.');
