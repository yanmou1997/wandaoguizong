import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import fs from 'node:fs';
// Release-only engine coverage. Run after a fresh Cocos build; default preview checks live separately.
const url=process.argv[2]??process.env.COCOS_REVIEW_URL;
assert.ok(url,'Provide the URL of a fresh Cocos build as an argument or COCOS_REVIEW_URL.');
const out='temp/startup-cocos-review';
fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const errors=[];
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);
 await page.waitForFunction(()=>typeof System!=='undefined');
 await page.evaluate(async()=>{window.reviewCC=await System.import('cc');});
 await page.waitForFunction(()=>{const cc=window.reviewCC;const visit=n=>n?(n.getComponent?.('GameApp')??n.children.map(visit).find(Boolean)):undefined;const app=visit(cc.director.getScene());if(app?.startup?.done){window.reviewApp=app;return true;}return false;},null,{timeout:60000});
 assert.equal(await page.evaluate(()=>{const a=reviewApp;return a.fontLoadingComplete&&!!a.brushFont&&!!a.rosterFont&&!!a.fireFont&&!!a.powerFont;}),true,'startup includes all four fonts even when image bundles load on demand');
 await page.waitForTimeout(500);
 // Exercise actual Cocos loading UI with a held required sprite and real frame updates.
 await page.evaluate(()=>{
  const a=reviewApp,name=a.requiredNames('home').find(name=>a.sprites.has(name));
  if(!name)throw Error('No loaded required home sprite is available for the startup hold');
  window.startupHeldAsset={name,frame:a.sprites.get(name),ensureAssets:a.ensureAssets,fontReady:a.fontLoadingComplete};
  // Prevent the lazy loader from silently replacing the deliberately removed sprite during this check.
  if(typeof a.ensureAssets==='function')a.ensureAssets=()=>{};
  a.sprites.delete(name);a.failedSprites.delete(name);a.startup.done=false;a.startup.value=.99;a.startup.completeFor=0;a.startupAttemptAt=Date.now();a.invalidatePageCache();a.render();
  window.startupNodeRefs=new Map(a.pageCache.get('startup').nodes);
  window.startupGraphicsSnapshot=()=>{
   const app=reviewApp,entry=app.pageCache.get('startup');
   const read=id=>{
    const node=entry.nodes.get(id),item=entry.items.find(e=>e.id===id),g=node.getComponent(reviewCC.Graphics),positions=[],alphas=[];
    // CompactGraphics retains the Cocos Graphics vertex format: xyz, rgba, distance.
    for(const data of g.impl.getRenderDataList())for(let i=0;i<data.vertexStart;i++){
     positions.push(data.vData[i*8],data.vData[i*8+1]);alphas.push(data.vData[i*8+6]);
    }
    return {id,expectedOpacity:item.opacity??1,positions,nodePosition:[node.position.x,node.position.y],width:item.w,vertexCount:alphas.length,alphaMin:Math.min(...alphas),alphaMax:Math.max(...alphas)};
   };
   const art=entry.nodes.get('startup-art')?.getComponent(reviewCC.Sprite)?.spriteFrame;
   const effectIds=entry.items.filter(e=>e.kind==='panel'&&e.opacity!==undefined&&!e.stroke&&!e.gradient&&!e.id.startsWith('startup-progress')).slice(0,4).map(e=>e.id);
   return {count:entry.nodes.size,expectedCount:entry.items.length,labelCount:app.content.getComponentsInChildren(reviewCC.Label).length,expectedLabels:entry.items.filter(e=>e.kind==='text').length,
    sameNodes:entry.nodes.size===startupNodeRefs.size&&[...startupNodeRefs].every(([id,node])=>entry.nodes.get(id)===node),
    progress:app.startup.value,requiredSprites:app.requiredNames('home').filter(name=>app.sprites.has(name)).length,
    artwork:art?{width:art.texture.width,height:art.texture.height,valid:art.isValid}:null,
    panels:effectIds.map(read),
    geometry:entry.items.filter(e=>e.kind==='panel'&&e.points).map(e=>read(e.id)),
    fill:read('startup-progress-fill'),
   };
 };
 });
 await page.waitForTimeout(80);
 const loadingBefore=await page.evaluate(()=>startupGraphicsSnapshot());
 await page.waitForTimeout(500);
 const loadingAfter=await page.evaluate(()=>startupGraphicsSnapshot());
 assert.equal(loadingBefore.count,loadingBefore.expectedCount,'normal Cocos opening has exactly its shared scene nodes');
 assert.equal(loadingAfter.count,loadingBefore.count,'idle animation does not accumulate nodes');
 assert.equal(loadingAfter.sameNodes,true,'real frame updates reuse all opening Node objects');
 assert.equal(loadingAfter.labelCount,loadingAfter.expectedLabels,'Cocos creates the loading labels specified by the shared scene');
 assert.ok(loadingAfter.artwork?.valid&&loadingAfter.artwork.width>=750&&loadingAfter.artwork.height>=1000,'Cocos scene renders a decoded portrait artwork texture');
 assert.equal(loadingAfter.progress,loadingBefore.progress,'held loading animates at fixed resource progress');
 assert.equal(loadingAfter.requiredSprites,loadingBefore.requiredSprites,'required resource availability remains fixed');
 assert.ok(loadingBefore.geometry.some((g,i)=>JSON.stringify([g.nodePosition,g.positions])!==JSON.stringify([loadingAfter.geometry[i].nodePosition,loadingAfter.geometry[i].positions])),'scene-effect Graphics geometry moves during real frames');
 const checkVertexAlpha=sample=>{
  assert.ok(sample.vertexCount>0,sample.id+' has rendered Graphics vertices');
  assert.ok(Math.abs(sample.alphaMin-sample.expectedOpacity)<=1/255+1e-6&&Math.abs(sample.alphaMax-sample.expectedOpacity)<=1/255+1e-6,sample.id+' vertex alpha matches scene opacity');
 };
 for(const state of [loadingBefore,loadingAfter])for(const sample of state.panels)checkVertexAlpha(sample);
 assert.ok(loadingAfter.panels.length>0&&loadingAfter.panels.some(p=>p.alphaMax<.5),'scene overlays preserve their translucent vertex alpha');
 const progressRefresh=await page.evaluate(()=>{
  const a=reviewApp;a.startup.value=.2;a.render();const low=startupGraphicsSnapshot();
  a.startup.value=.8;a.render();const high=startupGraphicsSnapshot();a.startup.value=.99;a.render();
  return {low:low.fill,high:high.fill,sameNodes:low.sameNodes&&high.sameNodes};
 });
 assert.ok(progressRefresh.low.vertexCount>0&&progressRefresh.high.vertexCount>0,'resource progress has visible rendered fill geometry');
 assert.ok(progressRefresh.low.width<progressRefresh.high.width,'resource completion grows the real Cocos progress fill');
 assert.notDeepEqual(progressRefresh.low.positions,progressRefresh.high.positions,'resource completion refreshes progress fill vertices');
 assert.equal(progressRefresh.sameNodes,true,'progress width refresh reuses the same scene nodes');
 await page.screenshot({path:`${out}/cocos-loading.png`});
 assert.equal(await page.evaluate(()=>reviewApp.startup.done),false);
 await page.evaluate(()=>{reviewApp.startupAttemptAt=Date.now()-26000;reviewApp.render();});
 await page.waitForTimeout(100);
 assert.match(await page.evaluate(()=>reviewApp.startupFailure()),/超时/);
 await page.screenshot({path:`${out}/cocos-timeout.png`});
 await page.setViewportSize({width:375,height:600});await page.waitForTimeout(200);
 await page.screenshot({path:`${out}/cocos-short.png`});
 await page.evaluate(()=>{const a=reviewApp,held=startupHeldAsset;a.sprites.set(held.name,held.frame);a.fontLoadingComplete=false;a.startupAttemptAt=Date.now();a.render();});
 await page.waitForTimeout(250);
 assert.equal(await page.evaluate(()=>reviewApp.startup.done),false,'all home sprites still wait for required fonts');
 await page.evaluate(()=>{const a=reviewApp,held=startupHeldAsset;a.fontLoadingComplete=held.fontReady;if(typeof held.ensureAssets==='function')a.ensureAssets=held.ensureAssets;a.renderPending=true;});
 await page.waitForFunction(()=>reviewApp.startup.done);
 const fade=await page.evaluate(()=>{const a=reviewApp;a.invalidatePageCache();a.render();return {age:Date.now()-a.startupRevealAt,opacity:a.content.getComponent(reviewCC.UIOpacity)?.opacity};});
 assert.ok(fade.age<360&&fade.opacity<255,'late resource callbacks preserve the active fade');
 await page.waitForTimeout(500);
 assert.equal(await page.evaluate(()=>reviewApp.canvas.children.some(n=>n.getChildByName('startup-bg'))),false,'opening is released after fade');
 assert.equal(await page.evaluate(()=>reviewApp.model.pageReady('home')),true);
 await page.screenshot({path:`${out}/cocos-home.png`});
 // A real failed bundle request, followed by a screen-coordinate retry tap.
 const recovery=await browser.newPage({viewport:{width:390,height:844}});
 recovery.on('pageerror',e=>errors.push(e.message));
 let offline=true;
 await recovery.route('**/assets/art-home/config*.json*',route=>offline?route.abort():route.continue());
 await recovery.goto(url);
 await recovery.waitForFunction(()=>typeof System!=='undefined');
 await recovery.evaluate(async()=>{window.reviewCC=await System.import('cc');});
 await recovery.waitForFunction(()=>{const visit=n=>n?(n.getComponent?.('GameApp')??n.children.map(visit).find(Boolean)):undefined;const app=visit(reviewCC.director.getScene());if(app?.startupFailure()){window.reviewApp=app;return true;}return false;},null,{timeout:60000});
 assert.equal(await recovery.evaluate(()=>reviewApp.startup.done),false);
 await recovery.screenshot({path:`${out}/cocos-network-error.png`});
 offline=false;
 const point=await recovery.evaluate(()=>{const a=reviewApp,retry=a.model.retryPageAssets;window.startupRetryCalls=0;a.model.retryPageAssets=()=>{window.startupRetryCalls++;return retry();};const e=a.startupItems().find(e=>e.action==='page:retry'),r=document.querySelector('canvas').getBoundingClientRect();return {x:r.x+(e.x+e.w/2)/750*r.width,y:r.y+(e.y+e.h/2)/a.model.height*r.height};});
 await recovery.mouse.click(point.x,point.y);
 await recovery.waitForFunction(()=>reviewApp.startup.done,null,{timeout:60000});
 await recovery.waitForTimeout(500);
 assert.equal(await recovery.evaluate(()=>reviewApp.startupFailure()),'');
 assert.equal(await recovery.evaluate(()=>startupRetryCalls),1,'one tap invokes the retry action once');
 await recovery.close();
 assert.deepEqual(errors,[]);
 fs.writeFileSync(`${out}/cocos-verification.json`,JSON.stringify({url,nodes:loadingAfter.count,labels:loadingAfter.labelCount,artwork:loadingAfter.artwork,reusedNodes:loadingAfter.sameNodes,progressWidths:[progressRefresh.low.width,progressRefresh.high.width],browserErrors:errors.length},null,2)+'\n');
 console.log('PASS Cocos startup: required home sprite/font readiness, decoded artwork, node reuse, moving geometry, translucent overlays, progress width refresh, timeout/short viewport/fade cleanup and real bundle network retry.');
}finally{await browser.close();}
