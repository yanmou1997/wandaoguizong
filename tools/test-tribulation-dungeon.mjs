import {build} from 'esbuild';
import assert from 'node:assert/strict';

const out=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController';export * from './assets/scripts/rogue/PathRun';export * from './assets/scripts/rogue/PathCombatView';export * from './assets/scripts/rogue/DungeonConfig';export * from './assets/scripts/progression/RealmData';`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const {HomeController,PathRun,combatWorld,combatHud,DUNGEONS,DUNGEON_IDS,cultivationFromLevel}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const memory=new Map(),home=new HomeController(1334,56,32,{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)}),id=home.disciples.state.disciples[0].id,store=home.rogue.store,cfg=DUNGEONS.tribulation;
assert.equal(DUNGEON_IDS[6],'tribulation');assert.equal(cfg.realm,'tribulation');assert.equal(cfg.duration,400);assert.equal(cfg.bossAt,305);
assert.equal(store.start(id,[],'tribulation').result.ok,false);
home.adventure.state.training[id]=cultivationFromLevel(19);
assert.ok(store.start(id,[],'tribulation').result.ok);const crystals=home.adventure.alchemy.state.materials.spirit_crystal;
assert.ok(store.settle(true,0,[],store.state.pending.id).ok);assert.equal(home.adventure.alchemy.state.materials.spirit_crystal,crystals+24);
const base=store.snapshot(id);
for(const path of ['剑修','儒修']){
 const run=new PathRun({...base,path},[],17,()=>.5,'tribulation');run.attackClock=Infinity;run.invulnerable=Infinity;
 let recovery=-1,arrival=-1,peak=0;
 for(let frame=0;frame<9000&&run.time<cfg.bossAt+1;frame++){
  while(run.choices.length)run.choose(0);run.update(.05);
  const living=run.enemies.items.filter(e=>e.active&&e.hp>0);peak=Math.max(peak,living.length);
  if(run.recoveryStarted&&recovery<0)recovery=run.time;if(run.boss&&arrival<0)arrival=run.time;
  if(frame%10===0)for(const enemy of living)if(enemy.kind!=='boss')run.damage(enemy,1e8,'sword');
 }
 assert.ok(Math.abs(recovery-290)<.06,`${path} recovery ${recovery}`);
 assert.ok(Math.abs(arrival-305)<.06,`${path} boss ${arrival}`);
 assert.equal(run.beastTideSpawned[0],50);assert.equal(run.eliteWaveSpawned,true);assert.ok(peak<=40,`${path} peak ${peak}`);
}
const make=skill=>{const run=new PathRun(base,[],21,()=>.5,'tribulation');run.time=cfg.bossAt;run.bossSpawned=true;run.attackClock=Infinity;run.invulnerable=Infinity;run.tribulationNextRift=Infinity;const boss=run.spawn('boss',0);boss.bornAt=0;boss.bossSkill=skill;boss.bossCooldown=0;run.update(.05);while(run.choices.length)run.choose(0);return {run,boss};};
{
 const {run,boss}=make(0),view=combatWorld(run,1334);assert.equal(view.find(e=>e.id==='arena').image,'thunderAbyssArena');assert.equal(view.find(e=>e.id==='mob-'+boss.id).image,'heavenlyThunderKun');assert.ok(view.some(e=>e.id.startsWith('tribulation-vortex-outer-')));assert.ok(combatHud(run,1334,56).find(e=>e.id==='boss-name').text.includes('九幽天劫鲲'));assert.equal(new Set(view.map(e=>e.id)).size,view.length);
 const vortex=run.effects.items.find(e=>e.active&&e.kind==='tribulation-vortex-warning');vortex.ttl=.01;run.update(.05);while(run.choices.length)run.choose(0);assert.ok(run.effects.items.some(e=>e.active&&e.kind==='tribulation-vortex'));
 run.damage(boss,boss.maxHp*.45*(100+boss.defense)/100,'sword');assert.equal(boss.phaseShown,true);
 boss.phasePause=0;run.damage(boss,boss.maxHp*.4*(100+boss.defense)/100,'sword');run.update(.05);while(run.choices.length)run.choose(0);assert.equal(run.tribulationFinalShown,true);
 run.damage(boss,1e9,'sword');assert.equal(run.status,'win');
}
{
 const {run,boss}=make(1);assert.ok(run.tribulationSafeUntil>run.time);const mark=run.effects.items.find(e=>e.active&&e.kind==='tribulation-thunder-warning');assert.ok(mark);assert.ok(combatWorld(run,1334).some(e=>e.id.startsWith('tribulation-thunder-ground-')));assert.ok(combatWorld(run,1334).some(e=>e.id==='tribulation-platform-safe-label'));
 run.invulnerable=0;run.x=run.tribulationPlatforms[run.tribulationSafeIndex].x;run.y=run.tribulationPlatforms[run.tribulationSafeIndex].y;mark.x=run.x;mark.y=run.y;mark.ttl=.01;boss.bossCooldown=100;const hp=run.hp;run.update(.05);assert.equal(run.hp,hp,'safe platform must block targeted thunder');
}
{
 const {run}=make(2);assert.equal(run.effects.items.filter(e=>e.active&&e.kind==='tribulation-wave-warning').length,3);assert.ok(combatWorld(run,1334).some(e=>e.id.startsWith('tribulation-lane-')));
}
console.log('PASS seventh dungeon: realm gate, shortened two-career timeline, reward, three boss attacks, 60/30% phases, safe platform, art and victory.');
