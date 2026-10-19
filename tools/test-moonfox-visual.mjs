import {build} from 'esbuild';
import assert from 'node:assert/strict';

const bundle=await build({stdin:{contents:`export * from './assets/scripts/rogue/PathRun';export * from './assets/scripts/rogue/PathCombatView';export * from './assets/scripts/rogue/MoonFoxCombat';`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const {PathRun,combatWorld,combatHud,progress,MOON_FOX,inMoonSweep}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const snapshot={discipleId:'d1',name:'试炼弟子',path:'剑修',majorRealm:'nascent_soul',stage:'early',talent:50,maxHp:1900,attack:190,defense:80,moveSpeed:190,artifactId:null,artifactQuality:null,traitId:'steady',permanentAttackBonus:0,permanentHpBonus:0,luck:0,damageTaken:1,rareDrop:0};
function make(phase=1){const run=new PathRun(snapshot,[],1,()=>.5,'nascent_soul');run.time=211;run.bossSpawned=true;run.attackClock=Infinity;run.invulnerable=Infinity;const boss=run.spawn('boss',0);boss.x=1100;boss.y=1000;boss.bornAt=0;boss.phaseShown=phase===2;boss.hp=boss.maxHp*(phase===2?.4:1);run.x=1100;run.y=1190;return {run,boss};}
function draw(run,height=1334){const before=JSON.stringify(run),view=combatWorld(run,height);assert.equal(JSON.stringify(run),before,'drawing mutated the fight');assert.equal(new Set(view.map(e=>e.id)).size,view.length,'duplicate draw ids');for(const e of view)assert.ok([e.x,e.y,e.w,e.h,e.opacity??1,...(e.points??[])].every(Number.isFinite),e.id+' invalid geometry');return view;}
function polygonContains(item,x,y){const points=item.points;let inside=false;for(let i=0,j=points.length-2;i<points.length;j=i,i+=2){const ax=item.x+points[i]*item.w,ay=item.y+points[i+1]*item.h,bx=item.x+points[j]*item.w,by=item.y+points[j+1]*item.h;if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;}return inside;}

for(const phase of [1,2]){
 const {run,boss}=make(phase),view=draw(run),sprite=view.find(e=>e.id==='mob-'+boss.id);
 assert.equal(sprite.image,'moonFoxAtlas');assert.deepEqual(sprite.crop,{x:phase===2?.5:0,y:0,w:.5,h:1});
 assert.ok(!view.some(e=>e.id==='mob-'+boss.id&&e.image==='enemyAtlas'),'fox inherited the old wolf art');
 assert.ok(combatHud(run,1334,56).find(e=>e.id==='boss-name').text.includes(phase===2?'血月':'幽月狐君'));
 for(const skill of [0,2]){
  boss.bossSkill=skill;run.beginMoonFoxCast(boss);
  for(const dt of [0,.65,.2,.5]){
   if(dt)run.stepMoonFox(boss,dt);
   const picture=draw(run),arena=picture.find(e=>e.id==='arena'),blades=run.moonBlades.filter(b=>b.active),crescents=picture.filter(e=>e.id.startsWith('moon-blade-')&&e.id.endsWith('-crescent'));
   assert.equal(crescents.length,blades.length,'tell creates extra blades or drops real blades');
   for(const blade of blades){const visible=picture.find(e=>e.id===`moon-blade-${blade.id}-crescent`);assert.ok(Math.abs(visible.x+visible.w/2-blade.x-arena.x)<1e-8);assert.ok(Math.abs(visible.y+visible.h/2-blade.y-arena.y)<1e-8);assert.ok(visible.opacity>0);}
   if(skill===2){assert.equal(blades.length,4);const cast=run.moonFoxCast;for(let i=0;i<4;i++){const a=cast.angle+(i+.5)*Math.PI/2,x=cast.x+Math.cos(a)*cast.radius,y=cast.y+Math.sin(a)*cast.radius;assert.ok(blades.every(b=>Math.hypot(b.x-x,b.y-y)>b.radius+MOON_FOX.playerRadius),'visual gap has a hidden collider');}}
  }
 }
}

// Sweep fills the same aimed 140-degree sector used by collision, at arbitrary headings.
for(const angle of [0,1.2,-2.4]){
 const {run,boss}=make(2);run.x=boss.x+Math.cos(angle)*130;run.y=boss.y+Math.sin(angle)*130;boss.bossSkill=1;run.beginMoonFoxCast(boss);
 const cast=run.moonFoxCast,view=draw(run),warning=view.find(e=>e.id==='moon-tail-warning'),arena=view.find(e=>e.id==='arena');
 for(const offset of [-80,-60,0,60,80])for(const radius of [40,140,180,220]){const a=angle+offset*Math.PI/180,x=cast.x+Math.cos(a)*radius,y=cast.y+Math.sin(a)*radius;assert.equal(polygonContains(warning,x+arena.x,y+arena.y),inMoonSweep(x,y,cast,0),'warning/collision sector mismatch');}
 run.stepMoonFox(boss,.8);assert.ok(draw(run).some(e=>e.id==='moon-tail-sweep-edge'));
 run.stepMoonFox(boss,.22);assert.ok(!draw(run).some(e=>e.id==='moon-tail-sweep-edge'),'tail remains active during the second-sweep gap');
 run.stepMoonFox(boss,.1);assert.ok(draw(run).some(e=>e.id==='moon-tail-sweep-edge'),'second tail sweep has no visible strike');
}

// The actor may be outside the viewport while a hazard reaches the player.
const edge=make();edge.boss.x=edge.run.x+450;edge.boss.bossSkill=2;edge.run.beginMoonFoxCast(edge.boss);edge.run.stepMoonFox(edge.boss,.81);
assert.equal(draw(edge.run).filter(e=>e.id.startsWith('moon-blade-')&&e.id.endsWith('-crescent')).length,4);
edge.run.damage(edge.boss,edge.boss.maxHp*.8,'sword');assert.equal(edge.run.moonFoxCast,null);assert.ok(!draw(edge.run).some(e=>e.id.startsWith('moon-blade-')),'cancelled phase still displays dangerous blades');assert.equal(draw(edge.run).find(e=>e.id==='mob-'+edge.boss.id)?.crop.x,.5);

// A short phone keeps the complete upper blade below the boss HUD and its hint.
for(const phase of [1,2]){const {run,boss}=make(phase);run.x=1200;run.y=1240;boss.x=1100;boss.y=1200;boss.bossSkill=2;run.beginMoonFoxCast(boss);const height=1200,top=185;
 for(const dt of [0,.81,.45,.45,.45]){if(dt)run.stepMoonFox(boss,dt);const blades=draw(run,height).filter(e=>e.id.startsWith('moon-blade-')&&e.id.endsWith('-crescent'));assert.equal(blades.length,4);for(const blade of blades){assert.ok(blade.y>top+248,`short phone HUD hides ${blade.id}: ${blade.y}`);assert.ok(blade.x>=0&&blade.x+blade.w<=750&&blade.y+blade.h<=height,'short phone clips a moon-wheel blade');}}
}

for(const height of [1000,1334,1624,2200,2450])for(const x of [30,2170])for(const y of [30,2170]){const {run}=make();run.x=x;run.y=y;run.shake=1;const arena=draw(run,height).find(e=>e.id==='arena');assert.equal(arena.image,'moonForest');assert.ok(arena.x<=0&&arena.y<=0&&arena.x+arena.w>=750&&arena.y+arena.h>=height,'moon forest exposes blank outside camera');}
const hud=make();hud.run.enemies.items.forEach(e=>e.active=false);hud.run.bossSpawned=false;hud.run.bossWarning=false;hud.run.time=146;assert.ok(combatHud(hud.run,1334,56).some(e=>e.id==='tide-warning'));hud.run.time=186;assert.ok(combatHud(hud.run,1334,56).some(e=>e.id==='moon-recovery-label'));assert.equal(progress(hud.run).next,'狐君预警');
const legacy=new PathRun(snapshot,[],1,()=>.5,'qi_refining'),legacyBoss=legacy.spawn('boss',0);legacyBoss.x=legacy.x+100;assert.equal(draw(legacy).find(e=>e.id==='arena').image,'arenaGround');assert.equal(draw(legacy).find(e=>e.id==='mob-'+legacyBoss.id).image,'enemyAtlas');
console.log('PASS moonfox visual: both atlas phases, exact collider centres, no phantom tells, four true gaps, sweep sectors/flash timing, offscreen hazards, transition cleanup, short-phone HUD clearance, all camera edges, second tide/recovery HUD, legacy art unchanged.');
