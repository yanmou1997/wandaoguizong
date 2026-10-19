import {chromium} from 'playwright';
import {build} from 'esbuild';
import assert from 'node:assert/strict';
import fs from 'node:fs';
await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',sourcemap:true,tsconfig:'tsconfig.check.json'});
const folder='docs/screenshots/trial-20261019/browser';fs.mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const errors=[],missing=[];
try{
 for(const [width,height,name,capsule] of [[750,1334,'reference',false],[390,844,'long-phone',true],[375,600,'short-phone',true],[430,932,'large-phone',true]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))missing.push(r.url());});
  await page.goto('http://127.0.0.1:4173/?full&view=dungeon'+(capsule?'&capsule':''));
  await page.waitForSelector('html[data-ready="true"]');await page.waitForTimeout(600);
  await page.screenshot({path:`${folder}/${name}-initial.png`});
  // A fixture changes only this browser context; live selection and gate logic are exercised by clicks.
  await page.evaluate(()=>{home.adventure.state.training.d2={...home.adventure.cultivation('d2'),majorRealm:'foundation',stage:'early',cultivationExpRequired:3300};});
  const click=async action=>{await page.waitForFunction(()=>Date.now()>=home.lockUntil);await page.locator(`[data-action="${action}"]`).first().click();await page.waitForTimeout(300);};
  await click('rogue:menu:disciples');await click('rogue:select:d2');
  const check=async()=>page.evaluate(()=>{const items=home.layout(),actions=items.filter(e=>e.action&&e.action!=='blocked');return {title:items.find(e=>e.id==='rogue-title').text,cta:items.find(e=>e.id==='rogue-enter-label').text,selected:home.rogue.selectedDungeon,locked:items.find(e=>e.id==='dungeon-card-golden_core').action,polygons:items.filter(e=>e.clipPoints).length,unsafe:actions.filter(e=>{const r=e.hit??e;return r.x<0||r.y<0||r.x+r.w>750.01||r.y+r.h>home.height-home.bottom+.01;}).map(e=>e.id)};});
  let state=await check();assert.equal(state.title,'青云山外');assert.equal(state.cta,'进入青云山外');assert.equal(state.polygons,4);assert.deepEqual(state.unsafe,[]);assert.equal(state.locked,undefined);
  await page.screenshot({path:`${folder}/${name}-qingyun.png`});
  await click('rogue:dungeon:foundation');state=await check();assert.equal(state.title,'黑风山谷');assert.equal(state.cta,'进入黑风山谷');assert.deepEqual(state.unsafe,[]);
  await page.screenshot({path:`${folder}/${name}-blackwind.png`});
  await click('rogue:menu:artifacts');await click('rogue:back');assert.equal(await page.evaluate(()=>home.rogue.selectedDungeon),'foundation');
  await click('rogue:start');assert.equal(await page.evaluate(()=>home.rogue.run?.dungeonId),'foundation');
  await page.close();
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log('PASS trial browser: four viewports, real chooser/realm/equipment/start clicks, live title/CTA, polygon art, safe hit targets, no script or asset errors. '+folder);
}finally{await browser.close();}
