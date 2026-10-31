import assert from 'node:assert/strict';
import {build} from 'esbuild';

const bundle=await build({stdin:{contents:"export * from './assets/scripts/home/HomeController';export * from './assets/scripts/rogue/PathRun';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',tsconfig:'tsconfig.check.json'});
const {HomeController,PathRun}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const data=new Map(),home=new HomeController(1334,56,32,{getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)});
function make(path='剑修',artifactId){
 const disciple=home.disciples.state.disciples.find(d=>d.path===path);
 const run=new PathRun({...home.rogue.store.snapshot(disciple.id),attack:100,artifactId,artifactQuality:'红'},[],1,()=>.5);
 // Isolate each real combat interaction from unrelated timed waves/auto attacks.
 run.spawnStep=()=>{};run.attackClock=1e6;run.level=7;run.invulnerable=1e6;
 return run;
}
function advance(run,seconds){for(let i=0;i<Math.round(seconds/.05);i++)run.update(.05);}
function spawnAt(run,x,y,hp){const enemy=run.spawn('wolf',0);assert.ok(enemy);Object.assign(enemy,{x,y,speed:0});if(hp!==undefined)enemy.hp=enemy.maxHp=hp;return enemy;}

// Actual red heavenly-book cast: its first seal kills, the death animation
// finishes, and a new enemy reuses the slot before the last seal resolves.
{
 const run=make('儒修','scholar_heavenly_book'),victim=spawnAt(run,1415,1100),slot=victim.id,spawnId=victim.spawnId;
 assert.ok(run.useArtifact());advance(run,.75);
 assert.ok(run.bookMarked.has(spawnId),'first seal marked the original enemy');
 assert.equal(victim.active,false,'death animation released the pooled slot');
 const replacement=spawnAt(run,1900,1900),hp=replacement.hp;
 assert.equal(replacement,victim,'reuse the existing pooled object');assert.equal(replacement.id,slot);
 assert.notEqual(replacement.spawnId,spawnId,'new occupants have a distinct combat identity');
 advance(run,1);
 assert.equal(replacement.hp,hp,'last seal must not damage an unmarked replacement outside every seal');
 assert.equal(run.bookMarked.has(spawnId),false,'retired marks do not accumulate');
}
// A still-living marked enemy keeps its legitimate final follow-up damage.
{
 const run=make('儒修','scholar_heavenly_book'),enemy=spawnAt(run,1415,1100,10000);
 assert.ok(run.useArtifact());advance(run,.35);
 assert.ok(run.bookMarked.has(enemy.spawnId));Object.assign(enemy,{x:1900,y:1900,knockX:0,knockY:0});
 const hp=enemy.hp;advance(run,1.4);
 assert.equal(hp-enemy.hp,162,'a surviving marked enemy still receives the final seal follow-up');
}
// A piercing projectile hits each life once, including a new life in a slot
// it already hit; previous hits still count for the projectile's own lifetime.
{
 const run=make(),enemy=spawnAt(run,1200,1100,10000),spawnId=enemy.spawnId;
 const bullet=run.bullet('sword',1200,1100,0,100,{vx:0,vy:0,pierce:4});assert.ok(bullet);
 advance(run,.05);const hp=enemy.hp;assert.ok(hp<10000);
 advance(run,.1);assert.equal(enemy.hp,hp,'the same projectile cannot hit the same living enemy twice');
 run.damage(enemy,1e6,'sword');advance(run,.4);assert.equal(enemy.active,false);
 const replacement=spawnAt(run,1200,1100),freshHp=replacement.hp;assert.equal(replacement,enemy);
 advance(run,.05);assert.ok(replacement.hp<freshHp,'a replacement can be hit by a surviving projectile');
 assert.equal(bullet.hit.size,2);assert.ok(bullet.hit.has(spawnId)&&bullet.hit.has(replacement.spawnId));
}
// Ring-sword immunity belongs to one life; it must not block a replacement
// during the tail of the original 0.4-second hit cooldown.
{
 const run=make();run.routeLevels['sword-orbit']=1;run.time=1;
 const enemy=spawnAt(run,run.x+83,run.y,10000);run.updateOrbit(0);const hp=enemy.hp;
 run.updateOrbit(0);assert.equal(enemy.hp,hp,'the original per-enemy hit cooldown remains intact');
 run.damage(enemy,1e6,'sword');run.time+=.31;run.enemyStep(.31);assert.equal(enemy.active,false);
 const replacement=spawnAt(run,run.x+83,run.y),freshHp=replacement.hp;assert.equal(replacement,enemy);
 run.updateOrbit(0);assert.ok(replacement.hp<freshHp,'new enemy must not inherit old ring-sword immunity');
}
// Locked artifact swords fall back to their normal acquisition radius when
// the original target dies; a faraway replacement is not the locked target.
{
 const run=make('剑修','sword_qingming_sword_box'),target=spawnAt(run,1415,1100,10000);
 assert.ok(run.useArtifact());const bullet=run.bullets.items.find(b=>b.active),locked=target.spawnId;
 assert.equal(bullet.targetSpawnId,locked);
 run.damage(target,1e6,'sword');run.enemyStep(.31);assert.equal(target.active,false);
 const replacement=spawnAt(run,1900,1900);assert.equal(replacement,target);
 Object.assign(bullet,{x:run.x,y:run.y,vx:480,vy:0});run.updateSwordBullets(.01);
 assert.equal(bullet.vx,480);assert.equal(bullet.vy,0,'no homing toward the faraway replacement');
 const nearby=spawnAt(run,run.x,run.y+200,10000);run.updateSwordBullets(.01);
 assert.ok(bullet.vy>0,'existing nearest-target fallback remains functional');assert.ok(nearby.active);
}
// Repeated reuse retains the fixed objects and bounds the long-lived caches.
{
 const run=make(),pool=run.enemies.items.slice();let previous;
 for(let i=0;i<1000;i++){
  const enemy=spawnAt(run,1415,1100);assert.ok(enemy.spawnId> (previous??0));previous=enemy.spawnId;
  run.orbitHits.set(enemy.spawnId,run.time+.4);run.bookMarked.add(enemy.spawnId);enemy.active=false;
  assert.ok(run.orbitHits.size<=1&&run.bookMarked.size<=1,'old-life cache entries are pruned on reuse');
 }
 assert.ok(run.enemies.items.every((enemy,index)=>enemy===pool[index]));assert.equal(run.enemies.items.length,64);
}
console.log('PASS enemy generations: actual heavenly-book death/reuse, valid follow-up, piercing hits, ring cooldowns, homing fallback, 1000 bounded pool reuses.');
