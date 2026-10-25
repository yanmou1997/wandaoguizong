import {seedDungeonClears} from './breakthrough-fixture.mjs';
import {chromium} from 'playwright';
import {build} from 'esbuild';
import assert from 'node:assert/strict';
import fs from 'node:fs';
await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',sourcemap:true,tsconfig:'tsconfig.check.json'});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
fs.mkdirSync('temp',{recursive:true});const dir=fs.mkdtempSync('temp/cultivation-review-');
try{
 const page=await browser.newPage({viewport:{width:750,height:1334},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4173/?full=1&disciple=d1');await page.waitForSelector('html[data-ready="true"]');
  await page.evaluate(seedDungeonClears);
 await page.evaluate(()=>{const h=window.home;h.adventure.state.training.d1={majorRealm:'foundation',stage:'early',cultivationExp:2154,cultivationExpRequired:3300,cultivationOverflow:0,breakthroughInsightBonus:0};h.alchemy.state.stones=30871;h.alchemy.state.herbs=490;Object.assign(h.alchemy.state.inventory.qi,{凡品:2,良品:0,上品:0,极品:0});h.alchemy.state.inventory.body.凡品=1;h.adventure.state.artifacts=[{uid:'a1',id:'sword_qingming_sword_box',quality:'紫',obtainedAt:1000}];h.disciples.find('d1').artifactId='a1';h.adventure.state.nextArtifactSerial=2;h.onChange();});
 const shot=async name=>{await page.waitForTimeout(350);await page.screenshot({path:dir+'/'+name+'.png'});};
 const click=async action=>{await page.evaluate(()=>{window.home.lockUntil=0;});await page.locator(`[data-action="${action}"]`).first().click();await page.waitForTimeout(360);};
 await shot('detail');
 assert.equal(await page.evaluate(()=>home.layout().some(e=>/^(nav-|disciple-nav-)/.test(e.id))),false);
 assert.equal(await page.evaluate(()=>home.layout().filter(e=>e.action?.startsWith('equipment:open:')).length),6);
 assert.equal(await page.evaluate(()=>home.layout().find(e=>e.id==='disciple-header-back').action),'roster');
 await click('cultivate:d1');await shot('training');
 const before=await page.evaluate(()=>home.adventure.xp('d1'));await click('train:stone');assert.ok(await page.evaluate(()=>home.adventure.xp('d1'))>before);
 await page.waitForTimeout(1100);await click('training:back');assert.equal(await page.evaluate(()=>home.selectedId),'d1');
 await click('growth:d1');await shot('growth');
 await click('rogue:growth:body');const inventory=await page.evaluate(()=>home.alchemy.count('body'));await click('rogue:use:body');assert.equal(await page.evaluate(()=>home.alchemy.count('body')),inventory-1);
 await click('rogue:back');
 await page.evaluate(()=>{const h=home;h.adventure.state.training.d1={majorRealm:'nascent_soul',stage:'late',cultivationExp:10500,cultivationExpRequired:10500,cultivationOverflow:0,breakthroughInsightBonus:0};h.disciples.find('d1').talent=67;h.disciples.find('d1').trait='plain';Object.assign(h.alchemy.state.inventory.break,{凡品:0,良品:1,上品:0,极品:2});h.onChange();});
 await click('cultivate:d1');await click('breakthrough:open');await shot('breakthrough');
 assert.equal(await page.locator('[data-action="breakthrough:pill:1"]').count(),0);
 const chanceBefore=await page.evaluate(()=>parseInt(home.layout().find(e=>e.id==='break-chance').text));await click('breakthrough:pill:2');assert.equal(await page.evaluate(()=>parseInt(home.layout().find(e=>e.id==='break-chance').text)),chanceBefore+8);
 await page.evaluate(()=>{home.disciples.find('d1').trait='tribulationless_body';home.onChange();});await click('breakthrough:begin');await page.waitForTimeout(4400);await shot('success');
 assert.equal(await page.locator('[data-action="breakthrough:close-result"]').count(),1);await click('breakthrough:close-result');
 await click('training:back');
 for(const [width,height,name] of [[375,600,'short'],[390,844,'long']]){await page.setViewportSize({width,height});await shot('detail-'+name);await click('cultivate:d1');await shot('training-'+name);await click('training:back');await click('growth:d1');await shot('growth-'+name);await click('rogue:back');}
 assert.deepEqual(errors,[]);console.log('PASS cultivation browser: 5 screens, 3 viewport sizes, live resources, training spend/gain, pill consumption, stock selection, guaranteed breakthrough and return flow; no browser errors.');
}finally{await browser.close();}


