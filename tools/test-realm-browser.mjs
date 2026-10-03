import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';

await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',sourcemap:true,tsconfig:'tsconfig.check.json'});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage({viewport:{width:750,height:1334}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4173/?full&view=dungeon');await page.waitForSelector('html[data-ready="true"]');
 const initially=await page.evaluate(()=>home.rogue.layout(home.top,home.height-home.bottom,home.height));
 assert.ok(initially.some(e=>e.id==='dungeon-card-qi_refining'&&e.action==='rogue:dungeon:qi_refining'));
 assert.ok(initially.some(e=>e.id==='dungeon-card-foundation'&&!e.action));
 await page.evaluate(()=>{const state=home.adventure.cultivation('d1');home.adventure.state.training.d1={...state,majorRealm:'foundation',stage:'early',cultivationExpRequired:3300};home.rogue.action('rogue:dungeon:foundation');});
 assert.equal(await page.evaluate(()=>home.rogue.selectedDungeon),'foundation');
 await page.locator('[data-action="rogue:start"]').click();
 assert.deepEqual(await page.evaluate(()=>({id:home.rogue.run.dungeonId,duration:home.rogue.run.dungeon.duration})),{id:'foundation',duration:240});
 await page.evaluate(()=>{home.rogue.action('rogue:exit');home.rogue.action('rogue:exit');home.rogue.action('rogue:settle');const state=home.adventure.cultivation('d1');home.adventure.state.training.d1={...state,majorRealm:'golden_core',stage:'early',cultivationExpRequired:6000};home.rogue.action('rogue:dungeon:golden_core');});
 await page.locator('[data-action="rogue:start"]').click();
 const golden=await page.evaluate(()=>{const r=home.rogue.run;r.attackClock=999;r.time=204.96;r.update(.05);return {id:r.dungeonId,duration:r.dungeon.duration,elites:r.enemies.items.filter(e=>e.active&&e.waveElite).map(e=>e.eliteRole),hud:home.rogue.layout(home.top,home.height-home.bottom,home.height).find(e=>e.id==='hud-condition')?.text};});
 assert.equal(golden.id,'golden_core');assert.equal(golden.duration,300);assert.deepEqual(golden.elites.sort(),['melee','ranged']);assert.ok(golden.hud.includes('04:00'));
 const trap=await page.evaluate(()=>{const r=home.rogue.run;if(r.choices.length)r.choose(0);r.x=750;r.y=520;r.update(.05);const world=home.rogue.world(home.height);return {slow:r.trapSlow,trap:world.some(e=>e.id==='trap-outer-0'),indicator:world.some(e=>e.id==='trap-slow-ring')}});
 assert.ok(trap.slow>0&&trap.trap&&trap.indicator,JSON.stringify(trap));
 assert.deepEqual(errors,[]);
 console.log('PASS realm browser: realm-gated cards, Foundation/Golden entry, five-minute HUD, double elite and trap feedback.');
}finally{await browser.close();}
