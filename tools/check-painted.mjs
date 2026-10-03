import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',sourcemap:true,tsconfig:'tsconfig.check.json'});
const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser=await chromium.launch({headless:true,executablePath:fs.existsSync(chrome)?chrome:undefined});
try{
 const page=await browser.newPage({viewport:{width:750,height:1334}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const ready=()=>page.waitForSelector('html[data-ready="true"]'),click=a=>page.locator(`[data-action="${a}"]`).first().click();
 const shot=async name=>{await page.waitForTimeout(2600);await page.screenshot({path:'docs/screenshots/painted_'+name+'.png'});};
 for(const [name,w,h] of [['full',750,1334],['short',375,600],['long',390,844]]){
  await page.setViewportSize({width:w,height:h});
  for(const view of ['alchemy','exploration','dungeon']){
   await page.goto(`http://127.0.0.1:4173/?full&view=${view}${name==='short'?'&capsule':''}`);await ready();
   if(view==='exploration')await click('squad:auto');
   if(view==='dungeon'){
    const n=await page.evaluate(()=>window.home.disciples.state.disciples.length);for(let i=n;i<5;i++){await click('recruit');await click('confirm-recruit');await click('close');}await click('formation:auto');
   }
   await shot(view+'_'+name);
   const layout=await page.evaluate(()=>window.home.layout()),nav=layout.find(e=>e.id==='nav-home');
   assert.ok(layout.filter(e=>['alchemy-main','explore-main','battle-start'].includes(e.id)).every(e=>e.y+e.h<nav.y));
   assert.ok(layout.some(e=>e.image===(view==='alchemy'?'furnaceScene':'gameplayAtlas')));
   if(view==='dungeon'){
    await click('battle:start');await shot('battle_'+name);assert.equal(await page.locator('[data-action^="target:"]').count(),5);
    const es=await page.evaluate(()=>window.home.layout());assert.equal(es.filter(e=>e.id.startsWith('unit-figure-')).length,10);
    await click('target:e1');await click('battle:attack');assert.equal(await page.evaluate(()=>window.home.adventure.state.battle.acted.length),1);
    await click('battle:retreat');await click('confirm-retreat');await click('close');
   }
  }
 }
 assert.deepEqual(errors,[]);console.log('PASS painted scenes: artwork loaded, ten combat sprites, targets/actions, and three viewport layouts.');
}finally{await browser.close();}

