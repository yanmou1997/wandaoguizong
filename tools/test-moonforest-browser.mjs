import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';

await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',sourcemap:true,tsconfig:'tsconfig.check.json'});
const folder=process.env.QINGYUN_MOONFOREST_SHOTS??'temp/moonforest-browser-review';fs.mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const errors=[],missing=[],reviews=[];
try{
 for(const [width,height,name,capsule] of [[750,1334,'reference',false],[390,844,'long-phone',true],[375,600,'short-phone',true]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});
  page.on('pageerror',e=>errors.push(`${name}: ${e.message}`));
  page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))missing.push(r.url());});
  await page.goto('http://127.0.0.1:4173/?full&view=dungeon'+(capsule?'&capsule':''));
  await page.waitForSelector('html[data-ready="true"]');
  const tap=async action=>{await page.waitForFunction(()=>Date.now()>=home.lockUntil);await page.locator(`[data-action="${action}"]`).first().click();await page.waitForTimeout(220);};
  const locked=await page.evaluate(()=>home.layout().find(e=>e.id==='dungeon-card-nascent_soul').action);
  assert.equal(locked,undefined);
  await page.evaluate(()=>{const h=home;h.adventure.state.training.d1={...h.adventure.cultivation('d1'),majorRealm:'nascent_soul',stage:'early',cultivationExpRequired:8700};h.onChange();});
  await tap('rogue:dungeon:nascent_soul');
  const prep=await page.evaluate(()=>{const items=home.layout();return {title:items.find(e=>e.id==='rogue-title').text,subtitle:items.find(e=>e.id==='rogue-subtitle').text,cta:items.find(e=>e.id==='rogue-enter-label').text,cards:items.filter(e=>e.id.startsWith('dungeon-card-')).length,unsafe:items.filter(e=>e.action&&e.action!=='blocked').filter(e=>{const r=e.hit??e;return r.x<0||r.y<0||r.x+r.w>750.01||r.y+r.h>home.height-home.bottom+.01;}).map(e=>e.id)};});
  assert.equal(prep.title,'幽月古林');assert.equal(prep.subtitle,'5分20秒挑战 · 单弟子出战');assert.equal(prep.cta,'进入幽月古林');assert.equal(prep.cards,4);assert.deepEqual(prep.unsafe,[]);
  await page.screenshot({path:`${folder}/${name}-selection.png`});
  await tap('rogue:start');
  assert.equal(await page.evaluate(()=>home.rogue.run.dungeonId),'nascent_soul');
  const before=await page.evaluate(()=>home.rogue.run.x);await page.keyboard.down('d');await page.waitForTimeout(240);await page.keyboard.up('d');assert.ok(await page.evaluate(()=>home.rogue.run.x)>before);
  await page.screenshot({path:`${folder}/${name}-forest.png`});
  await page.evaluate(()=>{
   const r=home.rogue.run;r.invulnerable=Infinity;r.attackClock=Infinity;r.level=50;r.choices=[];
   r.time=r.dungeon.bossAt-.04;r.update(.05);r.bossIntro=0;r.shake=0;
   const boss=r.boss;for(const e of r.enemies.items)if(e!==boss)e.active=false;
   for(const f of r.effects.items)f.active=false;for(const b of r.bullets.items)b.active=false;for(const p of r.pickups.items)p.active=false;
   r.x=1200;r.y=1240;boss.x=1100;boss.y=1200;boss.bornAt=0;
   r.reviewStep=r.update.bind(r);r.update=()=>{};home.onChange();
  });
  const scene=async(kind,phase,elapsed,label)=>{
   const state=await page.evaluate(({kind,phase,elapsed})=>{
    const r=home.rogue.run,b=r.boss;r.cancelMoonFoxCast();r.x=1200;r.y=1240;b.x=1100;b.y=1200;b.phasePause=0;b.phaseShown=phase===2;b.hp=b.maxHp*(phase===2?.4:1);b.bossSkill=['boomerang','sweep','orbit'].indexOf(kind);r.beginMoonFoxCast(b);
    for(let n=0;n<Math.round(elapsed/.01);n++)r.reviewStep(.01);
    home.onChange();const world=home.rogue.world(home.height),hud=home.layout();
    return {cast:r.moonFoxCast.kind,phase:r.moonFoxCast.phase,blades:r.moonBlades.filter(b=>b.active).length,atlas:world.find(e=>e.id==='mob-'+b.id).image,crop:world.find(e=>e.id==='mob-'+b.id).crop.x,arena:world.find(e=>e.id==='arena').image,bossName:hud.find(e=>e.id==='boss-name').text,ids:world.map(e=>e.id),finite:world.every(e=>[e.x,e.y,e.w,e.h].every(Number.isFinite))};
   },{kind,phase,elapsed});
   assert.equal(state.cast,kind);assert.equal(state.phase,phase);assert.equal(state.atlas,'moonFoxAtlas');assert.equal(state.crop,phase===2?.5:0);assert.equal(state.arena,'moonForest');assert.equal(state.finite,true);assert.equal(new Set(state.ids).size,state.ids.length);assert.ok(state.bossName.includes(phase===2?'血月':'幽月狐君'));
   if(kind==='orbit')assert.equal(state.blades,4);if(kind==='boomerang')assert.equal(state.blades,phase===2?3:2);
   await page.screenshot({path:`${folder}/${name}-${label}.png`});reviews.push({name,label,...state,ids:undefined});
  };
  await scene('boomerang',1,1.1,'double-moon');await scene('sweep',1,.45,'tail-warning');await scene('orbit',1,1.8,'moon-wheel');await scene('orbit',2,1.8,'bloodmoon');
  await page.close();
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 fs.writeFileSync(`${folder}/review.json`,JSON.stringify({errors,missing,reviews},null,2)+'\n');
 console.log('PASS moon forest browser: three viewport entry/realm/layout/movement checks and twelve real-state boss skill captures, matching atlas/collision state, no script or asset errors. '+folder);
}finally{await browser.close();}
