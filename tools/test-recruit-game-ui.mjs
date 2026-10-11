import {build} from 'esbuild';
import assert from 'node:assert/strict';
const out=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController';export * from './assets/scripts/disciple/RecruitPresentation';`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const {HomeController,recruitPresentation}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
let reject=false;const saved=new Map(),disk={getItem:k=>saved.get(k)??null,setItem:(k,v)=>{if(reject)throw Error('full');saved.set(k,v);}};
const h=new HomeController(1624,185,65,disk);h.tutorialStage=5;h.disciples.state.tokens=0;
const act=a=>{h.lockUntil=0;h.activate(a);};act('recruit');const offers=h.disciples.candidates();
assert.ok(h.layout().find(e=>e.id==='modal-confirm').disabled);
const snapshot=JSON.stringify(h.disciples.state);act('confirm-recruit');assert.equal(h.modal.kind,'recruit');assert.equal(JSON.stringify(h.disciples.state),snapshot);assert.match(h.toast,/招募令不足/);
act('close');act('recruit');assert.deepEqual(h.disciples.candidates(),offers);
h.disciples.state.tokens=2;act('candidate:2');const selected=h.disciples.candidates()[2];reject=true;act('confirm-recruit');assert.equal(h.modal.kind,'recruit');assert.equal(h.disciples.state.tokens,2);assert.ok(!h.disciples.find(selected.id));reject=false;
act('confirm-recruit');assert.equal(h.modal.kind,'result');assert.equal(h.disciples.state.tokens,1);assert.deepEqual(h.disciples.find(selected.id),selected);const count=h.disciples.state.disciples.length;
h.activate('confirm-recruit');assert.equal(h.disciples.state.disciples.length,count);assert.equal(h.disciples.state.tokens,1);
act('view-recruited');assert.equal(h.trainingId,selected.id);assert.equal(h.training,true);act('training:back');
const reloaded=new HomeController(1624,185,65,disk);assert.deepEqual(reloaded.disciples.find(selected.id),selected);
h.disciples.state.tokens=40;while(h.disciples.state.disciples.length<29)assert.ok(h.disciples.recruit(0).ok);
act('recruit');act('confirm-recruit');assert.equal(h.modal.kind,'result');assert.equal(h.disciples.state.disciples.length,30);assert.equal(h.layout().find(e=>e.id==='modal-close').action,'recruit:roster');act('recruit:roster');assert.equal(h.modal,null);assert.equal(h.training,false);
for(const height of [1154,1200,1334,1624])for(const result of [false,true]){const items=recruitPresentation(result?[selected]:offers,2,height,result,0,0,29),ids=new Set();for(const e of items){assert.ok(!ids.has(e.id));ids.add(e.id);assert.ok(e.x>=0&&e.y>=0&&e.x+e.w<=750.01&&e.y+e.h<=height+.01,e.id);if(e.kind==='text')assert.ok(e.h>=e.size,e.id);}const targets=items.filter(e=>e.action?.startsWith('candidate:'));assert.equal(targets.length,result?0:3);}
console.log('PASS recruit: zero-token guard, stable offers, failed-save rollback, selected candidate fidelity, double-confirm protection, saved reload, 29→30 capacity and 8 responsive layouts.');
