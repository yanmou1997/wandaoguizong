import { chromium } from 'playwright';
import { build } from 'esbuild';
import assert from 'node:assert/strict';
await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',sourcemap:true,tsconfig:'tsconfig.check.json'});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage({viewport:{width:750,height:1334}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const click=action=>page.locator(`[data-action="${action}"]`).first().click();
 for(const [name,width,height] of [['standard',750,1334],['short',375,600],['long',390,844]]){
   await page.setViewportSize({width,height});await page.goto('http://127.0.0.1:4173/?full');await page.waitForSelector('html[data-ready="true"]');await click('nav:disciple');
   await page.screenshot({path:`docs/screenshots/disciple_style_roster_${name}.png`});
   for(const [id,variant] of [['d2','female'],['d1','male']]){
     await click('detail:'+id);
     const data=await page.evaluate(()=>({view:window.home.layout(),disciple:window.home.disciples.find(window.home.selectedId)}));
     const get=id=>data.view.find(e=>e.id===id);
     assert.ok(get('detail-art'));assert.equal(get('detail-name').text.replaceAll('\n',''),data.disciple.name);
     assert.equal(get('stat-value-0').text,String(data.disciple.talent));assert.equal(get('stat-value-1').text,String(data.disciple.alchemy));assert.equal(get('stat-value-2').text,String(data.disciple.luck));
     assert.ok(get('trait-body').y+get('trait-body').h<get('affinity-rule').y);
     assert.ok(get('role-label-0').y+get('role-label-0').h<get('roster-back').y);
     assert.ok(!get('top-paper'));assert.equal(await page.locator('[data-action="resource"]').count(),0);
     await page.screenshot({path:`docs/screenshots/disciple_style_${variant}_${name}.png`});
     await click('roster');
   }
 }
 await page.goto('http://127.0.0.1:4173/?disciple=d2');await page.waitForSelector('html[data-ready="true"]');
 assert.equal(await page.evaluate(()=>window.home.selectedId),'d2');
 assert.equal(await page.evaluate(()=>window.home.disciples.state.tokens),5);
 assert.deepEqual(errors,[]);console.log('PASS visual layouts: female/male art, live attributes, no hidden header buttons, scroll sections and footer bounds at three viewport sizes; direct preview preserves save data.');
}finally{await browser.close();}
