import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';

await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',sourcemap:true,tsconfig:'tsconfig.check.json'});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage({viewport:{width:390,height:694},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto('http://127.0.0.1:4173/?full&view=dungeon');
 await page.waitForSelector('html[data-ready="true"]');
 const state=await page.evaluate(()=>{
  const old=home.adventure.cultivation('d1');
  home.adventure.state.training.d1={...old,majorRealm:'foundation',stage:'early',cultivationExpRequired:3300};
  home.rogue.action('rogue:dungeon:foundation');home.rogue.action('rogue:start');
  const run=home.rogue.run;run.attackClock=Infinity;run.invulnerable=Infinity;run.time=195;run.bossSpawned=true;
  const boss=run.spawn('boss',0);boss.x=run.x+140;boss.y=run.y+110;boss.bornAt=0;boss.bossCooldown=0;
  while(run.choices.length)run.choose(0);run.paused=false;run.xp=0;run.orbs.items.forEach(orb=>orb.active=false);run.update(.05);
  while(run.choices.length)run.choose(0);run.paused=false;run.xp=0;run.orbs.items.forEach(orb=>orb.active=false);run.update=()=>{};
  const elements=home.rogue.world(home.height);
  return {arena:elements.find(e=>e.id==='arena')?.image,boss:elements.find(e=>e.id==='mob-'+boss.id)?.image,
   warnings:elements.filter(e=>e.id.startsWith('tiger-lane-')).length,duplicates:elements.length-new Set(elements.map(e=>e.id)).size};
 });
 assert.equal(state.arena,'blackWindArena');assert.equal(state.boss,'windTiger');assert.ok(state.warnings>0);assert.equal(state.duplicates,0);assert.deepEqual(errors,[]);
 await mkdir('docs/screenshots/blackwind-20261021',{recursive:true});
 await page.screenshot({path:'docs/screenshots/blackwind-20261021/browser-boss.png'});
 console.log('PASS Black Wind browser: arena, tiger, visible triple-pounce warning, unique draw ids and no script errors.');
}finally{await browser.close();}
