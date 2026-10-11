import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import fs from 'node:fs';
await build({entryPoints:['assets/scripts/ui/StartupView.ts'],bundle:true,platform:'node',format:'esm',outfile:'temp/startup-test.mjs'});
const {StartupProgress,startupView}=await import('../temp/startup-test.mjs');
const progress=new StartupProgress();
for(let i=0;i<1000;i++)progress.tick(.016,.5,false,false);
assert.ok(progress.value<.68&&!progress.done,'slow requests never fake completion');
const previous=progress.value;progress.tick(.1,0,false,true);assert.equal(progress.value,previous);
for(let i=0;i<50;i++)progress.tick(.016,1,true,false);
assert.equal(progress.done,true);
for(const h of [1125,1334,1623]){
 const items=startupView(h,.6,'画卷未能载入，请重新连接');
 const retry=items.find(e=>e.id==='startup-retry'),message=items.find(e=>e.id==='startup-state');
 assert.ok(retry&&message,'failed loading exposes its cause and recovery action');
 assert.ok(message.y+message.h<=retry.y,'failure message does not overlap retry');
 assert.ok(retry.x>=0&&retry.x+retry.w<=750&&retry.y>=0&&retry.y+retry.h<=h,'retry remains inside the screen');
 assert.ok(!items.some(e=>e.id==='startup-footer'),'opening has no decorative footer');
}
fs.mkdirSync('docs/screenshots/startup-sword-20261011',{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const errors=[];
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 page.on('pageerror',e=>errors.push(e.message));
 let fail=true;
 await page.route('**/assets/gameplay-art/home/backgrounds/sect.jpg',async route=>{await new Promise(r=>setTimeout(r,700));await (fail?route.abort():route.continue());});
 await page.goto('http://127.0.0.1:4173/');
 await page.locator('#opening-retry').waitFor({state:'visible'});
 assert.equal(await page.locator('#controls').evaluate(e=>e.inert),true);
 assert.equal(await page.locator('html').getAttribute('data-ready'),null);
 await page.screenshot({path:'docs/screenshots/startup-sword-20261011/preview-retry.png'});
 fail=false;await page.locator('#opening-retry').click();
 await page.waitForSelector('html[data-ready="true"]');
 assert.equal(await page.locator('#controls').evaluate(e=>e.inert),false);
 await page.waitForTimeout(400);
 await page.screenshot({path:'docs/screenshots/startup-sword-20261011/preview-home.png'});
 await page.goto(process.argv[2]??process.env.COCOS_REVIEW_URL??'http://127.0.0.1:4173/build/web-startup-review/index.html');
 await page.waitForFunction(()=>typeof System!=='undefined');
 await page.evaluate(async()=>{window.reviewCC=await System.import('cc');});
 await page.waitForFunction(()=>{const cc=window.reviewCC;const visit=n=>n?(n.getComponent?.('GameApp')??n.children.map(visit).find(Boolean)):undefined;const app=visit(cc.director.getScene());if(app?.startup?.done){window.reviewApp=app;return true;}return false;},null,{timeout:60000});
 // Exercise actual Cocos loading UI with a held required sprite and real frame updates.
 await page.evaluate(()=>{
  const a=reviewApp;window.savedGuide=a.sprites.get('guide');a.sprites.delete('guide');a.startup.done=false;a.startup.value=.99;a.startup.completeFor=0;a.startupAttemptAt=Date.now();a.invalidatePageCache();a.render();
  window.startupNodeRefs=new Map(a.pageCache.get('startup').nodes);
  window.startupGraphicsSnapshot=()=>{
   const app=reviewApp,entry=app.pageCache.get('startup');
   const read=id=>{
    const node=entry.nodes.get(id),item=entry.items.find(e=>e.id===id),g=node.getComponent(reviewCC.Graphics),positions=[],alphas=[];
    // CompactGraphics retains the Cocos Graphics vertex format: xyz, rgba, distance.
    for(const data of g.impl.getRenderDataList())for(let i=0;i<data.vertexStart;i++){
     positions.push(data.vData[i*8],data.vData[i*8+1]);alphas.push(data.vData[i*8+6]);
    }
    return {id,expectedOpacity:item.opacity??1,positions,vertexCount:alphas.length,alphaMin:Math.min(...alphas),alphaMax:Math.max(...alphas)};
   };
   return {count:entry.nodes.size,labelCount:app.content.getComponentsInChildren(reviewCC.Label).length,
    sameNodes:entry.nodes.size===startupNodeRefs.size&&[...startupNodeRefs].every(([id,node])=>entry.nodes.get(id)===node),
    progress:app.startup.value,requiredSprites:app.requiredNames('home').filter(name=>app.sprites.has(name)).length,
    panels:['startup-light','startup-mist-0','startup-progress-4'].map(read),
    geometry:['startup-thread-0','startup-trail-0','startup-spirit-sword-blade'].map(read),
   };
  };
 });
 const loadingBefore=await page.evaluate(()=>startupGraphicsSnapshot());
 await page.waitForTimeout(500);
 const loadingAfter=await page.evaluate(()=>startupGraphicsSnapshot());
 assert.equal(loadingBefore.count,72,'normal Cocos opening has exactly its shared scene nodes');
 assert.equal(loadingAfter.count,72,'idle animation does not accumulate nodes');
 assert.equal(loadingAfter.sameNodes,true,'real frame updates reuse all 72 Node objects');
 assert.equal(loadingAfter.labelCount,0,'normal Cocos opening creates no Labels');
 assert.equal(loadingAfter.progress,loadingBefore.progress,'held loading animates at fixed resource progress');
 assert.equal(loadingAfter.requiredSprites,loadingBefore.requiredSprites,'required resource availability remains fixed');
 assert.ok(loadingBefore.geometry.some((g,i)=>JSON.stringify(g.positions)!==JSON.stringify(loadingAfter.geometry[i].positions)),'sword and trail Graphics vertices update during real frames');
 const checkVertexAlpha=sample=>{
  assert.ok(sample.vertexCount>0,sample.id+' has rendered Graphics vertices');
  assert.ok(Math.abs(sample.alphaMin-sample.expectedOpacity)<=1/255+1e-6&&Math.abs(sample.alphaMax-sample.expectedOpacity)<=1/255+1e-6,sample.id+' vertex alpha matches scene opacity');
 };
 for(const state of [loadingBefore,loadingAfter])for(const sample of state.panels)checkVertexAlpha(sample);
 assert.ok(loadingAfter.panels.slice(0,2).every(p=>p.alphaMax<.1),'the light cone and mountain mist retain low alpha in actual Cocos geometry');
 const progressRefresh=await page.evaluate(()=>{
  const a=reviewApp;a.startup.value=.2;a.render();const low=startupGraphicsSnapshot();
  a.startup.value=.8;a.render();const high=startupGraphicsSnapshot();a.startup.value=.99;a.render();
  return {low:low.panels.find(p=>p.id==='startup-progress-4'),high:high.panels.find(p=>p.id==='startup-progress-4'),sameNodes:low.sameNodes&&high.sameNodes};
 });
 checkVertexAlpha(progressRefresh.low);checkVertexAlpha(progressRefresh.high);
 assert.ok(progressRefresh.low.alphaMax<progressRefresh.high.alphaMin,'resource progress refreshes the light shard vertex alpha');
 assert.equal(progressRefresh.sameNodes,true,'progress alpha refresh reuses the same scene nodes');
 await page.screenshot({path:'docs/screenshots/startup-sword-20261011/cocos-loading.png'});
 assert.equal(await page.evaluate(()=>reviewApp.startup.done),false);
 await page.evaluate(()=>{reviewApp.startupAttemptAt=Date.now()-26000;reviewApp.render();});
 await page.waitForTimeout(100);
 assert.match(await page.evaluate(()=>reviewApp.startupFailure()),/超时/);
 await page.screenshot({path:'docs/screenshots/startup-sword-20261011/cocos-timeout.png'});
 await page.setViewportSize({width:375,height:600});await page.waitForTimeout(200);
 await page.screenshot({path:'docs/screenshots/startup-sword-20261011/cocos-short.png'});
 await page.evaluate(()=>{const a=reviewApp;a.sprites.set('guide',savedGuide);a.startupAttemptAt=Date.now();a.render();});
 await page.waitForFunction(()=>reviewApp.startup.done);
 const fade=await page.evaluate(()=>{const a=reviewApp;a.invalidatePageCache();a.render();return {age:Date.now()-a.startupRevealAt,opacity:a.content.getComponent(reviewCC.UIOpacity)?.opacity};});
 assert.ok(fade.age<360&&fade.opacity<255,'late resource callbacks preserve the active fade');
 await page.waitForTimeout(500);
 assert.equal(await page.evaluate(()=>reviewApp.canvas.children.some(n=>n.getChildByName('startup-bg'))),false,'opening is released after fade');
 assert.equal(await page.evaluate(()=>reviewApp.model.pageReady('home')),true);
 await page.screenshot({path:'docs/screenshots/startup-sword-20261011/cocos-home.png'});
 // A real failed bundle request, followed by a screen-coordinate retry tap.
 const recovery=await browser.newPage({viewport:{width:390,height:844}});
 recovery.on('pageerror',e=>errors.push(e.message));
 let offline=true;
 await recovery.route('**/assets/art-home/config.json*',route=>offline?route.abort():route.continue());
 await recovery.goto(process.argv[2]??process.env.COCOS_REVIEW_URL??'http://127.0.0.1:4173/build/web-startup-review/index.html');
 await recovery.waitForFunction(()=>typeof System!=='undefined');
 await recovery.evaluate(async()=>{window.reviewCC=await System.import('cc');});
 await recovery.waitForFunction(()=>{const visit=n=>n?(n.getComponent?.('GameApp')??n.children.map(visit).find(Boolean)):undefined;const app=visit(reviewCC.director.getScene());if(app?.startupFailure()){window.reviewApp=app;return true;}return false;},null,{timeout:60000});
 assert.equal(await recovery.evaluate(()=>reviewApp.startup.done),false);
 await recovery.screenshot({path:'docs/screenshots/startup-sword-20261011/cocos-network-error.png'});
 offline=false;
 const point=await recovery.evaluate(()=>{const a=reviewApp,e=a.startupItems().find(e=>e.action==='page:retry'),r=document.querySelector('canvas').getBoundingClientRect();return {x:r.x+(e.x+e.w/2)/750*r.width,y:r.y+(e.y+e.h/2)/a.model.height*r.height};});
 await recovery.mouse.click(point.x,point.y);
 await recovery.waitForFunction(()=>reviewApp.startup.done,null,{timeout:60000});
 await recovery.waitForTimeout(500);
 assert.equal(await recovery.evaluate(()=>reviewApp.startupFailure()),'');
 assert.equal(await recovery.evaluate(()=>reviewApp.assetGeneration),1,'one tap starts one retry generation');
 await recovery.close();
 assert.deepEqual(errors,[]);
 console.log('PASS startup: real progress, failure retry, blocked input, Cocos label-free loading, node reuse, moving vertices, low vertex alpha, progress alpha refresh, timeout/short viewport/fade cleanup.');
}finally{await browser.close();}
