import { build } from 'esbuild';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
const out=await build({stdin:{contents:`export * from './assets/scripts/alchemy/AlchemyStore'; export * from './assets/scripts/alchemy/AlchemyData'; export * from './assets/scripts/disciple/DiscipleData'; export * from './assets/scripts/home/HomeController';`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const {AlchemyStore,initialAlchemy,initialSect,qualityChances,HomeController}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},disciple=initialSect().disciples[1];
const store=new AlchemyStore(storage,()=>0.9999),now=1000000;
assert.deepEqual(qualityChances(disciple),{score:93,rootBonus:5,traitBonus:10,普通:25,精良:43,上品:32});
assert.ok(store.start('qi',disciple,now).ok);assert.equal(store.state.herbs,72);assert.equal(store.state.stones,4900);assert.equal(store.state.job.quality,'上品');
const snapshot=JSON.stringify(store.state);assert.equal(store.start('qi',disciple,now).ok,false);assert.equal(store.collect(now+14999).ok,false);assert.equal(store.collect(NaN).ok,false);assert.equal(JSON.stringify(store.state),snapshot);
const loaded=new AlchemyStore(storage,()=>0);assert.equal(loaded.state.job.quality,'上品');assert.ok(loaded.collect(now+15000).ok);assert.equal(loaded.state.inventory.qi.上品,1);assert.equal(loaded.collect(now+15001).ok,false);assert.equal(loaded.state.herbs,72);
assert.equal(new AlchemyStore(storage).state.inventory.qi.上品,1);
const low={...disciple,alchemy:10};assert.equal(loaded.start('heart',low,now).ok,false);assert.equal(loaded.start('qi',undefined,now).ok,false);assert.equal(loaded.start('invalid',disciple,now).ok,false);
const empty={...initialAlchemy(),herbs:0},poor=new AlchemyStore({getItem:()=>JSON.stringify(empty),setItem:()=>{throw Error('no write');}});assert.equal(poor.start('qi',disciple,now).ok,false);assert.equal(poor.state.stones,5000);
let fail=false;const atomic=new AlchemyStore({getItem:()=>null,setItem:()=>{if(fail)throw Error('quota');}},()=>0);
fail=true;assert.equal(atomic.start('qi',disciple,now).ok,false);assert.equal(atomic.state.herbs,80);fail=false;atomic.start('qi',disciple,now);fail=true;assert.equal(atomic.collect(now+15000).ok,false);assert.ok(atomic.state.job);assert.equal(atomic.count('qi'),0);fail=false;assert.ok(atomic.collect(now+15000).ok);assert.equal(atomic.count('qi'),1);
for(const bad of ['{broken',JSON.stringify({...initialAlchemy(),version:99}),JSON.stringify({...initialAlchemy(),herbs:-1}),JSON.stringify({...initialAlchemy(),job:{}})]){const broken=new AlchemyStore({getItem:()=>bad,setItem:()=>{throw Error('preserve');}});assert.ok(broken.notice);assert.equal(broken.start('qi',disciple,now).ok,false);}
for(const [roll,q] of [[0,'普通'],[0.249,'普通'],[0.25,'精良'],[0.679,'精良'],[0.68,'上品']]){const s=new AlchemyStore(undefined,()=>roll);s.start('qi',disciple,now);assert.equal(s.state.job.quality,q);}
const model=new HomeController();model.activate('nav:alchemy');model.tick(Date.now()+400);model.activate('alchemy-start');model.activate('close');model.tick(Date.now()+400);assert.equal(model.alchemy.state.herbs,80);
model.activate('alchemy-start');model.activate('alchemy-confirm');model.activate('alchemy-confirm');assert.equal(model.alchemy.state.herbs,72);assert.equal(model.disciples.dismiss('d2').ok,false);
model.tick(model.alchemy.state.job.endsAt+1);assert.ok(model.layout().some(e=>e.id==='furnace-status'&&e.text==='丹成 · 待领取'));
console.log('PASS alchemy domain: costs, one furnace, thresholds, quality bonuses/boundaries, reload, exact completion, duplicate guards, failed-save rollback, bad-save preservation and dismissal protection.');
await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',sourcemap:true,tsconfig:'tsconfig.check.json'});
const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser=await chromium.launch({headless:true,executablePath:existsSync(chrome)?chrome:undefined});
try{
 const page=await browser.newPage({viewport:{width:750,height:1334}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const click=a=>page.locator(`[data-action="${a}"]`).first().click();
 const state=()=>page.evaluate(()=>({save:window.home.alchemy.state,screen:window.home.screen,modal:window.home.modal,toast:window.home.toast}));
 const ready=()=>page.waitForSelector('html[data-ready="true"]');
 const shot=async n=>{await page.waitForTimeout(240);await page.screenshot({path:`docs/screenshots/phase3_${n}.png`});};
 await page.goto('http://127.0.0.1:4173/?full');await ready();
 for(const entry of ['module:alchemy','card:alchemy','nav:alchemy']){await click(entry);assert.equal((await state()).screen,'alchemy');await click('nav:home');}
 await click('nav:alchemy');await shot('alchemy_idle');await click('recipe:heart');await click('alchemist:next');await click('alchemy-start');assert.match((await state()).toast,/资质/);await click('recipe:qi');await click('alchemist:prev');
 await click('alchemy-start');await shot('confirm');await click('close');assert.equal((await state()).save.herbs,80);
 await click('alchemy-start');await click('alchemy-confirm');assert.equal((await state()).save.herbs,72);assert.equal((await state()).save.stones,4900);await shot('alchemy_running');
 await click('recipe:return');assert.equal((await state()).save.job.recipeId,'qi');assert.equal(await page.locator('[data-action="alchemy-collect"]').isDisabled(),true);
 await click('nav:disciple');await click('detail:d2');await click('dismiss:d2');assert.match((await state()).toast,/主炉/);
 await page.reload();await ready();assert.equal((await state()).save.herbs,72);await click('nav:alchemy');
 const ends=(await state()).save.job.endsAt;
 await page.waitForTimeout(Math.max(0,ends-Date.now())+300);
 assert.ok(await page.evaluate(()=>window.home.layout().some(e=>e.id==='alchemy-main-label'&&e.text==='领 取 丹 药')));
 await shot('alchemy_ready');await click('alchemy-collect');assert.equal((await state()).modal.title,'丹成入匣');await shot('result');await click('close');assert.equal((await state()).save.job,null);
 assert.equal(Object.values((await state()).save.inventory.qi).reduce((a,b)=>a+b,0),1);
 await click('pill:qi');await shot('inventory');await click('close');await page.reload();await ready();assert.equal(Object.values((await state()).save.inventory.qi).reduce((a,b)=>a+b,0),1);
 for(const [name,w,h] of [['short',375,600],['long',390,844],['android',412,915]]){
  await page.setViewportSize({width:w,height:h});await page.goto('http://127.0.0.1:4173/?full&capsule');await ready();await click('nav:alchemy');await shot('alchemy_'+name);
  const items=await page.evaluate(()=>window.home.layout()),find=id=>items.find(e=>e.id===id);
  assert.ok(find('pill-qi').y+find('pill-qi').h<=find('alchemy-note').y);assert.ok(find('alchemy-main').y+find('alchemy-main').h<find('nav-home').y);
  await click('pill:heart');await click('close');
 }
 assert.deepEqual(errors,[]);console.log('PASS alchemy browser: three entry points, recipe/performer selection, confirmation/cancel, persistence, real timer, collection, inventory, dismissal protection and three compact/long layouts.');
}finally{await browser.close();}


