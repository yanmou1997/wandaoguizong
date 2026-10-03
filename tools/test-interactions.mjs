import {chromium} from 'playwright';import {build} from 'esbuild';import assert from 'node:assert/strict';
await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',tsconfig:'tsconfig.check.json'});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{const page=await browser.newPage({viewport:{width:750,height:1334}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
const click=async a=>{await page.locator(`[data-action="${a}"]`).first().click();await page.waitForTimeout(510);};
await page.goto('http://127.0.0.1:4173/?full&view=disciple');await page.waitForSelector('html[data-ready="true"]');
await click('detail:d1');await click('detail-next');assert.equal(await page.evaluate(()=>home.selectedId),'d2');await click('detail-prev');assert.equal(await page.evaluate(()=>home.selectedId),'d1');
assert.equal(await page.evaluate(()=>home.detailInfo().attack),68);await page.screenshot({path:'docs/screenshots/interaction_detail.png'});
await click('nav:alchemy');assert.equal(await page.evaluate(()=>home.layout().filter(e=>e.id.startsWith('furnace-spark')).length),0);
await click('recipe:return');assert.equal(await page.evaluate(()=>home.recipeId),'return');await click('alchemist:choose');await page.screenshot({path:'docs/screenshots/interaction_picker.png'});await click('pick:d2');assert.equal(await page.evaluate(()=>home.alchemistId),'d2');await click('recipe:qi');await click('alchemy-start');await click('alchemy-confirm');
assert.ok(await page.evaluate(()=>home.layout().some(e=>e.id==='furnace-flame-0')));await page.evaluate(()=>{home.toast='';home.onChange();});await page.screenshot({path:'docs/screenshots/interaction_furnace_running.png'});
await page.evaluate(()=>{home.clockNow=home.alchemy.state.job.endsAt+1;home.alchemy.state.job.endsAt=Date.now()-1;home.onChange();});assert.ok(await page.evaluate(()=>home.layout().some(e=>e.id==='furnace-ready-pill')));await page.screenshot({path:'docs/screenshots/interaction_furnace_ready.png'});await click('alchemy-collect');await click('close');
await click('nav:exploration');await click('squad:1');await click('pick:d1');assert.equal(await page.evaluate(()=>home.adventure.state.squad[1]),'d1');await click('squad:0');await click('pick:d2');await click('squad:2');await click('pick:d1');assert.ok(await page.evaluate(()=>home.picker));await click('picker:close');await click('explore:start');assert.ok(await page.evaluate(()=>home.adventure.state.expedition));
await click('nav:dungeon');await click('stage:1');assert.equal(await page.evaluate(()=>home.dungeonStage),1);await click('formation:0');await click('pick:d3');assert.equal(await page.evaluate(()=>home.adventure.state.formation[0]),'d3');
await page.setViewportSize({width:375,height:600});await click('formation:1');await page.screenshot({path:'docs/screenshots/interaction_picker_short.png'});assert.deepEqual(errors,[]);console.log('PASS detailed stats, previous/next, recipe/picker selection, duplicate protection, empty team slots, furnace states and short viewport.');
}finally{await browser.close();}
