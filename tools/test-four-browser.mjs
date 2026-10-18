import {build} from 'esbuild';import {chromium} from 'playwright';import assert from 'node:assert/strict';
await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',sourcemap:true,tsconfig:'tsconfig.check.json'});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage({viewport:{width:750,height:1334}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const click=async action=>{await page.locator(`[data-action="${action}"]`).first().click();await page.waitForTimeout(310);};
 await page.goto('http://127.0.0.1:4173/?full&view=dungeon');await page.waitForSelector('html[data-ready="true"]');
 assert.equal(await page.locator('[data-action^="formation:"]').count(),0);assert.equal(await page.locator('[data-action^="battle:"]').count(),0);
 const paths=['剑修','儒修','御兽'];
 for(let i=0;i<3;i++){
  if(i){await click('rogue:menu:disciples');await click('rogue:select:d'+(i+1));}
  const setup=await page.evaluate(()=>home.rogue.layout(home.top,home.height-home.bottom,home.height));assert.ok(setup.some(e=>e.id==='rogue-realm-label'&&e.kind==='text'&&e.text.includes(paths[i])));
  const snapshot=await page.evaluate(()=>home.rogue.store.snapshot(home.rogue.selected));assert.equal(setup.find(e=>e.id==='rogue-stat-value-health').text,String(snapshot.maxHp));assert.equal(setup.find(e=>e.id==='rogue-stat-value-attack').text,String(snapshot.attack));
  await click('rogue:start');assert.equal(await page.evaluate(()=>home.rogue.run.snapshot.path),paths[i]);
  // Advance and observe in one browser task so short-lived VFX cannot expire
  // while Playwright waits for a wall-clock timeout on a loaded machine.
  const visual=await page.evaluate(()=>{const r=home.rogue.run;r.hp=r.maxHp;r.invulnerable=100;r.spawnClock=999;for(const m of r.enemies.items)m.active=false;const e=r.spawn('bear',0);e.x=r.x+100;e.y=r.y;e.hp=100000;e.maxHp=100000;r.attackClock=0;const seen={path:r.snapshot.path,bullets:0,seals:0,pets:0,hp:false,hud:false};for(let frame=0;frame<30;frame++){r.update(1/60);const w=home.rogue.world(home.height);seen.bullets=Math.max(seen.bullets,r.bullets.items.filter(b=>b.active&&b.kind==='sword').length);seen.seals=Math.max(seen.seals,w.filter(e=>e.id.startsWith('seal-ink-character-')).length);seen.pets=Math.max(seen.pets,w.filter(e=>e.id.startsWith('pet-')&&e.kind==='image').length);seen.hp||=w.some(e=>e.id.startsWith('mob-hp-fill-'));seen.hud||=home.layout().some(e=>e.id==='hud-condition');}return seen;});
  assert.ok(visual.hud);if(i===0)assert.ok(visual.bullets>0,JSON.stringify(visual));if(i===1)assert.ok(visual.seals>0,JSON.stringify(visual));if(i===2)assert.ok(visual.pets>0,JSON.stringify(visual));
  await page.evaluate(()=>{const r=home.rogue.run;r.xp=r.xpNeeded;});await page.waitForSelector('[data-action="rogue:upgrade:0"]');const choices=await page.evaluate(()=>home.rogue.run.choices);assert.equal(choices.length,3);assert.equal(new Set(choices.map(c=>c.routeId)).size,3);assert.ok(choices.some(c=>c.path===paths[i]));await click('rogue:upgrade:0');assert.ok(await page.evaluate(()=>Object.keys(home.rogue.run.routeLevels).length===1));
  if(i===0){await page.evaluate(()=>{const r=home.rogue.run;r.hp=100000;r.invulnerable=100;r.xp=0;for(const m of r.enemies.items)m.active=false;for(let j=0;j<40;j++){const m=r.spawn(j%4?'wolf':'archer');m.x=r.x+Math.cos(j*2.4)*(70+j*2);m.y=r.y+Math.sin(j*2.4)*(70+j*2);m.hp=100000;m.maxHp=100000;}r.spawnClock=999;});const perf=await page.evaluate(()=>new Promise(resolve=>{const frames=[];let start=performance.now(),last=start;function frame(now){frames.push(now-last);last=now;if(now-start<3000)requestAnimationFrame(frame);else resolve({fps:Math.round(frames.length*1000/(now-start)),p95:frames.sort((a,b)=>a-b)[Math.floor(frames.length*.95)],enemies:home.rogue.run.enemies.items.filter(e=>e.active).length});}requestAnimationFrame(frame);}));assert.ok(perf.fps>=30,JSON.stringify(perf));console.log('40-enemy cap three-path browser stress:',perf);}
  await click('rogue:pause');await click('rogue:exit');await click('rogue:exit');await click('rogue:settle');assert.equal(await page.evaluate(()=>home.rogue.run),null);
 }
 await page.reload();await page.waitForSelector('html[data-ready="true"]');assert.deepEqual(await page.evaluate(()=>home.disciples.state.disciples.slice(0,3).map(d=>d.path)),paths);
 for(const [width,height] of [[375,667],[390,844],[1080,2400]]){await page.setViewportSize({width,height});for(const view of ['home','disciple','alchemy','exploration','dungeon']){await page.goto('http://127.0.0.1:4173/?full&view='+view);await page.waitForSelector('html[data-ready="true"]');const layout=await page.evaluate(()=>home.layout());assert.ok(layout.every(e=>[e.x,e.y,e.w,e.h].every(Number.isFinite)));}}
 assert.deepEqual(errors,[]);console.log('PASS browser: 3 selectable paths, distinct base VFX, upgrade cards, 40 normal enemy cap, first-stage result, save reload and mobile layouts; no screenshots or video.');
}finally{await browser.close();}




