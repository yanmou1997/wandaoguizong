import { build } from 'esbuild';
import assert from 'node:assert/strict';
const bundled=await build({stdin:{contents:`export * from './assets/scripts/disciple/DiscipleData'; export * from './assets/scripts/disciple/DiscipleStore'; export * from './assets/scripts/disciple/DiscipleView'; export * from './assets/scripts/home/HomeController';`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const {generateDisciple,initialSect,DiscipleStore,SAVE_KEY,sortedRoster,HomeController,RECRUIT_RULES}=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].text).toString('base64'));
let saved=null;const storage={getItem:()=>saved,setItem:(k,v)=>{assert.equal(k,SAVE_KEY);saved=v;}};
const store=new DiscipleStore(storage,()=>0.5);
const old=JSON.stringify(store.state);
const initialCount=store.state.disciples.length,initialId=store.state.nextId,remainingTokens=store.state.tokens-(8-initialCount);
for(let i=0;i<8-initialCount;i++){const result=store.recruit();assert.ok(result.ok);assert.equal(result.value.id,'d'+(i+initialId));}
assert.equal(store.state.tokens,remainingTokens);assert.equal(store.state.disciples.length,8);
const emptySnapshot=JSON.stringify(store.state);assert.equal(store.recruit().ok,false);assert.equal(JSON.stringify(store.state),emptySnapshot);
assert.deepEqual(new DiscipleStore(storage).state,store.state);
assert.equal(store.dismiss('d1').ok,false);assert.equal(store.toggleLock('d2').ok,true);assert.equal(store.dismiss('d2').ok,false);store.toggleLock('d2');assert.equal(store.dismiss('d2').ok,true);assert.equal(store.state.tokens,remainingTokens);
assert.equal(store.dismiss('missing').ok,false);
assert.equal(RECRUIT_RULES.capacity,8);
const full=initialSect();full.tokens=10;full.disciples=Array.from({length:8},(_,i)=>generateDisciple(i+1,()=>0.3));full.nextId=9;
const fullStore=new DiscipleStore({getItem:()=>JSON.stringify(full),setItem:()=>{throw Error('must not save');}});assert.equal(fullStore.recruit().ok,false);assert.equal(fullStore.state.tokens,10);
assert.equal(fullStore.state.disciples.length,8);assert.equal(fullStore.notice,'');
// Older 30-member saves remain writable; recruitment is blocked until below 8.
let legacyRaw=JSON.stringify({...full,nextId:31,disciples:Array.from({length:30},(_,i)=>generateDisciple(i+1,()=>.3))});
const legacyDisk={getItem:()=>legacyRaw,setItem:(_key,value)=>{legacyRaw=value;}};
let legacy=new DiscipleStore(legacyDisk);const original=legacyRaw;
assert.equal(legacy.state.disciples.length,30);assert.equal(legacy.notice,'');
assert.equal(legacy.recruit(0).ok,false);assert.equal(legacyRaw,original);
assert.ok(legacy.toggleLock('d30').ok);assert.ok(new DiscipleStore(legacyDisk).find('d30').locked);
assert.ok(legacy.toggleLock('d30').ok);
while(legacy.state.disciples.length>8)assert.ok(legacy.dismiss(legacy.state.disciples.at(-1).id).ok);
legacy=new DiscipleStore(legacyDisk);assert.equal(legacy.state.disciples.length,8);assert.equal(legacy.recruit().ok,false);
assert.ok(legacy.dismiss('d8').ok);assert.ok(legacy.recruit(2).ok);assert.equal(legacy.state.disciples.length,8);assert.equal(legacy.state.tokens,9);
assert.deepEqual(new DiscipleStore(legacyDisk).state,legacy.state);
const solo=initialSect();solo.disciples=[{...solo.disciples[0],locked:false}];const single=new DiscipleStore({getItem:()=>JSON.stringify(solo),setItem:()=>{}});assert.equal(single.dismiss('d1').ok,false);
const broken=new DiscipleStore({getItem:()=>'{bad-json',setItem:()=>{throw Error('must preserve');}});assert.ok(broken.notice);assert.equal(broken.recruit().ok,false);assert.equal(broken.toggleLock('d1').ok,false);
for(const malformed of [{...initialSect(),tokens:-1},{...initialSect(),version:0},{...initialSect(),disciples:[]},{...full,nextId:32,disciples:Array.from({length:31},(_,i)=>generateDisciple(i+1,()=>.3))},{...initialSect(),nextId:1},{...initialSect(),disciples:[initialSect().disciples[0],initialSect().disciples[0]]}]){
 const invalid=new DiscipleStore({getItem:()=>JSON.stringify(malformed),setItem:()=>{}});assert.ok(invalid.notice);assert.equal(invalid.recruit().ok,false);
}
const denied=new DiscipleStore({getItem:()=>null,setItem:()=>{throw Error('quota');}});
assert.equal(denied.recruit().ok,false);assert.equal(denied.toggleLock('d1').ok,false);assert.equal(denied.dismiss('d2').ok,false);assert.equal(JSON.stringify(denied.state),old);
for(const [roll,quality] of [[0,'凡品'],[0.5499,'凡品'],[0.55,'良品'],[0.8499,'良品'],[0.85,'上品'],[0.9699,'上品'],[0.97,'极品'],[0.99999,'极品']])assert.equal(generateDisciple(10,()=>roll).quality,quality);
let seed=1234567;const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
const counts={'凡品':0,'良品':0,'上品':0,'极品':0};
for(let i=0;i<10000;i++){const d=generateDisciple(i+1,random);counts[d.quality]++;assert.ok(d.talent>=25&&d.talent<=100);assert.ok(d.alchemy>=20&&d.alchemy<=100);assert.ok(d.luck>=20&&d.luck<=100);}
Object.values(counts).forEach((n,i)=>assert.ok(Math.abs(n/10000-RECRUIT_RULES.weights[i]/100)<0.02));
assert.equal(sortedRoster(initialSect().disciples,'剑修','天赋')[0].id,'d1');assert.equal(sortedRoster(initialSect().disciples,'全部','炼丹')[0].id,'d2');assert.equal(sortedRoster(initialSect().disciples,'全部','气运')[0].id,'d3');
const model=new HomeController(),act=action=>{model.lockUntil=0;model.activate(action);};
act('recruit');act('confirm-recruit');const once=model.disciples.state.tokens;act('confirm-recruit');assert.equal(model.disciples.state.tokens,once);assert.equal(model.modal.kind,'result');act('nav:home');assert.equal(model.modal.kind,'result');
const recruitedId=model.modal.id;act('view-recruited');assert.equal(model.trainingId,recruitedId);act('training:back');act('dismiss:'+recruitedId);act('close');assert.ok(model.disciples.find(recruitedId));
console.log('PASS domain: resource/capacity boundaries, unique IDs, probability boundaries and seeded distribution, filters/sorts, lock & last-disciple protection, cancellation, duplicate confirmation, save reload, invalid-save preservation, atomic save failure.');

