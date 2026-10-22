import {build} from 'esbuild';
import assert from 'node:assert/strict';

const bundle=await build({stdin:{contents:`export * from './assets/scripts/rogue/PathRun';export * from './assets/scripts/rogue/DungeonConfig';export * from './assets/scripts/rogue/MoonFoxCombat';`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const {PathRun,DUNGEONS,DUNGEON_IDS,dungeonBeastTides,dungeonUnlocked,MOON_FOX,inMoonSweep}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const snapshot={discipleId:'moon-test',name:'试炼弟子',path:'剑修',majorRealm:'nascent_soul',stage:'early',talent:50,maxHp:1900,attack:190,defense:80,moveSpeed:190,artifactId:null,artifactQuality:null,traitId:'steady',permanentAttackBonus:0,permanentHpBonus:0,luck:0,damageTaken:1,rareDrop:0};
const cfg=DUNGEONS.nascent_soul;
assert.equal(DUNGEON_IDS[3],'nascent_soul');
assert.equal(dungeonUnlocked('golden_core','nascent_soul'),false);
assert.equal(dungeonUnlocked('nascent_soul','nascent_soul'),true);
assert.deepEqual([cfg.duration,cfg.bossWarningAt,cfg.bossAt,cfg.bossTimeoutAt],[320,255,260,320]);
assert.deepEqual(dungeonBeastTides(cfg).map(t=>[t.start,t.end]),[[65,90],[150,185],[220,245]]);
assert.deepEqual([cfg.eliteWave.warningAt,cfg.eliteWave.start,cfg.eliteWave.end],[215,220,245]);
assert.equal(cfg.beastTide,cfg.beastTides[0]);

// Exercise the real update path over both complete pre-boss timelines. Kills only
// free capacity; attacks and damage are tested separately with exact geometry.
for(const path of ['剑修','儒修']){
 const run=new PathRun({...snapshot,path},[],1,()=>.5,'nascent_soul');
 run.invulnerable=Infinity;run.attackClock=Infinity;
 let bossAt=-1,restAt=-1,peak=0,emptyFor=0,longestEmpty=0,normalAtStart=new Set(),spirits=new Set(),mixed=new Set();
 for(let frame=0;frame<7000&&run.time<261;frame++){
  if(run.choices.length)run.choose(0);
  run.update(.05);
  const living=run.enemies.items.filter(e=>e.active&&e.hp>0);peak=Math.max(peak,living.length);
  const warning=dungeonBeastTides(cfg).some(t=>run.time>=t.warningAt&&run.time<t.start)||run.time>=cfg.eliteWave.warningAt&&run.time<cfg.eliteWave.start;
  if(run.time>=3&&run.time<cfg.recoveryWindow.start&&!warning&&living.length===0){emptyFor+=.05;longestEmpty=Math.max(longestEmpty,emptyFor);}else emptyFor=0;
  for(const e of living){if(run.time<35)normalAtStart.add(e.kind);if(run.time>36&&run.time<60)spirits.add(e.kind);if(run.time>91&&run.time<125)mixed.add(e.kind);}
  if(run.recoveryStarted&&restAt<0){restAt=run.time;assert.equal(living.length,0);assert.ok(run.pickups.items.some(p=>p.active&&!p.natural&&p.healRatio===.3));}
  if(run.recoveryActive)assert.equal(living.length,0,'recovery must remain free of enemies');
  if(run.boss&&bossAt<0)bossAt=run.time;
  if(frame%10===0)for(const e of living)if(e.kind!=='boss')run.damage(e,1e7,'sword');
 }
 assert.deepEqual([...normalAtStart],['wolf']);assert.deepEqual([...spirits],['archer']);assert.deepEqual([...mixed].sort(),['archer','wolf']);
 assert.ok(Math.abs(restAt-245)<.06);assert.ok(Math.abs(bossAt-260)<.06);
 assert.deepEqual(run.beastTideSpawned,[34,44,36]);assert.equal(run.beastSpawned,114);assert.deepEqual(run.beastTideWarnings,[true,true,true]);
 assert.equal(run.eliteWaveSpawned,true);assert.equal(run.eliteWaveDefeated,2);assert.ok(longestEmpty<4.1,`empty arena for ${longestEmpty.toFixed(2)}s`);
 assert.equal(run.eliteCount,1);assert.ok(peak<=40);assert.equal(run.enemies.items.filter(e=>e.active&&e.kind==='clone').length,0);
}

function arena(phase=1){
 const run=new PathRun(snapshot,[],2,()=>.5,'nascent_soul');
 run.time=261;run.level=50;run.attackClock=Infinity;run.bossSpawned=true;run.bossWarning=true;run.recoveryStarted=true;run.eliteCount=1;run.beastTideWarnings.push(true,true,true);run.eliteWaveWarning=true;run.eliteWaveSpawned=true;run.eliteWaveDefeated=2;
 const boss=run.spawn('boss',0);boss.x=1000;boss.y=1100;boss.bornAt=0;boss.phaseShown=phase===2;boss.hp=phase===2?boss.maxHp*.4:boss.maxHp;
 run.x=1100;run.y=1100;
 return {run,boss,tick(seconds){for(let n=0;n<Math.round(seconds*100);n++)run.update(.01);}};
}
for(const phase of [1,2]){
 const {run,boss,tick}=arena(phase);boss.bossSkill=0;run.beginMoonFoxCast(boss);
 assert.equal(run.moonFoxCast.telegraph,.6);assert.equal(run.moonBlades.length,phase===1?2:3);
 const hp=run.hp;run.x=run.moonBlades[0].x;run.y=run.moonBlades[0].y;tick(.55);assert.equal(run.hp,hp,'telegraph dealt damage');
 run.x=run.y=500;tick(.1);assert.ok(run.moonBlades.slice(0,2).every(b=>!b.telegraph));
 if(phase===2){assert.equal(run.moonBlades[2].telegraph,true);tick(.16);assert.equal(run.moonBlades[2].telegraph,false);}
 tick(1.25);assert.ok(run.moonBlades.some(b=>b.returning),'crescents never returned');
 const returning=run.moonBlades[0],distance=Math.hypot(returning.x-boss.x,returning.y-boss.y);tick(.2);assert.ok(Math.hypot(returning.x-boss.x,returning.y-boss.y)<distance);
 tick(1.2);assert.equal(run.moonFoxCast,null);assert.equal(run.moonBlades.length,0);
}

const sector={x:1000,y:1100,angle:0,radius:190,arc:140*Math.PI/180};
assert.equal(inMoonSweep(1150,1100,sector),true);assert.equal(inMoonSweep(850,1100,sector),false);assert.equal(inMoonSweep(1300,1100,sector),false);
for(const phase of [1,2]){
 const {run,boss,tick}=arena(phase);boss.bossSkill=1;run.beginMoonFoxCast(boss);const hp=run.hp;
 tick(.74);assert.equal(run.hp,hp);tick(.02);assert.ok(run.hp<hp);assert.equal(run.moonFoxCast.sweepIndex,1);
 const afterFirst=run.hp;tick(.25);assert.equal(run.hp,afterFirst,'one tail sweep hit repeatedly');
 if(phase===2){tick(.1);assert.ok(run.hp<afterFirst,'bloodmoon second sweep missing');assert.equal(run.moonFoxCast.sweepIndex,2);}else assert.equal(run.moonFoxCast,null);
}

let normalOrbit;
for(const phase of [1,2]){
 const {run,boss,tick}=arena(phase);boss.bossSkill=2;run.beginMoonFoxCast(boss);
 const cast=run.moonFoxCast,active=cast.duration-cast.telegraph;
 assert.equal(cast.telegraph,.8);assert.equal(run.moonBlades.length,4);assert.ok(active>=3&&active<=3.5);
 if(phase===1)normalOrbit={arc:cast.arc,speed:cast.arc/active};else{assert.ok(Math.abs(cast.arc-normalOrbit.arc-Math.PI/6)<1e-9);assert.ok(Math.abs(cast.arc/active/normalOrbit.speed-1.15)<1e-9);}
 run.x=boss.x;run.y=boss.y;tick(.81);assert.equal(run.hp,run.maxHp,'orbit centre is a real safe area');
 const gap=cast.angle+Math.PI/4;run.x=cast.x+Math.cos(gap)*180;run.y=cast.y+Math.sin(gap)*180;tick(.01);assert.equal(run.hp,run.maxHp,'gap between blades dealt damage');
 // Hold simulation at one blade to isolate its cooldown from global i-frames.
 const blade=run.moonBlades[0];run.x=blade.x;run.y=blade.y;run.stepMoonFox(boss,0);const first=run.hp;assert.ok(first<run.maxHp);
 run.invulnerable=0;run.time+=.1;run.x=blade.x;run.y=blade.y;run.stepMoonFox(boss,0);assert.equal(run.hp,first);
 run.time+=.66;run.x=blade.x;run.y=blade.y;run.stepMoonFox(boss,0);assert.ok(run.hp<first,'per-blade cooldown never reopened');
}

const transition=arena();transition.boss.bossSkill=2;transition.run.beginMoonFoxCast(transition.boss);
transition.run.damage(transition.boss,transition.boss.maxHp*.8,'sword');assert.equal(transition.boss.phaseShown,true);assert.equal(transition.run.moonFoxCast,null);assert.equal(transition.run.moonBlades.length,0);
assert.equal(transition.run.effects.items.filter(f=>f.active&&f.kind==='moon-phase').length,1);assert.equal(transition.run.cloneTriggered,false);
transition.run.damage(transition.boss,1,'sword');assert.equal(transition.run.effects.items.filter(f=>f.active&&f.kind==='moon-phase').length,1,'bloodmoon transition repeated');
transition.run.damage(transition.boss,1e7,'sword');assert.equal(transition.run.status,'win');assert.equal(transition.run.moonBlades.length,0);
const timeout=arena();timeout.run.time=319.999;timeout.run.bullet('sword',timeout.boss.x,timeout.boss.y,0,1e7);timeout.tick(.01);assert.equal(timeout.run.status,'lose');assert.ok(timeout.boss.hp>0,'damage after the deadline overwrote the timeout');
console.log('PASS nascent soul: both career timelines, three tides including elite wave, no long empty arena, recovery, 60s boss timer, boomerang return/delay, 140° sweeps, four real orbit gaps/cooldowns, bloodmoon once, victory cleanup.');
