import {build} from 'esbuild';
import assert from 'node:assert/strict';
const bundle=await build({stdin:{contents:"export * from './assets/scripts/home/HomeController';export * from './assets/scripts/rogue/PathRun';export * from './assets/scripts/rogue/PathCombatView';export * from './assets/scripts/rogue/SwordArtifactVfx';export * from './assets/scripts/progression/ArtifactData';",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const {HomeController,PathRun,combatWorld,combatHud,ARTIFACT_QUALITIES}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const home=new HomeController(1334,56,32,{getItem:()=>null,setItem:()=>{}}),base=home.rogue.store.snapshot('d1');
const box='sword_qingming_sword_box',token='sword_zhaxian_token';
const make=(id,quality='紫')=>{
 const run=new PathRun({...base,artifactId:id,artifactQuality:quality},[],91,()=>.5,'foundation');
 run.time=24;run.level=7;run.spawnClock=999;run.attackClock=999;run.invulnerable=1e6;run.spawnStep=()=>{};
 for(const f of run.effects.items)f.active=false;
 for(const [kind,dx,dy] of [['boss',190,-170],['bear',195,-160],['wolf',-225,-170]]){
  const enemy=run.spawn(kind,0);enemy.x=run.x+dx;enemy.y=run.y+dy;enemy.hp=enemy.maxHp=1e6;enemy.speed=0;enemy.bossCooldown=999;enemy.bornAt=0;
 }
 return run;
};
const validate=elements=>{
 assert.equal(new Set(elements.map(e=>e.id)).size,elements.length,'unique element IDs');
 for(const e of elements){
  for(const key of ['x','y','w','h','opacity','rotation'])if(e[key]!==undefined)assert.ok(Number.isFinite(e[key]),e.id+' '+key);
  if(e.opacity!==undefined)assert.ok(e.opacity>=0&&e.opacity<=1,e.id+' alpha');
  if(e.points)assert.ok(e.points.every(p=>p>=-1e-8&&p<=1+1e-8),e.id+' normalized geometry');
 }
};
const artifactParts=r=>combatWorld(r,1334).filter(e=>e.id.startsWith('artifact-'));
let peak=0;
for(const [tier,quality] of ARTIFACT_QUALITIES.entries())for(const id of [box,token]){
 const r=make(id,quality),boss=r.boss,originalHp=boss.hp;
 assert.ok(r.useArtifact());assert.equal(r.artifactCooldown,r.artifact.cooldown[tier]);assert.equal(r.useArtifact(),false);
 if(id===box)assert.equal(r.bullets.items.filter(b=>b.active&&b.depth===-1).length,[8,10,12,16,20,26][tier]);
 else{
  const damage=power=>Math.round(base.attack*power*100/(100+boss.defense)*(1+r.artifactPassive));
  const direct=damage(r.artifact.power[tier]*(tier===5?1.3:tier>=4?1.15:1)),splash=tier===5?damage(1.8):0;
  assert.equal(originalHp-boss.hp,direct+splash,'instant damage, priority and rarity multiplier stay intact');
  assert.ok(artifactParts(r).some(e=>e.id.endsWith('-contact')&&e.opacity===1),'impact must be visible on the actual damage frame');
 }
 const before=JSON.stringify(r);combatWorld(r,1334);assert.equal(JSON.stringify(r),before,'rendering must be pure');
 const first=combatWorld(r,1334),playerIndex=first.findIndex(e=>e.id==='rogue-player');
 if(id===box){
  for(const row of [0,1])assert.equal(first.filter(e=>e.id.includes('-rank'+row+'-')&&e.id.endsWith('-blade')).length,5);
  assert.ok(first.findIndex(e=>e.id.includes('-rank0-'))<playerIndex,'formation behind player');
 }else{
  assert.ok(first.findIndex(e=>e.id.includes('-seal0-'))<playerIndex,'target trace on ground');
  const masterIndex=first.findIndex(e=>e.id.endsWith('-master-blade'));
  assert.ok(masterIndex>first.findIndex(e=>e.id==='mob-'+boss.id),'master blade above target');
  assert.ok(masterIndex<playerIndex,'player visibility pass stays on top of the strike');
 }
 r.fx('rock-warning',boss.x,boss.y,60,1);
 const danger=combatWorld(r,1334);assert.ok(danger.findIndex(e=>e.id.startsWith('rock-warning-'))>danger.map(e=>e.id.startsWith('artifact-')).lastIndexOf(true),'danger telegraphs above sword effects');
 for(let frame=0;frame<180;frame++){
  r.update(1/120);const view=combatWorld(r,1334);validate(view);peak=Math.max(peak,view.length);
 }
 if(id===token)assert.equal(originalHp-boss.hp,Math.round(base.attack*r.artifact.power[tier]*(tier===5?1.3:tier>=4?1.15:1)*100/(100+boss.defense)*(1+r.artifactPassive))+(tier===5?Math.round(base.attack*1.8*100/(100+boss.defense)*(1+r.artifactPassive)):0),'echoes never deal extra damage');
 assert.ok(!artifactParts(r).some(e=>/rank|master|execution|array-impact/.test(e.id)),JSON.stringify({message:'temporary formations expire',id,quality,time:r.time,status:r.status,choices:r.choices.length,effects:r.effects.items.filter(e=>e.active&&e.kind.startsWith('artifact')).map(e=>[e.kind,e.ttl])}));
 assert.deepEqual([r.enemies.items.length,r.bullets.items.length,r.effects.items.length],[64,240,180]);
}
for(const id of [box,token]){
 const r=make(id);r.useArtifact();r.paused=true;
 const frozen=JSON.stringify(artifactParts(r));r.update(.2);assert.equal(JSON.stringify(artifactParts(r)),frozen,'pause freezes spell animation');
 r.paused=false;for(let i=0;i<10;i++)r.update(.02);assert.notEqual(JSON.stringify(artifactParts(r)),frozen);
 for(const [x,y] of [[40,40],[2160,40],[40,2160],[2160,2160]]){r.x=x;r.y=y;for(const height of [1000,1334,1688,2450])validate(combatWorld(r,height));}
}
const packed=make(box,'红');packed.useArtifact();
for(const b of packed.bullets.items.slice(26,120))Object.assign(b,{active:true,kind:'sword',depth:0,x:packed.x+(b.id%12-6)*25,y:packed.y-100,vx:480,vy:0,age:.2,ttl:2,distance:96,range:800,auxiliary:false,visualCount:1});
const crowded=combatWorld(packed,1334);validate(crowded);
assert.equal(crowded.filter(e=>e.id.includes('-rank0-')&&e.id.endsWith('-blade')).length,3,'pressure keeps two readable, smaller ranks');
assert.equal(crowded.filter(e=>e.id.startsWith('artifact-flight-')&&e.id.endsWith('-blade')).length,26,'pressure never removes physical artifact projectiles');
assert.ok(crowded.length<1800,'bounded effect geometry under full-build pressure');
const controls=combatHud(packed,1334,56),button=controls.find(e=>e.id==='artifact-action');assert.deepEqual([button.x,button.y,button.w,button.h],[302,1194,112,105]);
// No sword layer may appear in a scholar's otherwise unchanged artifact cast.
for(const artifactId of ['scholar_shanhe_scroll','scholar_heavenly_book']){
 const r=new PathRun({...home.rogue.store.snapshot('d2'),artifactId,artifactQuality:'紫'},[],1,()=>.5);r.time=24;
 const enemy=r.spawn('bear');enemy.x=r.x+100;enemy.y=r.y-100;enemy.hp=1e6;
 assert.ok(r.useArtifact());assert.ok(!combatWorld(r,1334).some(e=>/^artifact-(array|execution|flight)-/.test(e.id)));
}
console.log(`PASS sword artifact VFX: 12 rarity/skill cases, damage frame alignment, layer order, pause/expiry, screen edges, fixed pools, crowd fallback and scholar isolation. Peak regular elements: ${peak}; crowded: ${crowded.length}.`);
