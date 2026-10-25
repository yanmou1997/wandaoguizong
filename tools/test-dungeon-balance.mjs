import {build} from 'esbuild';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const out=await build({stdin:{contents:`
 export * from './assets/scripts/home/HomeController';
 export * from './assets/scripts/rogue/PathRun';
 export * from './assets/scripts/rogue/DungeonConfig';
 export * from './assets/scripts/rogue/RoguePreparation';
 export * from './assets/scripts/progression/RealmData';
 export * from './assets/scripts/progression/EquipmentData';
 export * from './assets/scripts/progression/ArtifactData';
`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const seeds=12,paths=['剑修','儒修'];

function fixture(id,path,gear='matched'){
 const h=new m.HomeController(),d=h.disciples.state.disciples.find(d=>d.path===path),rank=m.DUNGEON_IDS.indexOf(id);
 h.adventure.state.training[d.id]=m.cultivationFromLevel(rank*3+1);d.talent=50;d.trait='plain';
 const loadout=m.createEquipmentLoadout(),target=m.DUNGEONS[id].recommendedEquipment;
 const item=gear==='above'?m.DUNGEONS[m.DUNGEON_IDS[Math.min(7,rank+1)]].recommendedEquipment:gear==='behind'?m.DUNGEONS[m.DUNGEON_IDS[Math.max(0,rank-1)]].recommendedEquipment:target;
 for(const slot of m.EQUIPMENT_SLOTS)if(gear!=='starter'&&(gear!=='weaponOnly'||slot==='weapon'))loadout[slot]={...item};
 if(gear==='oneArmorBehind')loadout.robe={quality:'白',level:1};
 if(gear==='weaponBehind')loadout.weapon={quality:'白',level:1};
 h.rogue.store.state.profiles[d.id]={growth:{bonusHp:0,bonusAttack:0,uses:{}},equipment:loadout};
 // Keep artifact quality identical across gear cases so the comparison isolates the six slots.
 h.adventure.state.artifacts.push({uid:'a999',id:path==='剑修'?'sword_zhaxian_token':'scholar_heavenly_book',quality:target.quality,obtainedAt:0});
 h.adventure.state.nextArtifactSerial=1000;d.artifactId='a999';
 return {h,d,loadout,snapshot:h.rogue.store.snapshot(d.id)};
}

// Use the actual full battle and upgrade rolls. This is a deterministic comparison
// policy, not an estimate of human clear rates: collect drops, prioritize offense,
// circle the boss, cast artifacts when available; no invulnerability or injected XP.
function simulate(snapshot,id,seed){
 const r=new m.PathRun(snapshot,[],seed,rng(seed),id);
 const priorities=snapshot.path==='剑修'?['sword-count','sword-orbit','power','cooldown','sword-pierce','health','regen','sword-split','sword-direction']:['scholar-echo','scholar-multicast','scholar-ink','power','cooldown','health','regen','scholar-chain','scholar-control','scholar-range'];
 const priority=c=>{const n=priorities.indexOf(c.routeId);return n<0?99:n;};
 let bossAt=null,bossStartHp=null;
 for(let frame=0;frame<11000&&r.status==='playing';frame++){
  if(r.choices.length){let index=0;for(let i=1;i<r.choices.length;i++)if(priority(r.choices[i])<priority(r.choices[index]))index=i;r.choose(index);}
  const boss=r.boss;
  if(boss&&bossAt===null){bossAt=r.time;bossStartHp=r.hp/r.maxHp;}
  const distance=p=>Math.hypot(p.x-r.x,p.y-r.y);
  let target=r.pickups.items.filter(p=>p.active&&r.hp<r.maxHp*.7).sort((a,b)=>distance(a)-distance(b))[0];
  target??=boss?null:r.orbs.items.filter(o=>o.active).sort((a,b)=>distance(a)-distance(b))[0];
  if(target)r.setMove(target.x-r.x,target.y-r.y);
  else if(boss){const dx=r.x-boss.x,dy=r.y-boss.y,len=Math.hypot(dx,dy)||1,radial=(230-len)/180;r.setMove(dx/len*radial-dy/len*.42,dy/len*radial+dx/len*.42);}
  else r.setMove(Math.cos(r.time*.23)*.35,Math.sin(r.time*.23)*.35);
  if(r.artifactCooldown<=0&&(boss||r.enemies.items.some(e=>e.active&&e.hp>0&&e.kind==='elite')||r.nearby(400)>=6&&r.time<r.dungeon.bossAt-50))r.useArtifact();
  r.update(.05);
 }
 assert.notEqual(r.status,'playing',`${id}: simulation did not terminate`);
 return {win:r.status==='win',bossSeconds:bossAt===null?null:r.time-bossAt,hp:r.hp/r.maxHp,bossStartHp,level:r.level};
}

const expectedTargets=[['白',1],['绿',1],['蓝',1],['紫',1],['金',1],['金',10],['红',1],['红',10]];
assert.deepEqual(m.DUNGEON_IDS.map(id=>{const g=m.DUNGEONS[id].recommendedEquipment;return [g.quality,g.level];}),expectedTargets);
assert.equal(m.DUNGEONS.golden_core.bossHp,27010,'golden-core boss must survive ordinary artifact bursts');
const report=[];
for(const id of m.DUNGEON_IDS){
 const cfg=m.DUNGEONS[id];
 assert.ok(cfg.bossHp>0&&cfg.realmHpMultiplier>0&&cfg.realmAtkMultiplier>0);
 for(const path of paths){
  const low=fixture(id,path,'starter'),full=fixture(id,path);
  // Identical enemies regardless of gear, disciple realm, pills or in-run health.
  const a=new m.PathRun(low.snapshot,[],1,()=>.5,id);
  const b=new m.PathRun({...full.snapshot,majorRealm:'immortal',attack:1e6,maxHp:1e7,permanentHpBonus:1e6},[{id:'ward',quality:'极品',count:1}],2,()=>.5,id);
  b.routeLevels.health=6;
  for(const kind of ['wolf','rat','bandit','archer','bear','elite','boss','clone','minion']){
   const x=a.spawn(kind,0),y=b.spawn(kind,0);
   assert.deepEqual([x.maxHp,x.attack,x.defense],[y.maxHp,y.attack,y.defense],`${id}/${kind}: player stats changed enemies`);
   x.active=y.active=false;
  }
  // A full-quality active, even with all legal permanent attack pills to this realm,
  // cannot delete the boss on its own. Higher-level farming is still allowed.
  for(const artifact of m.ARTIFACTS.filter(a=>a.path===path)){
   const rank=m.DUNGEON_IDS.indexOf(id),run=new m.PathRun({...full.snapshot,artifactId:artifact.id,attack:full.snapshot.attack+(rank+1)*100},[],1,()=>.5,id);
   run.spawnStep=()=>{};run.attackClock=Infinity;run.invulnerable=Infinity;
   const boss=run.spawn('boss',0);boss.x=run.x+90;boss.y=run.y;boss.speed=0;boss.bossCooldown=Infinity;
   assert.ok(run.useArtifact());for(let frame=0;frame<160;frame++)run.update(.05);
   assert.ok(boss.hp>0,`${id}/${artifact.id}: a same-tier artifact one-shot the boss`);
  }
  for(const gear of ['starter','behind','weaponOnly','matched','above',...(id==='golden_core'?['oneArmorBehind','weaponBehind']:[])]){
   const {snapshot}=fixture(id,path,gear),runs=Array.from({length:seeds},(_,i)=>simulate(snapshot,id,i+1));
   const wins=runs.filter(r=>r.win),mean=(rows,key)=>rows.length?+(rows.reduce((sum,r)=>sum+r[key],0)/rows.length).toFixed(2):null;
   const result={id,path,gear,wins:wins.length,seeds,bossSeconds:mean(wins,'bossSeconds'),hp:mean(wins,'hp'),bossStartHp:mean(wins,'bossStartHp')};
   report.push(result);
   if(gear==='matched')assert.ok(wins.length>=seeds*.75,`${id}/${path}: matching gear should be comfortable (${wins.length}/${seeds})`);
   if(gear==='matched')assert.ok(wins.every(r=>r.bossSeconds>=5),`${id}/${path}: matching gear skipped the boss fight`);
   if(id!=='qi_refining'&&(gear==='starter'||gear==='weaponOnly'))assert.ok(wins.length<=seeds*.6,`${id}/${path}: neglected armor is too forgiving`);
  }
 }
}
for(const path of paths){
 const get=gear=>report.find(r=>r.id==='golden_core'&&r.path===path&&r.gear===gear);
 assert.ok(get('matched').wins>=get('behind').wins+6,'golden-core matching gear needs a meaningful advantage');
 assert.ok(get('above').wins>=get('matched').wins,'better gear must remain helpful');
 assert.ok(get('above').bossSeconds<get('matched').bossSeconds,'better weapon should clear faster on average');
}

// The recommendation follows the selected dungeon/disciple and counts every slot,
// accepting equipment above the target. Advice never locks otherwise legal entry.
for(const gear of ['starter','weaponOnly','matched','above','oneArmorBehind','weaponBehind']){
 const {h,d}=fixture('golden_core','剑修',gear),expected={starter:0,weaponOnly:1,matched:6,above:6,oneArmorBehind:5,weaponBehind:5}[gear];
 for(const [top,bottom] of [[56,1302],[185,1135],[185,1559]]){
  const view=m.roguePreparation(h.rogue.store,d.id,top,bottom,'golden_core');
  const hint=view.find(e=>e.id==='rogue-equipment-target');
  assert.equal(hint.text,`推荐六件上品Lv.1 · ${expected}/6达标`);
  assert.ok(hint.y+hint.h<=view.find(e=>e.id==='rogue-name').y,'gear hint overlaps the disciple name');
  assert.equal(view.find(e=>e.id==='rogue-enter').action,'rogue:start');
 }
 assert.ok(h.rogue.store.start(d.id,[],'golden_core').result.ok,'gear recommendation became an entry restriction');
}
fs.mkdirSync('temp',{recursive:true});fs.writeFileSync('temp/dungeon-balance-results.json',JSON.stringify({seeds,policy:'Early realm, talent 50, plain trait, same-tier artifact, no permanent or carried pills, identical movement/upgrade policy.',report},null,2));
console.log('PASS dungeon balance: 8 realms × 2 paths × 5 loadouts × 12 seeds, partial golden-core sets, fixed enemies, artifact bursts, six-slot advice and entry. Report: temp/dungeon-balance-results.json');
