import {chromium} from 'playwright';
import fs from 'node:fs';
import assert from 'node:assert/strict';
// Run against a real Creator WebGL build served by tools/preview.mjs. Software
// WebGL makes timings reproducible locally, but does not predict phone FPS.
const tag=process.argv[2]??'verified';
const windowMs=Number(process.env.COMBAT_WINDOW_MS??15000);
const base=process.env.COMBAT_COCOS_URL??'http://127.0.0.1:4173/build/web-performance-review/index.html';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));
const result={tag,rounds:[],errors};
const save=()=>fs.writeFileSync(`temp/combat-profile-${tag}.json`,JSON.stringify(result,null,2));
try{
 await page.goto(base);
 await page.waitForFunction(()=>typeof System!=='undefined');
 await page.evaluate(async()=>{window.cc=await System.import('cc');});
 await page.waitForFunction(()=>{const visit=n=>n?(n.getComponent?.('GameApp')??n.children.map(visit).find(Boolean)):null,app=visit(cc.director.getScene());if(app?.model&&app.fontLoadingComplete&&app.startup.done){window.app=app;window.home=app.model;return true;}return false;},null,{timeout:60000});
 await page.waitForFunction(()=>app.resourcesReady()&&!home.pendingScreen&&Date.now()>=home.lockUntil,null,{timeout:60000});
 await page.evaluate(()=>home.activate('nav:dungeon'));
 await page.waitForFunction(()=>app.resourcesReady()&&!home.pendingScreen&&home.screen==='dungeon',null,{timeout:30000});
 const cdp=await page.context().newCDPSession(page);
 await cdp.send('Performance.enable');
 const snapshot=async()=>{
  await cdp.send('HeapProfiler.collectGarbage');
  return await page.evaluate(()=>{
   const r=home.rogue.run,v=app.worldRenderer,d=cc.director.root.device;
   const shapes=v?[...v.nodes.values(),...Object.values(v.idle).flat()].filter(n=>n.graphics):[];
   return {heap:performance.memory.usedJSHeapSize,gpu:{...d.memoryStatus},drawCalls:d.numDrawCalls,kills:r?.kills,time:r?.time,activeEnemies:r?.enemies.items.filter(e=>e.active).length,dead:r?.enemies.items.filter(e=>e.active&&e.hp<=0).length,pools:r?[r.enemies.items.length,r.bullets.items.length,r.effects.items.length,r.orbs.items.length]:[],nodes:v?.nodes.size,idle:v?Object.fromEntries(Object.entries(v.idle).map(([k,v])=>[k,v.length])):null,frames:v?.frames.size,colors:v?.colors.size,worldBufferBytes:shapes.reduce((sum,n)=>sum+(n.graphics.model?.subModels.reduce((sum,m)=>sum+m.inputAssembler.vertexBuffers[0].size+m.inputAssembler.indexBuffer.size,0)??0),0)};
  });
 };
 result.initial=await snapshot();
 await page.evaluate(()=>{
  window.stats=null;
  const wrap=(proto,key,name)=>{const fn=proto[key];proto[key]=function(...args){const s=window.stats,t=performance.now();const result=fn.apply(this,args);if(s){s[name]=(s[name]??0)+1;s[name+'Ms']=(s[name+'Ms']??0)+performance.now()-t;}return result;};};
  wrap(cc.UITransform.prototype,'setContentSize','resize');wrap(cc.Graphics.prototype,'clear','clear');wrap(cc.Node.prototype,'setSiblingIndex','reorder');
  const world=home.rogue.world;home.rogue.world=function(...args){const s=window.stats,t=performance.now(),v=world.apply(this,args);if(s){s.worldMs+=performance.now()-t;s.elements+=v.length;s.maxElements=Math.max(s.maxElements,v.length);}return v;};
 });
 for(const [path,label] of [['剑修','sword'],['儒修','scholar'],['剑修','sword-repeat'],['儒修','scholar-repeat']]){
  await page.evaluate(path=>{
   home.rogue.selected=home.disciples.state.disciples.find(d=>d.path===path).id;home.rogue.action('rogue:start');
   const r=home.rogue.run;r.invulnerable=999;r.level=10000;
   for(const route of path==='剑修'?['sword-count','sword-pierce','sword-direction','sword-split','sword-orbit']:['scholar-range','scholar-multicast','scholar-chain','scholar-ink','scholar-control','scholar-echo'])r.routeLevels[route]=6;
   r.addXp=()=>{};
   window.cycles=0;
   window.wave=setInterval(()=>{
    for(const e of r.enemies.items)if(e.active&&e.hp>0)r.damage(e,1e10,path==='剑修'?'sword':'scholar');
    cycles++;
   },1500);
   window.refill=setInterval(()=>{
    let count=r.enemies.items.filter(e=>e.active&&e.hp>0).length;
    while(count<40){const e=r.spawn('wolf',count*2.4);if(!e)break;e.hp=e.maxHp=1e8;e.x=r.x+Math.cos(count*2.4)*(110+count*4);e.y=r.y+Math.sin(count*2.4)*(110+count*4);e.speed=0;count++;}
   },150);
  },path);
  await page.waitForFunction(()=>!!app.worldRenderer);
  await page.evaluate(()=>{const draw=app.worldRenderer.draw;app.worldRenderer.draw=function(...args){const s=window.stats,t=performance.now();draw.apply(this,args);if(s)s.drawMs+=performance.now()-t;};});
  await page.waitForTimeout(6000);
  const round={label,warm:await snapshot(),windows:[]};
  result.rounds.push(round);save();
  for(let i=0;i<(label.endsWith('repeat')?1:3);i++){
   await page.evaluate(()=>{window.stats={worldMs:0,drawMs:0,elements:0,maxElements:0,frames:0,dts:[],drawCalls:0};let last=performance.now();const sample=now=>{if(!window.stats)return;const s=window.stats;s.frames++;s.dts.push(now-last);last=now;s.drawCalls+=cc.director.root.device.numDrawCalls;window.raf=requestAnimationFrame(sample);};window.raf=requestAnimationFrame(sample);});
   await page.waitForTimeout(label.endsWith('repeat')?5000:windowMs);
   const stats=await page.evaluate(()=>{cancelAnimationFrame(window.raf);const s=window.stats;window.stats=null;const sum=s.dts.reduce((a,b)=>a+b,0);s.dts.sort((a,b)=>a-b);return {...s,dts:undefined,fps:s.frames/sum*1000,p95ms:s.dts[Math.floor(s.dts.length*.95)],worldMs:s.worldMs/s.frames,drawMs:s.drawMs/s.frames,avgElements:s.elements/s.frames,avgDrawCalls:s.drawCalls/s.frames,resizePerFrame:(s.resize??0)/s.frames,clearPerFrame:(s.clear??0)/s.frames,reorderPerFrame:(s.reorder??0)/s.frames};});
   const state=await snapshot();round.windows.push({stats,snapshot:state});save();console.log(label,i,JSON.stringify(round.windows.at(-1)));
   assert.deepEqual(state.pools,[64,240,180,96]);
   assert.ok(state.frames<=19&&state.colors<128,'frame and colour caches stay bounded');
   assert.ok(state.idle.panel<=96&&state.idle.image<=96&&state.idle.text<=32,'idle pools stay bounded');
   assert.ok(state.worldBufferBytes<20*1024*1024,'combat graphics buffers stay below 20 MiB');
   assert.ok(stats.avgDrawCalls<(path==='剑修'?240:430),'merged draw submissions stay within the combat budget');
   assert.ok(stats.reorderPerFrame<80,'stale nodes must not force a scene-wide reorder');
  }
  await page.screenshot({path:`temp/combat-profile-${tag}-${label}.png`});
  await page.evaluate(()=>{clearInterval(window.wave);clearInterval(window.refill);home.rogue.run.status='lose';home.rogue.action('rogue:settle');});
  await page.waitForTimeout(700);
  round.released=await snapshot();save();
  assert.equal(round.released.nodes,undefined,'settlement destroys the world renderer');
  assert.equal(round.released.worldBufferBytes,0,'all combat-owned GPU buffers are released');
 }
 for(let i=2;i<result.rounds.length;i++){
  const first=result.rounds[i-2].released,later=result.rounds[i].released;
  assert.ok(Math.abs(later.gpu.bufferSize-first.gpu.bufferSize)<1024*1024,'repeat exit returns GPU buffers to the same baseline');
  assert.ok(later.heap<first.heap+5*1024*1024,'repeat exit must not retain the previous combat heap');
 }
 assert.deepEqual(errors,[]);result.success=true;save();
 console.log('PASS real Cocos combat: repeated kills, bounded pools and buffers, draw budgets, four entries/exits.');
}catch(e){console.log(await page.evaluate(()=>({screen:window.home?.screen,pending:window.home?.pendingScreen,lock:window.home?.lockUntil,ready:window.app?.resourcesReady(),failed:[...(window.app?.failedSprites??[])]})).catch(()=>errors));throw e;}finally{save();await browser.close();}
