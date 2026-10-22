import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';

await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',sourcemap:true,tsconfig:'tsconfig.check.json'});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage({viewport:{width:390,height:694},deviceScaleFactor:1}),errors=[],folder='docs/screenshots/tribulation-20261021';
 page.on('pageerror',error=>errors.push(error.message));
 page.on('response',response=>{if(response.status()>=400&&/thunder-abyss-arena|heavenly-thunder-kun/.test(response.url()))errors.push(`${response.status()} ${response.url()}`);});
 await page.goto('http://127.0.0.1:4173/?full&view=dungeon');await page.waitForSelector('html[data-ready="true"]');await mkdir(folder,{recursive:true});
 const prep=await page.evaluate(()=>{const old=home.adventure.cultivation('d1');home.adventure.state.training.d1={...old,majorRealm:'tribulation',stage:'early',cultivationExp:0,cultivationExpRequired:16800};home.rogue.action('rogue:dungeon:tribulation');home.onChange();const items=home.rogue.layout(56,home.height-32,home.height),cards=items.filter(e=>e.id.startsWith('dungeon-card-'));return {count:cards.length,selected:home.rogue.selectedDungeon,scene:items.find(e=>e.id==='dungeon-scene-tribulation')?.image,title:items.find(e=>e.id==='rogue-title')?.text,positions:cards.map(e=>[e.x,e.w]),unsafe:cards.filter(e=>e.x<0||e.x+e.w>750).map(e=>e.id)};});
 assert.equal(prep.count,4);assert.equal(prep.selected,'tribulation');assert.equal(prep.scene,'thunderAbyssArena');assert.equal(prep.title,'劫海天渊');assert.deepEqual(prep.unsafe,[]);for(let i=1;i<prep.positions.length;i++)assert.ok(prep.positions[i][0]>=prep.positions[i-1][0]+prep.positions[i-1][1],'cards overlap');
 await page.waitForTimeout(550);await page.screenshot({path:`${folder}/preparation.png`});
 const stage=await page.evaluate(()=>{home.rogue.action('rogue:start');const run=home.rogue.run;if(!run)return {error:'start failed'};run.time=run.dungeon.bossAt+1;run.bossSpawned=true;run.bossIntro=0;run.attackClock=Infinity;run.invulnerable=Infinity;run.tribulationNextRift=Infinity;for(const e of run.enemies.items)e.active=false;const boss=run.spawn('boss',0);boss.x=run.x+125;boss.y=run.y+115;boss.bornAt=0;boss.bossSkill=1;boss.bossCooldown=0;run.update(.05);while(run.choices.length)run.choose(0);run.update=()=>{};home.onChange();const items=home.rogue.world(home.height);return {arena:items.find(e=>e.id==='arena')?.image,boss:items.find(e=>e.id==='mob-'+boss.id)?.image,platform:items.some(e=>e.id==='tribulation-platform-safe-label'),warning:items.some(e=>e.id.startsWith('tribulation-thunder-ground-')),duplicates:items.length-new Set(items.map(e=>e.id)).size};});
 assert.deepEqual(stage,{arena:'thunderAbyssArena',boss:'heavenlyThunderKun',platform:true,warning:true,duplicates:0});await page.waitForTimeout(600);await page.screenshot({path:`${folder}/boss-thunder.png`});
 assert.deepEqual(errors,[]);console.log('PASS seventh dungeon browser: seven cards, mobile art, safe platform and thunder warning.');
}finally{await browser.close();}
