import {chromium} from 'playwright';
import {writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const port=process.env.COCOS_BUILD_PORT??'4187';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-precise-memory-info','--js-flags=--expose-gc']});
const page=await browser.newPage({viewport:{width:750,height:1334}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
try{
 await page.goto('http://127.0.0.1:'+port+'/');await page.waitForTimeout(5500);
 const sequence=['nav:home','nav:disciple','training:open','training:back','nav:alchemy','nav:exploration','nav:home'],rounds=[];
 for(let round=1;round<=30;round++){
  const start=performance.now();
  for(const action of sequence){await page.evaluate(async a=>{const cc=await System.import('cc'),m=cc.director.getScene().getChildByName('GameApp').getComponent('GameApp').model;m.lockUntil=0;m.pendingScreen=null;m.activate(a);m.onChange();},action);await page.waitForTimeout(225);}
  const sample=await page.evaluate(async()=>{const cc=await System.import('cc'),app=cc.director.getScene().getChildByName('GameApp').getComponent('GameApp');globalThis.gc?.();const seen=new Set();const walk=n=>{if(seen.has(n))return;seen.add(n);n.children.forEach(walk)};walk(app.canvas);for(const entry of app.pageCache.values())walk(entry.node);return {heapBytes:performance.memory?.usedJSHeapSize??null,nodes:seen.size,activeNodes:(()=>{const a=new Set();const visit=n=>{a.add(n);n.children.forEach(visit)};visit(app.canvas);return a.size})(),cachePages:app.pageCache.size,drawCalls:cc.director.root.device.numDrawCalls,screen:app.model.screen};});
  rounds.push({round,elapsedMs:+(performance.now()-start).toFixed(1),...sample});
  assert.equal(sample.screen,'home','round '+round+' did not return home');
 }
 const first=rounds[0],last=rounds.at(-1),result={round1:first,round30:last,maxNodes:Math.max(...rounds.map(r=>r.nodes)),maxHeapBytes:Math.max(...rounds.map(r=>r.heapBytes??0)),errors};
 mkdirSync('temp/outgame-ui-v2-review',{recursive:true});writeFileSync('temp/outgame-ui-v2-review/stress-30.json',JSON.stringify({result,rounds},null,2));
 assert.ok(last.nodes<=first.nodes+30,'node count grew beyond warm cache: '+JSON.stringify(result));
 assert.ok(last.heapBytes===null||first.heapBytes===null||last.heapBytes<=first.heapBytes+20*1024*1024,'heap grew beyond 20 MB: '+JSON.stringify(result));
 assert.deepEqual(errors,[]);console.log(JSON.stringify(result));
}finally{await browser.close()}
