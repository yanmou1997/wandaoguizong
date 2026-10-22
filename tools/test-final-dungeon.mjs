import {build} from 'esbuild';
import assert from 'node:assert/strict';

const out=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController';export * from './assets/scripts/rogue/PathRun';export * from './assets/scripts/rogue/PathCombatView';export * from './assets/scripts/rogue/DungeonConfig';export * from './assets/scripts/rogue/FinalDungeon';export * from './assets/scripts/progression/RealmData';`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const {HomeController,PathRun,combatWorld,combatHud,DUNGEONS,DUNGEON_IDS,FINAL_ARENA,finalRadius,wheelHit,gatePosition,corruptionSafe,cultivationFromLevel}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const memory=new Map(),home=new HomeController(1334,56,32,{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)}),id=home.disciples.state.disciples[0].id,store=home.rogue.store,cfg=DUNGEONS.mahayana;
assert.equal(DUNGEON_IDS.at(-1),'mahayana');assert.equal(cfg.realm,'mahayana');assert.equal(cfg.duration,435);assert.equal(cfg.bossAt,315);
assert.equal(store.start(id,[],'mahayana').result.ok,false);
home.adventure.state.training[id]=cultivationFromLevel(22);
assert.ok(store.start(id,[],'mahayana').result.ok);const crystals=home.adventure.alchemy.state.materials.spirit_crystal;
assert.ok(store.settle(true,0,[],store.state.pending.id).ok);assert.equal(home.adventure.alchemy.state.materials.spirit_crystal,crystals+28);
const base=store.snapshot(id);
{
 const run=new PathRun(base,[],16,()=>.5,'mahayana');run.level=7;run.attackClock=Infinity;run.invulnerable=Infinity;let recovery=-1,arrival=-1;
 for(let frame=0;frame<9000&&run.time<cfg.bossAt+1;frame++){run.update(.05);if(run.recoveryStarted&&recovery<0)recovery=run.time;if(run.boss&&arrival<0)arrival=run.time;if(frame%10===0)for(const enemy of run.enemies.items)if(enemy.active&&enemy.hp>0&&enemy.kind!=='boss')run.damage(enemy,1e8,'sword');}
 assert.ok(Math.abs(recovery-300)<.06);assert.ok(Math.abs(arrival-315)<.06);assert.equal(run.beastTideSpawned[0],54);assert.equal(run.eliteWaveSpawned,true);
}
const make=skill=>{const run=new PathRun(base,[],17,()=>.5,'mahayana');run.level=7;run.time=cfg.bossAt+1;run.bossSpawned=true;run.bossIntro=0;run.attackClock=Infinity;run.finalNextCastAt=run.time;const boss=run.spawn('boss',0);boss.bornAt=0;boss.bossSkill=skill;boss.bossCooldown=0;run.update(.05);return {run,boss,cast:run.finalCast};};
{
 const {run,boss,cast}=make(0);assert.equal(cast?.kind,'wheel');assert.ok(finalRadius(run.x,run.y)<FINAL_ARENA.radius);
 const view=combatWorld(run,1334),hud=combatHud(run,1334,56);assert.equal(view.find(e=>e.id==='arena')?.image,'guixuGateArena');assert.equal(view.find(e=>e.id==='mob-'+boss.id)?.image,'formlessLord');assert.ok(view.some(e=>e.id==='final-reverse-gate'));assert.ok(hud.find(e=>e.id==='boss-name')?.text.includes('无相天君'));assert.equal(new Set(view.map(e=>e.id)).size,view.length);
 run.bossIntro=.5;assert.equal(combatHud(run,1334,56).find(e=>e.id==='intro-name')?.text,'无 相 天 君');run.bossIntro=0;
 run.x=FINAL_ARENA.x+500;run.y=FINAL_ARENA.y;run.update(.05);assert.ok(finalRadius(run.x,run.y)<=FINAL_ARENA.playerRadius);assert.equal(wheelHit(cast,cast.startedAt+2,FINAL_ARENA.x+Math.cos(cast.angle)*500,FINAL_ARENA.y+Math.sin(cast.angle)*500),true);
 const before= boss.attack;run.damage(boss,boss.maxHp*.52*(100+boss.defense)/100,'sword');assert.equal(boss.phaseShown,true);assert.equal(boss.attack,before*2);assert.equal(run.finalCast,null);assert.equal(combatWorld(run,1334).find(e=>e.id==='mob-'+boss.id)?.image,'formlessLordRage');
 const hp=boss.hp;run.damage(boss,1000,'sword');assert.equal(hp-boss.hp,Math.round(1000*100/(100+boss.defense)*.5));run.damage(boss,1e9,'sword');assert.equal(run.status,'win');assert.equal(run.finalCast,null);assert.equal(combatHud(run,1334,56).find(e=>e.id==='result-title')?.text,'天 门 既 开');
}
{
 const {run,boss,cast}=make(0),gate=gatePosition(cast);run.time=cast.startedAt+2;run.x=gate.x;run.y=gate.y;
 run.setMove(Math.sin(cast.gateAngle)*cast.direction,-Math.cos(cast.gateAngle)*cast.direction);run.update(.05);
 assert.equal(run.finalCast,null);assert.ok(boss.stun>0);assert.ok(run.finalExposedUntil>run.time);
}
{
 const {run,cast}=make(1);assert.equal(cast?.kind,'rings');assert.ok(combatWorld(run,1334).some(e=>e.id==='final-ring-outer-0'));
 run.time=cast.startedAt+2.6;run.x=FINAL_ARENA.x;run.y=FINAL_ARENA.y;run.update(.05);assert.equal(cast.correct,1);
 run.time=cast.startedAt+5;run.x=FINAL_ARENA.x+450;run.y=FINAL_ARENA.y;run.update(.05);assert.equal(cast.correct,2);
}
{
 const {run,cast}=make(2);assert.equal(cast?.kind,'beats');assert.ok(combatWorld(run,1334).some(e=>e.id==='final-skill-prompt'));
 run.setMove(1,0);run.time=cast.startedAt+1.2;for(let i=0;i<3;i++)run.update(.05);assert.equal(cast.correct,1);
 run.setMove(0,0);run.time=cast.startedAt+1.85;for(let i=0;i<9;i++)run.update(.05);assert.equal(cast.middleCorrect,true);
 run.setMove(1,0);run.time=cast.startedAt+3.2;for(let i=0;i<3;i++)run.update(.05);assert.equal(cast.correct,3);
}
{
 const {run,cast}=make(3);assert.equal(cast?.kind,'corruption');assert.equal(cast.safe.length,2);assert.ok(combatWorld(run,1334).some(e=>e.id==='final-safe-zone-0'));
 run.x=cast.safe[0].x;run.y=cast.safe[0].y;run.time=cast.startedAt+2.8;const safeHp=run.hp;run.update(.05);assert.equal(run.hp,safeHp);assert.equal(corruptionSafe(cast,run.x,run.y),true);
 run.x=FINAL_ARENA.x;run.y=FINAL_ARENA.y;run.time+=.5;run.update(.05);assert.ok(run.hp<safeHp,'corruption must deal periodic damage outside safe circles');
 run.invulnerable=0;const boss=run.boss;boss.phaseShown=true;const before=run.hp;run.time+=.5;run.update(.05);assert.ok(Math.abs((before-run.hp)-run.maxHp*.06)<2,'rage doubles corruption damage');
}
console.log('PASS final dungeon: unlock, reward, art, wheel, rings, beats, corruption, rage multipliers and cleanup.');
