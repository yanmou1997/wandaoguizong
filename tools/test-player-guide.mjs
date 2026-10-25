import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import fs from 'node:fs';

const bundle=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController';export * from './assets/scripts/home/PlayerGuide';export * from './assets/scripts/progression/WorldStorage';`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const disk=()=>{const data=new Map();return {data,fail:false,getItem:key=>data.get(key)??null,setItem(key,value){if(this.fail)throw Error('full');data.set(key,value);}};};
const fresh=storage=>new m.HomeController(1334,185,65,storage??disk());
const act=(h,action)=>{h.lockUntil=0;h.activate(action);};
const core=h=>JSON.stringify([h.disciples.state,h.alchemy.state,h.adventure.state,h.rogue.store.state]);
const guide=h=>h.modal?.guide;

// Welcome is tied to startup readiness, survives an unfinished session, and is dismissible once.
{
 const storage=disk(),h=fresh(storage);assert.equal(h.modal,null);h.presentWelcome();assert.equal(guide(h).welcome,true);
 const before=core(h);for(const action of ['recruit','confirm-recruit','income','nav:alchemy','train:stone','equipment:upgrade']){h.activate(action);assert.equal(core(h),before,action+' must be blocked behind the guide');}
 const resumed=fresh(storage);resumed.presentWelcome();assert.equal(guide(resumed).welcome,true);
 act(resumed,'help:open:attributes');act(resumed,'help:page:next');assert.equal(guide(resumed).welcome,true);
 act(resumed,'close');assert.equal(resumed.modal,null);resumed.presentWelcome();assert.equal(resumed.modal,null);
 const seen=fresh(storage);seen.presentWelcome();assert.equal(seen.modal,null);assert.equal(seen.tutorialStage,0);
 const baseline=core(seen);act(seen,'help:open:journey');act(seen,'help:page:next');act(seen,'close');assert.equal(core(seen),baseline,'reading does not change resources or disciples');
}
// Existing saves are not forced through a new tutorial. A failed preference write cannot trap players.
{
 const storage=disk();fresh(storage);const save=JSON.parse(storage.getItem(m.WORLD_KEY));delete save.values[m.PLAYER_GUIDE_KEY];storage.setItem(m.WORLD_KEY,JSON.stringify(save));
 const old=fresh(storage);old.presentWelcome();assert.equal(old.modal,null);act(old,'help:open:journey');assert.ok(guide(old));
 const failing=disk(),h=fresh(failing);h.presentWelcome();failing.fail=true;act(h,'close');assert.equal(h.modal,null);
 failing.fail=false;const retry=fresh(failing);retry.presentWelcome();assert.equal(guide(retry).welcome,true);act(retry,'close');
 const corrupt=disk();corrupt.setItem(m.WORLD_KEY,'broken');const bad=fresh(corrupt);bad.presentWelcome();assert.equal(bad.modal,null);assert.equal(corrupt.getItem(m.WORLD_KEY),'broken');
}
// New players can begin with the supplied disciples, without spending a recruitment token.
{
 const h=fresh();h.presentWelcome();const tokens=h.disciples.state.tokens;act(h,'help:go');assert.equal(h.screen,'disciple');assert.equal(h.modal,null);
 act(h,'detail:d2');assert.equal(h.tutorialStage,1);assert.equal(h.disciples.state.tokens,tokens);
 act(h,'help:open:attributes');const copy=h.layout().filter(e=>e.id.startsWith('modal-help-')).map(e=>e.text??'').join('\n');
 assert.match(copy,/沈知微/);assert.match(copy,/×1.16/);assert.match(copy,/86%/);assert.match(copy,/×1.78/);
 const before=JSON.stringify(guide(h));act(h,'help:open:missing');act(h,'help:open:attributes:99');assert.equal(JSON.stringify(guide(h)),before);
 act(h,'help:page:prev');assert.equal(guide(h).page,0);for(let i=0;i<10;i++)act(h,'help:page:next');assert.equal(guide(h).page,3);
 act(h,'help:go');assert.equal(h.modal,null);assert.equal(h.selectedId,'d2');act(h,'roster');act(h,'nav:home');assert.equal(h.layout().find(e=>e.id==='home-next-action').action,'nav:exploration');
}
// Model geometry covers every handbook page, including the shortest supported safe area.
for(const [height,top,bottom] of [[1000,185,65],[1154,185,65],[1200,192,68],[1334,185,65],[1624,185,65]]){
 const h=new m.HomeController(height,top,bottom,disk());
 for(const topic of m.GUIDE_TOPICS)for(let page=0;page<m.guidePages(topic).length;page++){
  act(h,`help:open:${topic}:${page}`);const items=h.layout().filter(e=>e.id.startsWith('modal-help-'));
  assert.equal(new Set(items.map(e=>e.id)).size,items.length);
  for(const e of items){assert.ok(e.x>=0&&e.x+e.w<=750&&e.y>=top&&e.y+e.h<=height-bottom+.01,`${height}/${topic}/${page}: ${e.id}`);if(e.kind==='text')assert.ok((e.text.split('\n').length-1)*e.lineHeight+e.size<=e.h+.01,`${height}: clipped ${e.id}`);}
  const buttons=items.filter(e=>e.action&&e.action!=='blocked');
  for(let i=0;i<buttons.length;i++)for(let j=i+1;j<buttons.length;j++){const a=buttons[i].hit,b=buttons[j].hit;assert.ok(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)<=.01||Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)<=.01,`${height}: ${buttons[i].id} overlaps ${buttons[j].id}`);}
 }
}
console.log('PASS guide model: one-time welcome, save compatibility, blocked background actions, failed-write recovery, live attributes, supplied-disciple onboarding and 50 responsive page layouts.');

await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',sourcemap:true,tsconfig:'tsconfig.check.json'});
const output='temp/player-guide-review';fs.mkdirSync(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}),errors=[];
try{
 for(const [name,width,height] of [['short',375,600],['standard',375,667],['long',390,844]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});page.on('pageerror',error=>errors.push(error.message));
  const ready=()=>page.waitForSelector('html[data-ready="true"]');
  const settled=()=>page.waitForFunction(()=>Date.now()>=home.lockUntil&&!home.modalGhost.length);
  const click=async id=>{await page.locator(`button[data-id="${id}"]`).click();await settled();};
  const shot=async id=>{await page.waitForTimeout(200);await page.screenshot({path:`${output}/${name}-${id}.png`});};
  await page.goto('http://127.0.0.1:4173/?full&capsule');await ready();await settled();
  assert.equal(await page.evaluate(()=>home.modal?.guide?.welcome),true);await shot('welcome');
  assert.equal(await page.locator('button[data-id="recruit"]').isDisabled(),true);
  await click('modal-help-close');await click('home-help');assert.equal(await page.evaluate(()=>home.modal.guide.topic),'journey');
  for(const topic of m.GUIDE_TOPICS){
   await click('modal-help-tab-'+topic);
   for(let i=0;i<m.guidePages(topic).length;i++){
    const issues=await page.evaluate(()=>{
     const items=home.layout().filter(e=>e.id.startsWith('modal-help-')),ctx=document.querySelector('canvas').getContext('2d'),issues=[];
     for(const e of items.filter(e=>e.kind==='text')){ctx.font=`${e.size}px QingyunRosterText`;for(const line of e.text.split('\n'))if(ctx.measureText(line).width>e.w+1)issues.push(e.id+' too wide: '+line);}
     for(const b of document.querySelectorAll('button[data-id^="modal-help-"]:not(:disabled)')){const r=b.getBoundingClientRect();if(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)!==b)issues.push(b.dataset.id+' covered');}
     return issues;
    });assert.deepEqual(issues,[],`${name}/${topic}/${i}`);
    if(name==='short'||i===0)await shot(topic+'-'+i);
    if(i<m.guidePages(topic).length-1)await click('modal-help-next');
   }
  }
  await click('modal-help-close');await page.reload();await ready();await settled();assert.equal(await page.evaluate(()=>home.modal),null);await shot('home');
  await click('home-next-action');assert.equal(await page.evaluate(()=>home.screen),'disciple');
  await page.locator('button[data-action="detail:d2"]').click();await settled();await shot('disciple');
  await click('detail-aptitude-help-1');assert.match(await page.evaluate(()=>home.layout().find(e=>e.id==='modal-help-card-note-1').text),/86%/);await shot('live-attributes');
  await click('modal-help-go');assert.equal(await page.evaluate(()=>home.selectedId),'d2');
  await click('detail-aptitude-help-2');assert.equal(await page.evaluate(()=>home.modal.guide.page),1);await click('modal-help-close');
  await click('detail-combat-plaque-0');assert.equal(await page.evaluate(()=>home.modal.guide.page),2);await click('modal-help-close');
  await click('detail-attribute-help');assert.equal(await page.evaluate(()=>home.modal.guide.topic),'attributes');await click('modal-help-close');
  await page.close();
 }
 assert.deepEqual(errors,[]);console.log('PASS guide browser: three phone sizes, visible onboarding and attribute clicks, all copy fits, modal targets accessible, persistent dismissal. Screenshots: '+output);
}finally{await browser.close();}
