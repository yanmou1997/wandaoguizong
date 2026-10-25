import assert from 'node:assert/strict';
import {build} from 'esbuild';
await build({stdin:{contents:`export * from './assets/scripts/disciple/DiscipleAppearance';export * from './assets/scripts/disciple/DiscipleData';export * from './assets/scripts/disciple/DiscipleStore';export {HomeController} from './assets/scripts/home/HomeController';`,resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',outfile:'temp/appearance-test.mjs'});
const {DiscipleStore,initialSect,generateDisciple,bindPortraits,disciplePortrait,DISCIPLE_PORTRAITS,SAVE_KEY,HomeController}=await import('../temp/appearance-test.mjs');
assert.equal(DISCIPLE_PORTRAITS.length,36);
const saved=new Map(),storage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)};
const store=new DiscipleStore(storage,()=>.5);store.state.tokens=999;
while(store.state.disciples.length<8){
 const offers=store.candidates(),occupied=new Set(store.state.disciples.map(disciplePortrait));
 assert.equal(new Set(offers.map(disciplePortrait)).size,3);
 assert.ok(offers.every(d=>!occupied.has(disciplePortrait(d))));
 assert.deepEqual(store.candidates(),offers,'reopening preserves candidate faces');
 const selected=offers[2],r=store.recruit(2);assert.ok(r.ok);assert.deepEqual(r.value,selected);
 assert.equal(new Set(store.state.disciples.map(disciplePortrait)).size,store.state.disciples.length);
}
assert.deepEqual(new DiscipleStore(storage).state,store.state,'reload preserves every assigned face');
for(let i=0;i<100;i++){
 const keep=store.state.disciples.filter(d=>!d.locked),removed=keep[i%keep.length];
 assert.ok(store.dismiss(removed.id).ok);
 const before=new Map(store.state.disciples.map(d=>[d.id,disciplePortrait(d)]));
 assert.ok(store.recruit(i%3).ok);
 for(const d of store.state.disciples)if(before.has(d.id))assert.equal(disciplePortrait(d),before.get(d.id));
 assert.equal(new Set(store.state.disciples.map(disciplePortrait)).size,8,'no repeats after churn past pool size');
}
const legacy={...initialSect(),nextId:90,disciples:Array.from({length:30},(_,i)=>{const d=generateDisciple(1+i*2,()=>.5);delete d.appearanceId;return d;})};
saved.set(SAVE_KEY,JSON.stringify(legacy));
const migrated=new DiscipleStore(storage).state;
assert.equal(new Set(migrated.disciples.map(disciplePortrait)).size,30);
assert.equal(saved.get(SAVE_KEY),JSON.stringify(legacy),'loading does not destructively overwrite a legacy record');
assert.deepEqual(new DiscipleStore(storage).state,migrated,'legacy migration deterministic');
const broken=migrated.disciples.map(d=>({...d}));broken[1].appearanceId=broken[0].appearanceId;broken[2].appearanceId='invalid';
assert.equal(new Set(bindPortraits(broken).map(disciplePortrait)).size,30);
const fixed=bindPortraits(broken);assert.equal(fixed[0].appearanceId,broken[0].appearanceId);assert.equal(fixed[3].appearanceId,broken[3].appearanceId);
const failed=new DiscipleStore({getItem:()=>null,setItem:()=>{throw Error('full')}});failed.state.tokens=9;const before=JSON.stringify(failed.state);assert.equal(failed.recruit(1).ok,false);assert.equal(JSON.stringify(failed.state),before);
const h=new HomeController(1334,56,32);h.screen='disciple';h.tutorialStage=5;
for(const d of h.disciples.state.disciples){
 h.selectedId=d.id;h.training=false;const detailPortrait=h.layout().find(e=>e.id==='detail-portrait');assert.equal(detailPortrait.image,d.appearanceId);assert.equal(detailPortrait.clipShape,'ellipse');assert.ok(detailPortrait.w<200,'detail uses a compact face portrait');
 h.training=true;h.trainingId=d.id;assert.equal(h.layout().find(e=>e.id==='detail-art').image,d.appearanceId);
 h.training=true;h.breakthroughOpen=true;h.trainingId=d.id;assert.equal(h.layout().find(e=>e.id==='break-hero-art').image,'breakthroughCultivator');h.breakthroughOpen=false;h.training=false;
}
console.log('PASS 8 unique portraits, 3 distinct offers, 100 dismissal/recruit cycles, 30-member legacy migration, stable saves/failed writes, detail/training identity and generic breakthrough image.');
