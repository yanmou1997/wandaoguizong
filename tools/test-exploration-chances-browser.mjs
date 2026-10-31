import assert from 'node:assert/strict';
import fs from 'node:fs';
import {build} from 'esbuild';
import {chromium} from 'playwright';

await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',sourcemap:true,tsconfig:'tsconfig.check.json'});
const output='temp/exploration-chances-review';fs.mkdirSync(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const errors=[];
try{
 const context=await browser.newContext(),page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
 await page.setViewportSize({width:390,height:844});await page.goto('http://127.0.0.1:4173/?full&view=exploration');await page.waitForSelector('html[data-ready="true"]');
 await page.evaluate(()=>{home.finishWelcome();home.modal=null;home.lockUntil=0;home.adventure.setTeamMember('squad',0,'d1');home.onChange();});
 const click=async action=>{await page.waitForFunction(()=>Date.now()>=home.lockUntil);await page.locator(`[data-action="${action}"]`).first().click();};
 const count=()=>page.evaluate(()=>home.adventure.explorationChances().count);
 for(const [width,height]of [[375,667],[390,844],[414,896]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(120);
  const state=await page.evaluate(()=>({items:home.layout(),height:home.height,bottom:home.bottom}));
  const chance=state.items.find(e=>e.id==='explore-chances-panel'),maps=state.items.filter(e=>e.action?.startsWith('map:'));
  assert.ok(maps.every(e=>e.y>=chance.y+chance.h),'chance row does not overlap map controls');
  const actions=state.items.filter(e=>e.action&&e.action!=='blocked'),overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  for(let i=0;i<actions.length;i++)for(let j=i+1;j<actions.length;j++)assert.ok(!overlap(actions[i].hit??actions[i],actions[j].hit??actions[j]),actions[i].id+' overlaps '+actions[j].id);
  for(const id of ['explore-chances-count','explore-chances-recovery','explore-share','explore-main']){const item=state.items.find(e=>e.id===id);assert.ok(item.y>=0&&item.y+item.h<=state.height-state.bottom,id+' stays inside the safe area');}
  await page.screenshot({path:`${output}/full-${width}x${height}.png`});
 }
 assert.equal(await count(),5);
 assert.equal(await page.evaluate(()=>home.layout().find(e=>e.id==='explore-chances-count').text),'探索机会 5/5');
 await click('explore:start');assert.equal(await count(),4);
 const finish=async()=>{
  await page.evaluate(()=>{
   const a=home.adventure,old=a.state.expedition;
   if(!old)throw Error('missing journey');
   const shift=old.endsAt-Date.now()+1;
   a.run(()=>{const job=a.state.expedition;job.startedAt-=shift;job.endsAt-=shift;for(const event of job.events)event.at-=shift;return 'fast-forward journey';});home.lockUntil=0;home.onChange();
  });
  await click('explore:collect');await page.waitForFunction(()=>!!home.receipt?.exploration);
 };
 for(let remaining=3;remaining>=0;remaining--){
  await finish();await click('explore:again');assert.equal(await count(),remaining);
  assert.equal(await page.evaluate(()=>home.layout().find(e=>e.id==='explore-share-label').text),'转发 +1 次');
 }
 await finish();await click('explore:again');
 await page.waitForFunction(()=>!home.modal&&!home.receipt&&!home.adventure.state.expedition);
 await click('explore:chance-empty');assert.match(await page.evaluate(()=>home.toast),/探索机会不足/);
 await page.screenshot({path:`${output}/empty.png`});
 await click('explore:share');await page.waitForFunction(()=>!home.explorationSharing);assert.equal(await count(),0);assert.match(await page.evaluate(()=>home.toast),/微信小游戏/);
 // Mock only the platform callbacks; the button, controller, reward and storage are real.
 await page.evaluate(()=>{
  const hide=new Set(),show=new Set();window.shareReview={calls:0,leave:()=>{for(const fn of [...hide])fn();},resume:()=>{for(const fn of [...show])fn();}};
  window.wx={shareAppMessage:()=>window.shareReview.calls++,onHide:fn=>hide.add(fn),offHide:fn=>hide.delete(fn),onShow:fn=>show.add(fn),offShow:fn=>show.delete(fn)};
 });
 await click('explore:share');await page.waitForFunction(()=>home.explorationSharing);
 await page.evaluate(()=>{shareReview.leave();shareReview.resume();shareReview.resume();});await page.waitForFunction(()=>!home.explorationSharing);assert.equal(await count(),1);
 await page.reload();await page.waitForSelector('html[data-ready="true"]');assert.equal(await count(),1,'share reward survives reload');
 await page.evaluate(()=>{home.adventure.run(()=>{home.adventure.state.explorationChances={count:0,nextRecoveryAt:Date.now()+1500};return 'test upcoming recovery';});home.onChange();});
 await page.waitForFunction(()=>home.layout().find(e=>e.id==='explore-chances-count')?.text==='探索机会 1/5');
 assert.equal(await page.locator('[data-action="explore:start"]').count(),1,'departure unlocks as the recovery timer reaches zero');
 await page.screenshot({path:`${output}/recovered.png`});
 assert.deepEqual(errors,[]);console.log('PASS exploration chances browser: three phone sizes, isolated controls, both departures, empty-state feedback, WeChat return mock, persisted reward and live recovery. Screenshots: '+output);
}finally{await browser.close();}
