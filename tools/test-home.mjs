import { chromium } from 'playwright';
import { build } from 'esbuild';
import assert from 'node:assert/strict';
import fs from 'node:fs';
await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',sourcemap:true,tsconfig:'tsconfig.check.json'});
const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser=await chromium.launch({headless:true,executablePath:fs.existsSync(chrome)?chrome:undefined});
try {
const page=await browser.newPage({viewport:{width:750,height:1334},deviceScaleFactor:1});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const click=action=>page.locator(`[data-action="${action}"]`).first().click();
const state=()=>page.evaluate(()=>({modal:window.home.modal,toast:window.home.toast,music:window.home.music,sound:window.home.sound,bubble:window.home.bubble,screen:window.home.screen,selectedId:window.home.selectedId,sect:window.home.disciples.state}));
const ready=async()=>page.waitForSelector('html[data-ready="true"]');
const shot=async name=>{await page.waitForTimeout(240);await page.screenshot({path:`docs/screenshots/${name}.png`});};
await page.goto('http://127.0.0.1:4173/?full');await ready();
await shot('phase2_home');
for(const entry of ['module:disciple','card:disciple','nav:disciple']){await click(entry);assert.equal((await state()).screen,'disciple');await click('nav:home');}
await click('recruit');assert.equal((await state()).modal.kind,'recruit');assert.equal(await page.locator('[data-action="nav:disciple"]').isDisabled(),true);await shot('phase2_recruit');
await click('close');assert.equal((await state()).sect.tokens,5);
await click('recruit');await click('confirm-recruit');assert.equal((await state()).sect.tokens,4);assert.equal((await state()).sect.disciples.length,4);assert.equal((await state()).modal.kind,'result');await shot('phase2_recruit_result');
await click('view-recruited');assert.equal((await state()).selectedId,'d4');await shot('phase2_disciple_detail');
await click('roster');await shot('phase2_disciple_roster');
await click('nav:home');await click('resource');assert.ok((await state()).toast);assert.ok(await page.evaluate(()=>window.home.layout().some(e=>e.id==='toast-text')));
await click('nav:disciple');await click('detail:d1');await click('dismiss:d1');assert.equal((await state()).modal,null);assert.match((await state()).toast,/锁定/);
await click('roster');await click('detail:d2');await click('lock:d2');assert.equal((await state()).sect.disciples.find(d=>d.id==='d2').locked,true);
await click('lock:d2');await click('dismiss:d2');await click('close');assert.ok((await state()).sect.disciples.find(d=>d.id==='d2'));
await click('dismiss:d2');await shot('phase2_dismiss');await click('confirm-dismiss');assert.equal((await state()).sect.disciples.length,3);assert.equal((await state()).sect.tokens,4);
await page.reload();await ready();assert.equal((await state()).sect.tokens,4);assert.equal((await state()).sect.disciples.length,3);assert.ok(!(await state()).sect.disciples.some(d=>d.id==='d2'));
await click('nav:disciple');await click('filter:木');
const filtered=await page.evaluate(()=>window.home.layout().filter(e=>e.id.startsWith('disciple-d')).map(e=>e.action.slice(7)));
for(const id of filtered)assert.equal((await state()).sect.disciples.find(d=>d.id===id).root,'木');
await click('filter:全部');await click('sort');assert.equal(await page.evaluate(()=>window.home.sort),'天赋');
for(let i=0;i<4;i++){await click('recruit');await click('confirm-recruit');await click('close');}
assert.equal((await state()).sect.tokens,0);assert.equal((await state()).sect.disciples.length,7);
await click('page:next');assert.equal(await page.evaluate(()=>window.home.page),1);assert.equal(await page.locator('[data-action^="detail:"]').count(),3);
await click('page:prev');await click('recruit');await click('confirm-recruit');assert.match((await state()).toast,/招募令不足/);assert.equal((await state()).sect.disciples.length,7);
await click('nav:home');
const card=await page.evaluate(()=>window.home.layout().find(e=>e.id==='card-value-disciple').text);assert.equal(card,'7 / 30');
for(const [module,phase] of [['exploration',4],['dungeon',5]]){
 await click('module:'+module);assert.equal((await state()).screen,module);await click('nav:home');
 await click('nav:'+module);assert.equal((await state()).screen,module);await click('nav:home');
}
await click('settings');await click('music');await click('sound');assert.equal((await state()).music,false);assert.equal((await state()).sound,false);await click('close');
await click('resource');assert.match((await state()).toast,/资源获取/);await click('guide');assert.ok((await state()).bubble);await page.waitForTimeout(3500);assert.equal((await state()).toast,'');assert.equal((await state()).bubble,'');
for(const [name,width,height,capsule] of [['long',390,844,true],['short',375,600,false],['android',412,915,true]]){
 await page.setViewportSize({width,height});await page.goto(`http://127.0.0.1:4173/?full${capsule?'&capsule':''}`);await ready();
 await click('nav:disciple');await shot('phase2_roster_'+name);
 await click('detail:d1');await shot('phase2_detail_'+name);
 const layout=await page.evaluate(()=>({elements:window.home.layout(),height:window.home.height,top:window.home.top,bottom:window.home.bottom}));
 const byId=id=>layout.elements.find(e=>e.id===id);
 if(capsule)assert.ok(layout.top>=88*750/width+16);
 assert.ok(byId('nav-home').y+byId('nav-home').h<=layout.height-layout.bottom);
 assert.ok(byId('trait-body').y+byId('trait-body').h<=byId('affinity-rule').y);
 assert.ok(byId('dismiss-disciple').y+63<byId('nav-home').y);
 await click('roster');await click('recruit');await click('close');await click('nav:home');
}
await page.route('**/assets/resources/**',route=>route.abort());await page.reload();await ready();await click('nav:disciple');await click('detail:d1');assert.equal((await state()).selectedId,'d1');
assert.deepEqual(errors,[]);
const scene=JSON.parse(fs.readFileSync('assets/scenes/Home.scene','utf8'));
const visit=value=>{if(!value||typeof value!=='object')return;if('__id__' in value)assert.ok(scene[value.__id__]);Object.values(value).forEach(visit);};visit(scene);
for(const file of ['DiscipleData','DiscipleStore','DiscipleView'])assert.ok(fs.existsSync(`assets/scripts/disciple/${file}.ts.meta`));
console.log('PASS browser: entry routing, recruit/cancel/result, costs, roster/detail, filters/sort/pages, locking/dismiss confirmation, reload persistence, insufficient funds, homepage sync, phases 4–5 routing, settings/guide, four screen sizes, image failure; no runtime errors.');
} finally { await browser.close(); }


