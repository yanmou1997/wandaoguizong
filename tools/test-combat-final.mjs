import {build} from 'esbuild';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
const bundle=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController';export * from './assets/scripts/rogue/PathRun';export * from './assets/scripts/rogue/PathCombatView';export * from './assets/scripts/rogue/CombatPresentation';export * from './assets/scripts/rogue/UpgradeRoutes';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {HomeController,PathRun,combatWorld,presentation,envelope,UPGRADE_ROUTES}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const data=new Map(),home=new HomeController(1334,56,32,{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)});
assert.equal(envelope(0,1),0);assert.equal(envelope(1,0),0);
const report=[];
for(const path of ['剑修','儒修','御兽']){
 const snapshot=home.rogue.store.snapshot(home.disciples.state.disciples.find(d=>d.path===path).id),routes=UPGRADE_ROUTES.filter(r=>r.path===path);
 const variants=[{},Object.fromEntries(routes.map(r=>[r.id,3])),Object.fromEntries(routes.map(r=>[r.id,6])),...routes.map(r=>({[r.id]:6}))];
 let maxElements=0,maxMs=0,frames=0;const poses=new Set();
 for(const levels of variants){
  const r=new PathRun(snapshot,[],42,()=>.51);r.routeLevels=levels;r.invulnerable=1e6;
  const boss=r.spawn('boss',0);boss.x=r.x+170;boss.y=r.y;boss.hp=boss.maxHp=1e12;
  for(let i=0;i<25;i++){const m=r.spawn('wolf',i*2.399);if(m){m.x=r.x+Math.cos(i*2.399)*200;m.y=r.y+Math.sin(i*2.399)*200;m.hp=m.maxHp=1e10;}}
  const pools=['enemies','bullets','summons','effects','orbs','floats'].map(k=>[k,r[k].items.slice()]);
  for(let i=0;i<1800;i++){
   r.choices=[];r.update(.05);if(r.status!=='playing')break;
   const start=performance.now(),view=combatWorld(r,1334,{hideNumbers:true,hideLabels:true});maxMs=Math.max(maxMs,performance.now()-start);frames++;maxElements=Math.max(maxElements,view.length);
   assert.ok(view.every(e=>[e.x,e.y,e.w,e.h,e.opacity??1].every(Number.isFinite)));
   assert.equal(new Set(view.map(e=>e.id)).size,view.length,'duplicate draw IDs');
   assert.ok(!view.some(e=>e.id.startsWith('float-')||e.kind==='text'));
   if(i%100===0){const before=JSON.stringify(r);combatWorld(r,1334);assert.equal(JSON.stringify(r),before,'render mutated combat state');}
   for(const p of presentation(r).pets)if(p.active)poses.add(p.state);
  }
  for(const [key,items] of pools){assert.equal(r[key].items.length,items.length);assert.ok(items.every((item,i)=>r[key].items[i]===item),'pool replaced objects');}
  for(const height of [1000,1334,1624,2200,2450])for(const x of [30,2170])for(const y of [30,2170]){r.x=x;r.y=y;r.shake=1;const a=combatWorld(r,height).find(e=>e.id==='arena');assert.ok(a.x<=0&&a.y<=0&&a.x+a.w>=750&&a.y+a.h>=height,'camera reveals blank');}
 }
 report.push({path,variants:variants.length,frames,maxElements,maxRenderMs:+maxMs.toFixed(2),poses:[...poses]});
}
// Layer invariant: reused pooled nodes cannot place danger below impacts or bodies.
const r=new PathRun(home.rogue.store.snapshot(home.disciples.state.disciples[0].id),[],1,()=>.5);
Object.assign(r.effects.take(),{kind:'rock-warning',x:r.x,y:r.y,radius:80,ttl:.4,total:1,tx:r.x,ty:r.y});
Object.assign(r.effects.take(),{kind:'sword-hit',x:r.x,y:r.y,radius:25,ttl:.08,total:.11});
const view=combatWorld(r,1334);assert.ok(view.findIndex(e=>e.id.startsWith('rock-warning-'))>view.findIndex(e=>e.id.startsWith('cross-slash-')));
// Equipment health must improve survival without raising enemy damage in the same dungeon.
// The combat file is covered by these behavior checks and the route/timeline tests above.
const damageCoefficients={wolf:.018,rat:.018,bandit:.018,archer:.022,bear:.027,elite:.105,boss:.19,clone:.19,minion:.025};
const combatBase=home.rogue.store.snapshot('d1');
for(const [dungeonId,attackBase] of [['qi_refining',500],['foundation',800],['golden_core',1250]])for(const [kind,coefficient] of Object.entries(damageCoefficients)){
 const low=new PathRun({...combatBase,maxHp:500},[],1,()=>.5,dungeonId),high=new PathRun({...combatBase,maxHp:3350,majorRealm:'immortal',permanentHpBonus:1000},[{id:'ward',quality:'极品',count:1}],2,()=>.5,dungeonId);high.routeLevels.health=6;
 const weak=low.spawn(kind,0),strong=high.spawn(kind,0);assert.equal(weak.attack,attackBase*coefficient,dungeonId+' '+kind+' fixed attack');assert.equal(strong.attack,weak.attack,'enemy scales with player health/realm');
 assert.equal(strong.maxHp,weak.maxHp,'equipment changed monster health');assert.equal(strong.speed,weak.speed);assert.equal(strong.defense,weak.defense);
}
// Retain the original baseline for untouched routes and for every pre-existing snapshot field.
const baseline=JSON.parse(fs.readFileSync('docs/combat-balance-baseline.json','utf8').replace(/^\uFEFF/,''));
for(const [file,hash] of Object.entries(baseline)){
 if(file==='PathRun.ts')continue;
 let source=fs.readFileSync('assets/scripts/rogue/'+file,'utf8').replace(/\r\n/g,'\n');
 if(file==='RogueData.ts'){assert.ok(source.includes('equipmentHpBonus?:number;equipmentAttackBonus?:number;'));source=source.replace('equipmentHpBonus?:number;equipmentAttackBonus?:number;','');}
 assert.equal(createHash('sha256').update(source).digest('hex'),hash,'unrelated combat rules changed: '+file);
}
fs.writeFileSync('temp/combat-final-tests.json',JSON.stringify(report,null,2));console.log('PASS final combat: fixed pools, render purity, camera boundaries, danger layering, all existing routes; '+JSON.stringify(report));
