import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {reviewExploration} from './exploration-runtime-review.mjs';
const folder=process.env.EXPLORATION_REVIEW_OUTPUT??'docs/screenshots/exploration-20261019/cocos';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true}),errors=[],missing=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))missing.push(r.url());});
 await page.route('**/favicon.ico',r=>r.fulfill({status:204,body:''}));
 const boot=async(reload=false)=>{
  if(!reload)await page.goto('http://127.0.0.1:4173/build/web-exploration-review/index.html');await page.waitForFunction(()=>typeof System!=='undefined');
  await page.evaluate(async()=>window.reviewCC=await System.import('cc'));
  await page.waitForFunction(()=>{const visit=n=>n?(n.getComponent?.('GameApp')??n.children.map(visit).find(Boolean)):undefined;const app=visit(reviewCC.director.getScene());if(app?.model&&app.fontLoadingComplete&&app.startup.done){window.reviewApp=app;window.reviewHome=app.model;return true;}return false;},null,{timeout:60000});
  await page.waitForFunction(()=>reviewApp.resourcesReady()&&Date.now()>=reviewHome.lockUntil);
  await page.evaluate(()=>{reviewHome.top=185;reviewHome.bottom=65;reviewHome.activate('nav:exploration');});
  await page.waitForFunction(()=>reviewHome.screen==='exploration'&&!reviewHome.pendingScreen&&reviewApp.resourcesReady(),null,{timeout:60000});await page.waitForTimeout(700);
 };
 const tested=await reviewExploration(page,{folder,cocos:true,boot});
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log('PASS actual Cocos: '+tested+'. Screenshots: '+folder);
}finally{await browser.close();}
