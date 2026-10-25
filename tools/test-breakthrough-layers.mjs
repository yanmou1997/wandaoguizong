import {seedDungeonClears} from './breakthrough-fixture.mjs';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';

await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',tsconfig:'tsconfig.check.json'});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const dir='temp/breakthrough-layer-review';fs.mkdirSync(dir,{recursive:true});
const failures=[];
try{
 for(const [width,height] of [[512,1108],[375,600],[390,844]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
  page.on('pageerror',error=>failures.push(`${width}x${height}: ${error.message}`));
  await page.goto('http://127.0.0.1:4173/?full=1&capsule=1&view=disciple');
  await page.waitForSelector('html[data-ready="true"]');
  await page.evaluate(seedDungeonClears);
  await page.evaluate(()=>{
   const h=window.home;h.adventure.state.training.d2={majorRealm:'nascent_soul',stage:'late',cultivationExp:10500,cultivationExpRequired:10500,cultivationOverflow:0,breakthroughInsightBonus:.05};
   h.alchemy.state.stones=36053;h.alchemy.state.herbs=644;h.alchemy.state.inventory.break.良品=1;
   h.lockUntil=0;h.activate('detail:d2');h.lockUntil=0;h.activate('cultivate:d2');h.lockUntil=0;h.activate('breakthrough:open');
  });
  await page.waitForTimeout(200);
  const problems=await page.evaluate(()=>{
   const items=home.layout(),byId=id=>items.find(e=>e.id===id),errors=[],overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
   const order=['SceneBackground','Portrait','PortraitAmbientFX','ContentBackground','ContentText','FunctionalUI','Decoration','TransitionFX','SystemSafeArea'];
   if(items.some((e,i)=>i&&order.indexOf(e.layer)<order.indexOf(items[i-1].layer)))errors.push('layer order');
   for(const name of ['disciple-scene-bg','break-hero-art','BreakthroughChanceRing','break-chance-panel','break-cost-paper','break-begin'])if(!byId(name))errors.push(name+' missing');
   const hero=byId('break-hero-art'),paper=byId('break-paper'),ring=byId('BreakthroughChanceRing');
   if(hero.image!=='breakthroughCultivator'||hero.image===byId('disciple-scene-bg').image||hero.fadeBottom)errors.push('generic portrait must use transparent sprite without opaque mask bands');
   const mist=byId('break-portrait-mist-0');
   if(!mist||mist.y>=paper.y||paper.y-mist.y<55)errors.push('portrait-paper mist blend missing');
   for(const id of ['break-basis','break-talent','break-source-0','break-source-1','break-source-2'])if(overlap(byId(id),ring))errors.push(id+' overlaps chance ring');
   if(items.filter(e=>e.id==='break-chance-panel').length!==1)errors.push('multiple chance backplates');
   if(overlap(byId('break-chance-panel'),byId('break-cost-paper'))||overlap(byId('break-cost-paper'),byId('break-begin')))errors.push('modules overlap');
   if(items.some(e=>e.layer==='Decoration'&&e.action))errors.push('interactive decoration');
   if(byId('disciple-header-plaque').x+byId('disciple-header-plaque').w>540)errors.push('header enters capsule area');
   for(const e of items.filter(e=>e.action&&e.action!=='blocked'))if(e.y+e.h>home.height-home.bottom+.01)errors.push(e.id+' enters bottom safe area');
   return errors;
  });
  assert.deepEqual(problems,[],`${width}x${height} layer geometry`);
  await page.screenshot({path:`${dir}/${width}x${height}.png`});
  await page.locator('[data-action="breakthrough:pill:2"]').click();
  assert.equal(await page.evaluate(()=>home.breakthroughPill),'良品');
  await page.locator('[data-action="breakthrough:back"]').first().click();
  assert.equal(await page.evaluate(()=>home.breakthroughOpen),false);
  await page.close();
 }
 assert.deepEqual(failures,[]);
 console.log('PASS breakthrough layers: 512×1108, short and tall phones; transparent portrait, mist, chance columns, panel spacing, safe area and touches.');
}finally{await browser.close();}
