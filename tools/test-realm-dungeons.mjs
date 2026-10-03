import {build} from 'esbuild';
import assert from 'node:assert/strict';

const out=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController';export * from './assets/scripts/rogue/PathRun';export * from './assets/scripts/rogue/PathCombatView';export * from './assets/scripts/rogue/DungeonConfig';export * from './assets/scripts/progression/RealmData';`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const {HomeController,PathRun,combatWorld,progress,DUNGEONS,cultivationFromLevel}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const memory=new Map(),world={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)},home=new HomeController(1334,56,32,world);
const disciples=home.disciples.state.disciples.slice(0,3);
assert.deepEqual(disciples.map(d=>d.path),['剑修','儒修','御兽']);

for(const [id,duration,hpScale,tideTotal,bossAt] of [['qi_refining',180,1,0,150],['foundation',240,1.6,32,195],['golden_core',300,2.5,40,240]]){
 const cfg=DUNGEONS[id];assert.equal(cfg.duration,duration);assert.equal(cfg.bossAt,bossAt);assert.equal(cfg.realmHpMultiplier,hpScale);assert.equal(cfg.realmAtkMultiplier,hpScale);assert.equal(cfg.beastTide?.totalSpawnCount??0,tideTotal);
 if(id!=='qi_refining')assert.equal(cfg.bossTimeoutAt,cfg.duration);
 const snapshot=home.rogue.store.snapshot(disciples[0].id),qi=new PathRun(snapshot,[],10,()=>.5),realm=new PathRun(snapshot,[],11,()=>.5,id),qiEnemy=qi.spawn('wolf',0),realmEnemy=realm.spawn('wolf',0);assert.ok(Math.abs(realmEnemy.maxHp/qiEnemy.maxHp-hpScale)<1e-8);assert.ok(Math.abs(realmEnemy.attack/qiEnemy.attack-hpScale)<1e-8);
}
for(const dungeonId of ['foundation','golden_core'])for(const d of disciples){
 const cfg=DUNGEONS[dungeonId],base=home.rogue.store.snapshot(d.id),snapshot={...base,majorRealm:cfg.realm,maxHp:base.maxHp*cfg.realmHpMultiplier,attack:base.attack*cfg.realmAtkMultiplier};
 const run=new PathRun(snapshot,[],77,()=>.51,dungeonId);run.invulnerable=Infinity;run.attackClock=Infinity;
 const pools=['enemies','bullets','summons','effects','orbs','floats','pickups'].map(k=>[k,run[k].items.slice()]);
 let firstBoss=-1,firstEliteWave=-1,peakNormal=0,peakAll=0,peakTide=0,rendered=0;
 for(let frame=0;frame<6800&&run.status==='playing'&&run.time<cfg.bossAt+2;frame++){
  if(run.choices.length)run.choose(0);
  run.update(.05);
  const living=run.enemies.items.filter(e=>e.active&&e.hp>0);
  const normal=living.filter(e=>!['boss','clone','elite','minion'].includes(e.kind));
  peakNormal=Math.max(peakNormal,normal.length);peakAll=Math.max(peakAll,living.length);
  if(run.time>=cfg.beastTide.start&&run.time<cfg.beastTide.end)peakTide=Math.max(peakTide,living.filter(e=>e.kind!=='minion').length);
  assert.ok(normal.length<=40,`${dungeonId} normal cap`);
  assert.ok(living.length<=64,`${dungeonId} pool cap`);
  if(run.boss&&firstBoss<0)firstBoss=run.time;
  if(run.eliteWaveSpawned&&firstEliteWave<0)firstEliteWave=run.time;
  if(frame%10===0)for(const e of normal)run.damage(e,1e7,'sword');
  if(frame%80===0){const view=combatWorld(run,1334,{hideNumbers:true});assert.equal(new Set(view.map(v=>v.id)).size,view.length,`${dungeonId} duplicate draw ids`);rendered++;}
 }
 assert.ok(Math.abs(firstBoss-cfg.bossAt)<.11,`${dungeonId} boss at ${firstBoss}`);
 assert.equal(run.beastSpawned,cfg.beastTide.totalSpawnCount,`${dungeonId} beast count`);
 assert.ok(run.bossWarning&&run.beastWarning);
 assert.equal(run.eliteCount,2);
 assert.equal(run.dungeon.traps.length,dungeonId==='golden_core'?5:0);
 if(dungeonId==='golden_core'){
  assert.ok(Math.abs(firstEliteWave-205)<.11);
  assert.equal(run.eliteWaveSpawned,true);
  const boss=run.boss;
  run.damage(boss,boss.hp*.85,'sword');assert.ok(run.cloneTriggered);
  for(let i=0;i<14;i++)run.update(.05);
  const clones=run.enemies.items.filter(e=>e.active&&e.hp>0&&e.kind==='clone');assert.equal(clones.length,2);
  for(const clone of clones){assert.equal(clone.maxHp,boss.maxHp*.5);assert.equal(clone.attack,boss.attack);assert.ok(Math.hypot(clone.x-run.x,clone.y-run.y)>=105);assert.ok(run.dungeon.traps.every(t=>Math.hypot(clone.x-t.x,clone.y-t.y)>=t.radius+65));}
  assert.ok(combatWorld(run,1334).some(e=>e.id.startsWith('clone-heart-')));
  boss.hp=boss.maxHp*.8;run.damage(boss,boss.maxHp*.6,'sword');for(let i=0;i<14;i++)run.update(.05);assert.equal(run.enemies.items.filter(e=>e.active&&e.hp>0&&e.kind==='clone').length,2,'clone phase repeated');
  const kills=run.kills,orbCount=run.orbs.items.filter(o=>o.active).length;run.damage(clones[0],1e7,'sword');assert.equal(run.kills,kills);assert.equal(run.orbs.items.filter(o=>o.active).length,orbCount);
  run.damage(boss,1e7,'sword');assert.equal(run.status,'win');assert.ok(run.enemies.items.filter(e=>e.kind==='clone').every(e=>!e.active));
 }else{assert.equal(run.eliteWaveSpawned,false);assert.equal(run.cloneTriggered,false);const boss=run.boss;run.damage(boss,boss.hp*.85,'sword');for(let i=0;i<14;i++)run.update(.05);assert.equal(run.enemies.items.filter(e=>e.active&&e.kind==='clone').length,0);}
 assert.ok(peakNormal<=cfg.beastTide.maxAliveEnemies);assert.ok(peakTide<=cfg.beastTide.maxAliveEnemies);assert.ok(peakAll<=40);assert.ok(rendered>30);
 for(const [key,items] of pools)assert.ok(items.every((item,i)=>run[key].items[i]===item),`${key} replaced`);
 assert.equal(progress(run).fraction<=1,true);
}

const base=home.rogue.store.snapshot(disciples[0].id),gold=new PathRun({...base,majorRealm:'golden_core',maxHp:1250},[],5,()=>.5,'golden_core');
const rewardRun=new PathRun({...base,majorRealm:'golden_core'},[],8,()=>.5,'golden_core');rewardRun.time=204.96;rewardRun.attackClock=Infinity;rewardRun.update(.05);const elites=rewardRun.enemies.items.filter(e=>e.active&&e.waveElite);assert.equal(elites.length,2);assert.deepEqual(elites.map(e=>e.eliteRole).sort(),['melee','ranged']);assert.equal(rewardRun.enemies.items.filter(e=>e.active&&e.kind==='wolf').length,0,'normal refill during elite wave');rewardRun.damage(elites[0],1e7,'sword');assert.equal(rewardRun.orbs.items.filter(o=>o.active&&o.eliteReward).length,0);rewardRun.damage(elites[1],1e7,'sword');assert.equal(rewardRun.orbs.items.filter(o=>o.active&&o.eliteReward).length,1);assert.equal(rewardRun.pickups.items.filter(p=>p.active&&!p.natural).length,1);while(rewardRun.choices.length)rewardRun.choose(0);rewardRun.update(.05);assert.ok(rewardRun.enemies.items.some(e=>e.active&&e.hp>0&&!['elite','boss','clone','minion'].includes(e.kind)),JSON.stringify({time:rewardRun.time,defeated:rewardRun.eliteWaveDefeated,choices:rewardRun.choices.length,bossWarning:rewardRun.bossWarning,waveIndex:rewardRun.waveIndex,spawnClock:rewardRun.spawnClock,normal:rewardRun.normalSpawned}));
gold.attackClock=Infinity;gold.spawnClock=Infinity;gold.x=750;gold.y=520;gold.update(.05);assert.equal(gold.hp,gold.maxHp*.92);assert.ok(gold.trapSlow>0);assert.equal(gold.moveSpeed,base.moveSpeed*.7);const hp=gold.hp;for(let i=0;i<40;i++)gold.update(.05);assert.equal(gold.hp,hp,'trap re-triggered before cooldown');for(let i=0;i<12;i++)gold.update(.05);assert.ok(gold.hp<hp,'trap missed second touch');
const untouched=new PathRun({...base,majorRealm:'golden_core'},[],9,()=>.5,'golden_core');untouched.attackClock=Infinity;const monster=untouched.spawn('wolf',0);monster.x=750;monster.y=520;const monsterHp=monster.hp;untouched.update(.05);assert.equal(monster.hp,monsterHp,'trap damaged monster');
const phaseRun=new PathRun({...base,majorRealm:'golden_core'},[],12,()=>.5,'golden_core');phaseRun.attackClock=Infinity;const phaseBoss=phaseRun.spawn('boss',0);phaseRun.bossCharge={id:phaseBoss.id,fromX:phaseBoss.x,fromY:phaseBoss.y,toX:phaseRun.x,toY:phaseRun.y,elapsed:0,duration:.32,damage:10,hit:false};const phaseWarning=phaseRun.fx('rock-warning',phaseRun.x,phaseRun.y,60,1,10);phaseRun.damage(phaseBoss,phaseBoss.hp*.85,'sword');assert.equal(phaseRun.bossCharge,null);assert.equal(phaseWarning.active,false);assert.ok(phaseBoss.bossCooldown>=1.6);
const foundation=new PathRun({...base,majorRealm:'foundation'},[],6,()=>.5,'foundation');assert.equal(foundation.dungeon.traps.length,0);assert.equal(foundation.trapSlow,0);

const store=home.rogue.store;assert.equal(store.start(disciples[0].id,[],'foundation').result.ok,false,'locked realm entered');
home.adventure.state.training[disciples[0].id]=cultivationFromLevel(4);
assert.ok(store.start(disciples[0].id,[],'foundation').result.ok);assert.equal(store.state.pending.dungeonId,'foundation');assert.ok(store.settle(true,10,[],store.state.pending.id).ok);assert.equal(store.state.clearedDungeons.foundation,1);
assert.equal(store.start(disciples[0].id,[],'golden_core').result.ok,false,'golden unlocked early');
home.adventure.state.training[disciples[0].id]=cultivationFromLevel(7);
assert.ok(store.start(disciples[0].id,[],'golden_core').result.ok);assert.ok(store.settle(true,10,[],store.state.pending.id).ok);
assert.equal(new HomeController(1334,56,32,world).rogue.store.state.clearedDungeons.golden_core,1);
console.log('PASS realm dungeons: 3 careers × 2 full timelines, beast/elite counts, caps, pooled identity, trap cooldown/slow, clone stats/reward/dissolve, realm unlock and persistence.');
