import {build} from 'esbuild';
import assert from 'node:assert/strict';

const bundle=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController';export * from './assets/scripts/progression/EquipmentData';export * from './assets/scripts/progression/ArtifactData';export * from './assets/scripts/disciple/EquipmentBreakthrough';`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const originalNow=Date.now;
let now=1_800_000_000_000;
Date.now=()=>now;
const memory=()=>{const data=new Map();return {data,fail:false,getItem:key=>data.get(key)??null,setItem(key,value){if(this.fail)throw Error('storage full');data.set(key,value);}};};
const fresh=(disk=memory())=>({disk,h:new m.HomeController(1334,192,68,disk)});
const step=(h,time)=>{assert.ok(time>=now,'test clock only advances');now=time;h.tick(now);};
const settle=h=>{if(h.lockUntil>now){assert.ok(Number.isFinite(h.lockUntil)&&h.lockUntil<Number.MAX_SAFE_INTEGER);step(h,h.lockUntil);}};
const open=(h,id,slot)=>{h.activate('detail:'+id);settle(h);h.activate('equipment:open:'+slot);settle(h);assert.equal(h.selectedId,id);assert.equal(h.equipmentSlot,slot);};
const effects=h=>h.layout().filter(e=>e.id.startsWith('equipment-breakthrough-'));
const persistent=({h,disk})=>JSON.stringify([h.rogue.store.state,h.alchemy.state,h.adventure.state,h.disciples.state,[...disk.data]]);
const fixture=(g,slot='weapon',quality='白',level=10,id='d1',crystals=1000)=>{
 const {h}=g;
 assert.ok(h.rogue.store.transaction(()=>{
  h.rogue.store.state.profiles[id]={growth:{bonusHp:500,bonusAttack:35,uses:{}},equipment:m.createEquipmentLoadout()};
  h.rogue.store.state.profiles[id].equipment[slot]={quality,level};
  h.alchemy.state.stones=100000;h.alchemy.state.materials.spirit_crystal=crystals;
  return 'equipment animation fixture';
 }).ok);
 open(h,id,slot);
 assert.equal(h.equipmentBreakthrough,null);
 return g;
};

try{
 assert.ok(m.EQUIPMENT_BREAKTHROUGH_GATHER_MS>0);
 assert.ok(m.EQUIPMENT_BREAKTHROUGH_BURST_MS>0);
 assert.ok(m.EQUIPMENT_BREAKTHROUGH_GATHER_MS+m.EQUIPMENT_BREAKTHROUGH_BURST_MS<m.EQUIPMENT_BREAKTHROUGH_MS);

 // Every slot and rarity transition captures the actual total, commits once,
 // blocks competing input, and retires the presentation at its exact deadline.
 for(const slot of m.EQUIPMENT_SLOTS)for(let rank=0;rank<m.ARTIFACT_QUALITIES.length-1;rank++){
  const g=fixture(fresh(),slot,m.ARTIFACT_QUALITIES[rank]),{h,disk}=g;
  const before=h.rogue.store.snapshot('d1'),stones=h.alchemy.state.stones,crystals=h.alchemy.state.materials.spirit_crystal;
  const from={quality:m.ARTIFACT_QUALITIES[rank],level:10},to={quality:m.ARTIFACT_QUALITIES[rank+1],level:1},at=now;
  h.activate('equipment:breakthrough');
  const after=h.rogue.store.snapshot('d1'),attribute=slot==='weapon'?'attack':'maxHp';
  assert.deepEqual(h.rogue.store.equipment('d1')[slot],to,slot+' durable promotion');
  assert.equal(h.alchemy.state.materials.spirit_crystal,crystals-m.equipmentBreakthroughCost(from));
  assert.equal(h.alchemy.state.stones,stones);
  assert.ok(after[attribute]>before[attribute]);
  assert.deepEqual(h.equipmentBreakthrough,{discipleId:'d1',slot,from,to,before:before[attribute],after:after[attribute],at});
  assert.equal(h.lockUntil,at+m.EQUIPMENT_BREAKTHROUGH_MS);
  assert.ok(h.layout().some(e=>e.id==='equipment-name'),'equipment page stays under the effect');
  assert.ok(effects(h).some(e=>e.action==='blocked'),'effect catches clicks over the equipment page');
  const committed=persistent(g),presentation=JSON.stringify(h.equipmentBreakthrough);
  for(const action of ['equipment:breakthrough','equipment:upgrade','equipment:close','equipment:open:boots','detail:d2','nav:home']){
   assert.equal(h.isActionAllowed(action),false,action+' blocked during breakthrough');
   h.activate(action);
   assert.equal(persistent(g),committed,'rapid input cannot consume or save again');
   assert.equal(JSON.stringify(h.equipmentBreakthrough),presentation,'rapid input cannot restart the effect');
   assert.equal(h.equipmentSlot,slot);assert.equal(h.selectedId,'d1');
  }
  for(const elapsed of [m.EQUIPMENT_BREAKTHROUGH_GATHER_MS,m.EQUIPMENT_BREAKTHROUGH_GATHER_MS+m.EQUIPMENT_BREAKTHROUGH_BURST_MS,m.EQUIPMENT_BREAKTHROUGH_MS-1]){
   step(h,at+elapsed);
   assert.ok(h.equipmentBreakthrough,slot+' animation remains active before its deadline');
   assert.ok(effects(h).length>0);
   assert.equal(persistent(g),committed,'animation frames do not mutate the save');
  }
  step(h,at+m.EQUIPMENT_BREAKTHROUGH_MS);
  assert.equal(h.equipmentBreakthrough,null);assert.deepEqual(effects(h),[]);
  assert.equal(h.isActionAllowed('equipment:upgrade'),true);
  assert.equal(h.layout().find(e=>e.id==='equipment-confirm').action,'equipment:upgrade');
  h.activate('equipment:close');settle(h);h.activate('equipment:open:'+slot);settle(h);
  assert.equal(h.equipmentBreakthrough,null);assert.deepEqual(effects(h),[],'reopening cannot replay the promotion');
  assert.equal(persistent(g),committed,'completion and reopening only change UI state');
  // Reload through the persisted snapshot; no animation state enters storage.
  const restored=fresh(disk).h;
  assert.deepEqual(restored.rogue.store.equipment('d1')[slot],to);
  assert.equal(restored.alchemy.state.materials.spirit_crystal,h.alchemy.state.materials.spirit_crystal);
  open(restored,'d1',slot);
  assert.equal(restored.equipmentBreakthrough,null);assert.deepEqual(effects(restored),[]);
 }

 // A page refresh while the effect is still running preserves the committed
 // promotion without resuming its transient presentation in a new controller.
 for(const id of ['d2','d3']){
  const {h,disk}=fixture(fresh(),'weapon','紫',10,id);
  h.activate('equipment:breakthrough');
  assert.equal(h.equipmentBreakthrough.discipleId,id);
  const restored=fresh(disk).h;open(restored,id,'weapon');
  assert.deepEqual(restored.rogue.store.equipment(id).weapon,{quality:'金',level:1});
  assert.equal(restored.equipmentBreakthrough,null);assert.deepEqual(effects(restored),[]);
 }

 // Suspension skips the intermediate animation frames and still unlocks the
 // same page without changing or charging for the already-completed operation.
 {
  const g=fixture(fresh(),'boots'),{h}=g;h.activate('equipment:breakthrough');
  const committed=persistent(g),at=now;
  step(h,at+60_000);
  assert.equal(h.equipmentBreakthrough,null);assert.deepEqual(effects(h),[]);
  assert.equal(h.isActionAllowed('equipment:upgrade'),true);assert.equal(persistent(g),committed);
  h.activate('equipment:close');settle(h);open(h,'d2','robe');
  assert.equal(h.equipmentBreakthrough,null);assert.deepEqual(effects(h),[],'another disciple never inherits the effect');
 }

 // Failure paths never claim success or show an animation. The storage failure
 // also proves that retrying the same action can succeed after a failed write.
 for(const failure of ['shortage','not-max-level','max-rarity','busy','storage']){
  const g=fixture(fresh(),'robe',failure==='max-rarity'?'红':'白',failure==='not-max-level'?9:10,'d1',failure==='shortage'?4:1000),{h,disk}=g;
  if(failure==='busy'){
   assert.ok(h.adventure.setTeamMember('squad',0,'d1').ok);
   assert.ok(h.adventure.startExplore(0,now,0).ok);
  }
  if(failure==='storage')disk.fail=true;
  const before=persistent(g);
  h.activate('equipment:breakthrough');
  assert.equal(h.equipmentBreakthrough,null,failure);assert.deepEqual(effects(h),[],failure);
  assert.equal(persistent(g),before,failure+' rolls back without charging');
  assert.ok(h.toast,failure+' explains the failed operation');
  if(failure==='storage'){
   disk.fail=false;h.activate('equipment:breakthrough');
   assert.ok(h.equipmentBreakthrough,'failed write did not reserve the action');
   assert.deepEqual(h.rogue.store.equipment('d1').robe,{quality:'绿',level:1});
  }
 }

 // A normal level increase keeps its existing response and never starts the
 // rarity celebration, including the upgrade immediately after a breakthrough.
 {
  const {h}=fixture(fresh(),'weapon','白',9);
  h.activate('equipment:upgrade');
  assert.equal(h.rogue.store.equipment('d1').weapon.level,10);
  assert.equal(h.equipmentBreakthrough,null);assert.deepEqual(effects(h),[]);
  settle(h);h.activate('equipment:breakthrough');settle(h);
  h.activate('equipment:upgrade');
  assert.deepEqual(h.rogue.store.equipment('d1').weapon,{quality:'绿',level:2});
  assert.equal(h.equipmentBreakthrough,null);assert.deepEqual(effects(h),[]);
 }
 console.log('PASS equipment breakthrough animation: six slots × five rarity promotions, real stat totals, single durable charge, input lock, exact cleanup, reopen/reload/background recovery, profession weapons, failure rollback, and ordinary-upgrade isolation.');
}finally{Date.now=originalNow;}
