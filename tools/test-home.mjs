import {seedDungeonClears} from './breakthrough-fixture.mjs';
import {chromium} from 'playwright';
import {build} from 'esbuild';
import assert from 'node:assert/strict';
import fs from 'node:fs';

await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',sourcemap:true,tsconfig:'tsconfig.check.json'});
// Regression runs must not overwrite archived review screenshots or contend
// with an image viewer holding an earlier PNG open on Windows.
fs.mkdirSync('temp',{recursive:true});
const output=fs.mkdtempSync('temp/home-review-');
const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser=await chromium.launch({headless:true,executablePath:fs.existsSync(chrome)?chrome:undefined});
const errors=[];
const modules=['disciple','alchemy','exploration','dungeon'];
async function checkNoNavigation(page,label){
 const snapshot=await page.evaluate(()=>({items:home.layout(),bottom:home.height-home.bottom}));
 assert.ok(!snapshot.items.some(e=>/^(nav-|disciple-nav-)/.test(e.id)),`${label}: old navigation remains`);
 assert.equal(await page.locator('button[data-id^="nav-"],button[data-id^="disciple-nav-"]').count(),0,`${label}: old navigation hit targets remain`);
 assert.ok(snapshot.items.some(e=>e.action==='nav:home'),`${label}: return to home missing`);
 const controls=snapshot.items.filter(e=>e.action&&e.action!=='blocked');
 for(const e of controls){const hit=e.hit??e;assert.ok(hit.h>0&&hit.y+hit.h<=snapshot.bottom+.01,`${label}: ${e.id} extends into bottom safe area`);}
}
try{
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
 page.on('pageerror',error=>errors.push(error.message));
 const ready=()=>page.waitForSelector('html[data-ready="true"]');
 const settled=()=>page.waitForFunction(()=>Date.now()>=home.lockUntil);
 const click=async action=>{await page.locator(`button[data-action="${action}"]`).first().click();await settled();};
 const clickId=async id=>{await page.locator(`button[data-id="${id}"]`).click();await settled();};
 const state=()=>page.evaluate(()=>({screen:home.screen,training:home.training,modal:home.modal,trainingId:home.trainingId,count:home.disciples.state.disciples.length,tokens:home.disciples.state.tokens}));
 const item=id=>page.evaluate(id=>home.layout().find(e=>e.id===id),id);
 const shot=async name=>{await settled();if((await state()).screen==='home'&&!(await state()).modal)await checkHome(name);await page.waitForTimeout(240);await page.screenshot({path:`${output}/${name}.png`});};
 const checkHome=async label=>{
  const snapshot=await page.evaluate(()=>({items:home.layout(),height:home.height,top:home.top,bottom:home.bottom,screen:home.screen}));
  assert.equal(snapshot.screen,'home',label);
  const ids=snapshot.items.map(e=>e.id);
  const sky=snapshot.items.find(e=>e.id==='home-sky'),landscape=snapshot.items.find(e=>e.id==='landscape'),foreground=snapshot.items.find(e=>e.id==='home-foreground');
  assert.equal(sky?.y,0,`${label}: scenic sky must reach the screen top`);
  assert.equal(sky.y+sky.h,landscape.y,`${label}: gap between sky and landscape`);
  assert.ok(Math.abs(landscape.y+landscape.h-foreground.y)<.01,`${label}: gap above foreground`);
  assert.equal(foreground.y+foreground.h,snapshot.height,`${label}: background must cover the bottom inset`);
  assert.ok([sky,landscape,foreground].every(e=>e.kind==='image'&&e.image==='sect'&&!e.transition),`${label}: background must not slide or fade away from screen edges`);
  assert.equal(new Set(ids).size,ids.length,`${label}: duplicate scene element`);
  assert.ok(!snapshot.items.some(e=>e.id.startsWith('nav-')||e.id.startsWith('card-')||e.id==='training-entry'||e.id==='guide'||e.id.startsWith('guide-')),`${label}: removed home UI remains in scene`);
  assert.ok(!snapshot.items.some(e=>e.action==='guide'||e.action==='training:open'||e.action?.startsWith('card:')),`${label}: removed entry retains a hit target`);
  for(const module of modules){
   assert.equal(snapshot.items.find(e=>e.id==='hotspot-'+module)?.action,'module:'+module,`${label}: ${module} building route`);
   assert.ok(snapshot.items.find(e=>e.id==='hotspot-status-'+module)?.text?.trim(),`${label}: ${module} status missing`);
  }
  const controls=snapshot.items.filter(e=>e.action&&e.action!=='blocked');
  for(const e of controls){
   const hit=e.hit??e;
   assert.ok([hit.x,hit.y,hit.w,hit.h].every(Number.isFinite)&&hit.w>0&&hit.h>0,`${label}: invalid ${e.id} target`);
   assert.ok(hit.x>=0&&hit.x+hit.w<=750.01&&hit.y>=snapshot.top-8.01&&hit.y+hit.h<=snapshot.height-snapshot.bottom+.01,`${label}: ${e.id} escapes safe area`);
   assert.ok(e.opacity!==0,`${label}: invisible ${e.id} target`);
  }
  for(let i=0;i<controls.length;i++)for(let j=i+1;j<controls.length;j++){
   const a=controls[i].hit??controls[i],b=controls[j].hit??controls[j];
   assert.ok(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)<=.01||Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)<=.01,`${label}: ${controls[i].id} overlaps ${controls[j].id}`);
  }
  assert.equal(await page.locator('#controls button').count(),controls.length,`${label}: stale browser target`);
  const covered=await page.locator('#controls button').evaluateAll(buttons=>buttons.flatMap(button=>{
   const r=button.getBoundingClientRect(),top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
   return top===button?[]:[`${button.dataset.id} is covered by ${top?.getAttribute('data-id')??top?.tagName}`];
  }));
  assert.deepEqual(covered,[],`${label}: overlapping click targets`);
 };
 await page.goto('http://127.0.0.1:4173/?full&capsule');await ready();await clickId('modal-help-close');await checkHome('fresh');await shot('home-long');

 // Exercise the visible building targets and the return controls users actually see.
 for(const module of modules){
  await clickId('hotspot-'+module);assert.equal((await state()).screen,module);
  assert.equal(await page.locator('button[data-id^="hotspot-"]').count(),0,'home targets must leave with the home scene');
  await checkNoNavigation(page,module);await shot(module+'-long');
  await click('nav:home');await checkHome('return from '+module);
 }

 const before=await state();await clickId('recruit');assert.equal((await state()).modal.kind,'recruit');
 const coveredBuilding=page.locator('button[data-id="hotspot-disciple"]');
 if(await coveredBuilding.count())assert.equal(await coveredBuilding.isDisabled(),true,'modal blocks buildings behind it');
 const candidates=await page.evaluate(()=>home.disciples.candidates());await shot('recruit');
 await click('close');assert.equal((await state()).tokens,before.tokens);
 await clickId('recruit');assert.deepEqual(await page.evaluate(()=>home.disciples.candidates()),candidates,'cancel preserves the offered candidates');
 await click('candidate:1');await click('confirm-recruit');
 assert.equal((await state()).count,before.count+1);assert.equal((await state()).tokens,before.tokens-1);assert.equal((await state()).modal.kind,'result');
 assert.equal(await page.evaluate(id=>home.disciples.find(id)?.name,candidates[1].id),candidates[1].name);await shot('recruit-result');
 await click('view-recruited');assert.equal((await state()).trainingId,candidates[1].id);
 await click('training:back');await click('roster');await click('nav:home');
 assert.match((await item('hotspot-status-disciple')).text,new RegExp(`${before.count+1}\\s*/\\s*8`));
 assert.equal((await item('recruit')).action,'recruit','tutorial suggestions never replace recruitment');
 assert.ok(await item('home-next-action'),'tutorial next step is separate from recruitment');
 await clickId('recruit');assert.equal((await state()).modal.kind,'recruit');await click('close');

 // A task's running and claimable states must update at its building, while recruitment stays available.
 await clickId('hotspot-alchemy');await page.evaluate(()=>{home.alchemy.random=()=>0;});
 await click('alchemy-start');await click('alchemy-confirm');await click('nav:home');
 const brewing=(await item('hotspot-status-alchemy')).text;assert.match(brewing,/\d|炼|进行/);
 await page.evaluate(()=>{const j=home.alchemy.state.job,duration=j.endsAt-j.startedAt;j.startedAt=Date.now()-duration-1000;j.endsAt=Date.now()-1000;home.tick(Date.now());home.onChange();});
 assert.notEqual((await item('hotspot-status-alchemy')).text,brewing);assert.match((await item('hotspot-status-alchemy')).text,/领取|已成|完成/);
 assert.equal((await item('recruit')).action,'recruit');await shot('home-alchemy-ready');
 await clickId('recruit');assert.equal((await state()).modal.kind,'recruit');await click('close');
 await clickId('home-next-action');assert.equal((await state()).screen,'alchemy');await click('alchemy-collect');await click('close');await click('nav:home');
 assert.doesNotMatch((await item('hotspot-status-alchemy')).text,/领取/);

 await clickId('hotspot-exploration');await click('squad:0');await click('pick:d1');await click('explore:start');await click('nav:home');
 const travelling=(await item('hotspot-status-exploration')).text;assert.match(travelling,/\d|游历|进行/);
 await page.evaluate(()=>{const j=home.adventure.state.expedition,delta=Date.now()-j.endsAt-1000;j.startedAt+=delta;j.endsAt+=delta;for(const event of j.events)event.at+=delta;home.tick(Date.now());home.onChange();});
 assert.notEqual((await item('hotspot-status-exploration')).text,travelling);assert.match((await item('hotspot-status-exploration')).text,/领取|归来|完成/);
 assert.equal((await item('recruit')).action,'recruit');await shot('home-exploration-ready');
 await clickId('home-next-action');assert.equal((await state()).screen,'exploration');await click('explore:collect');await click('explore:adjust');await click('nav:home');
 assert.doesNotMatch((await item('hotspot-status-exploration')).text,/领取/);

 await page.evaluate(seedDungeonClears);
 await page.evaluate(()=>{home.tutorialStage=5;home.adventure.run(()=>{home.adventure.state.training.d1={majorRealm:'qi_refining',stage:'late',cultivationExp:2400,cultivationExpRequired:2400,cultivationOverflow:0,breakthroughInsightBonus:0};home.alchemy.state.stones=10000;home.alchemy.state.herbs=1000;return 'breakthrough ready';});home.onChange();});
 assert.equal((await item('home-next-action')).action,'breakthrough:d1');assert.equal((await item('recruit')).action,'recruit');await shot('home-breakthrough-ready');
 await clickId('home-next-action');assert.equal(await page.evaluate(()=>home.breakthroughOpen),true);assert.equal((await state()).trainingId,'d1');
 await click('breakthrough:back');await click('training:back');await click('nav:home');

 // Empty tokens and a full roster have distinct, useful behavior.
 await page.evaluate(()=>{home.adventure.run(()=>{home.disciples.state.tokens=0;return 'empty';});home.onChange();});
 await clickId('recruit');assert.equal((await state()).modal.kind,'recruit');assert.equal(await page.locator('button[data-action="confirm-recruit"]').isDisabled(),true);await click('close');
 await page.evaluate(()=>{home.adventure.run(()=>{home.disciples.state.tokens=40;return 'funded';});while(home.disciples.state.disciples.length<8){const result=home.disciples.recruit(0);if(!result.ok)throw Error(result.message);}home.onChange();});
 assert.equal((await state()).count,8);assert.match((await item('hotspot-status-disciple')).text,/8\s*\/\s*8/);await shot('home-full-roster');
 await clickId('recruit');assert.equal((await state()).screen,'disciple');assert.equal((await state()).modal,null);await click('nav:home');
 await page.reload();await ready();assert.equal((await state()).count,8,'new roster persists');await checkHome('reloaded full roster');
 await page.close();

 for(const [name,width,height] of [['short',375,600],['standard',375,667],['long',390,844],['wide',414,896]]){
  const mobile=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});mobile.on('pageerror',error=>errors.push(error.message));
  await mobile.goto('http://127.0.0.1:4173/?full&capsule');await mobile.waitForSelector('html[data-ready="true"]');
  await mobile.locator('button[data-id="modal-help-close"]').click();await mobile.waitForFunction(()=>Date.now()>=home.lockUntil);
  const problems=await mobile.evaluate(()=>{
   const items=home.layout(),issues=[],controls=items.filter(e=>e.action&&e.action!=='blocked');
   for(const e of controls){const h=e.hit??e;if(h.x<0||h.x+h.w>750.01||h.y<home.top-8.01||h.y+h.h>home.height-home.bottom+.01)issues.push(e.id+' outside safe area');}
   for(let i=0;i<controls.length;i++)for(let j=i+1;j<controls.length;j++){const a=controls[i].hit??controls[i],b=controls[j].hit??controls[j];if(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>.01&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>.01)issues.push(controls[i].id+' overlaps '+controls[j].id);}
   for(const b of document.querySelectorAll('#controls button')){const r=b.getBoundingClientRect();if(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)!==b)issues.push(b.dataset.id+' covered');}
   if(items.some(e=>e.id.startsWith('nav-')||e.id.startsWith('card-')||e.id==='guide'||e.id==='training-entry'))issues.push('removed element');
   return issues;
  });
  assert.deepEqual(problems,[],name);await mobile.waitForTimeout(240);await mobile.screenshot({path:`${output}/home-${name}.png`});
  for(const module of modules){await mobile.locator(`button[data-id="hotspot-${module}"]`).click();await mobile.waitForFunction(()=>Date.now()>=home.lockUntil);assert.equal(await mobile.evaluate(()=>home.screen),module);await checkNoNavigation(mobile,name+' '+module);await mobile.screenshot({path:`${output}/${module}-${name}.png`});await mobile.locator('button[data-action="nav:home"]').first().click();await mobile.waitForFunction(()=>Date.now()>=home.lockUntil);}
  await mobile.close();
 }
 assert.deepEqual(errors,[]);
 console.log('PASS home upgrade: full-bleed scenic sky, all four child pages without bottom navigation, visible returns, independent recruitment and suggestions, live task status, capacity/zero-token handling, save reload, four phone safe areas and screenshots.');
}finally{await browser.close();}
