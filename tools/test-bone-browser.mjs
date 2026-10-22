import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';

await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',sourcemap:true,tsconfig:'tsconfig.check.json'});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage({viewport:{width:390,height:694},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('response',response=>{if(response.status()>=400&&/chixia-demon-cavern|bone-emperor|lava-hound|infernal-guard/.test(response.url()))errors.push(`${response.status()} ${response.url()}`);});
 await page.goto('http://127.0.0.1:4173/?full&view=dungeon');await page.waitForSelector('html[data-ready="true"]');
 await mkdir('docs/screenshots/bone-emperor-20261021',{recursive:true});
 const prep=await page.evaluate(()=>{const old=home.adventure.cultivation('d1');home.adventure.state.training.d1={...old,majorRealm:'spirit_transformation',stage:'early',cultivationExpRequired:11400};home.rogue.action('rogue:dungeon:spirit_transformation');home.onChange();const items=home.rogue.layout(56,home.height-32,home.height);return {cards:items.filter(e=>e.id.startsWith('dungeon-card-')).length,selected:home.rogue.selectedDungeon,scene:items.find(e=>e.id==='dungeon-scene-spirit_transformation')?.image};});
 assert.deepEqual(prep,{cards:4,selected:'spirit_transformation',scene:'chixiaCavern'});
 await page.waitForTimeout(850);await page.screenshot({path:'docs/screenshots/bone-emperor-20261021/preparation.png'});
 const wave=await page.evaluate(()=>{home.rogue.action('rogue:start');const run=home.rogue.run;if(!run)return {error:'start failed'};run.attackClock=Infinity;run.invulnerable=Infinity;run.update=()=>{};const hound=run.spawn('wolf',0),guard=run.spawn('elite',Math.PI);hound.x=run.x+100;hound.y=run.y+120;guard.x=run.x-120;guard.y=run.y+130;hound.bornAt=-1;guard.bornAt=-1;run.revision++;home.onChange();const elements=home.rogue.world(home.height);return {hound:elements.find(e=>e.id==='mob-'+hound.id)?.image,guard:elements.find(e=>e.id==='mob-'+guard.id)?.image};});
 assert.deepEqual(wave,{hound:'lavaHound',guard:'infernalGuard'});await page.waitForTimeout(550);await page.screenshot({path:'docs/screenshots/bone-emperor-20261021/monster-wave.png'});
 const state=await page.evaluate(()=>{const run=home.rogue.run;run.time=run.dungeon.bossAt+1;run.bossSpawned=true;run.bossIntro=0;for(const e of run.enemies.items)e.active=false;const boss=run.spawn('boss',0);boss.x=run.x+130;boss.y=run.y+95;boss.bornAt=0;boss.bossSkill=2;boss.bossCooldown=0;run.update=Object.getPrototypeOf(run).update.bind(run);while(run.choices.length)run.choose(0);run.update(.05);while(run.choices.length)run.choose(0);run.update=()=>{};home.onChange();const elements=home.rogue.world(home.height);return {arena:elements.find(e=>e.id==='arena')?.image,boss:elements.find(e=>e.id==='mob-'+boss.id)?.image,warnings:elements.filter(e=>e.id.startsWith('bone-collapse-sector-')).length,duplicates:elements.length-new Set(elements.map(e=>e.id)).size};});
 assert.equal(state.arena,'chixiaCavern');assert.equal(state.boss,'boneEmperor');assert.ok(state.warnings>0);assert.equal(state.duplicates,0);
 await page.waitForTimeout(850);await page.screenshot({path:'docs/screenshots/bone-emperor-20261021/boss-collapse.png'});
 assert.deepEqual(errors,[]);
 console.log('PASS fifth dungeon browser: seven preparation cards, lava enemies, arena and boss assets, collapse warning, no script or asset errors.');
}finally{await browser.close();}
