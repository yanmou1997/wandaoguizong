import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// Run against a fresh Cocos web-mobile build, not the Canvas preview.
const url=process.env.POWER_COCOS_URL??'http://127.0.0.1:4173/build/web-power-b-release/index.html';
const output='temp/power-b-review',errors=[],results=[];
fs.mkdirSync(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH??'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
try{
 for(const [width,height,name] of [[390,844,'long'],[375,600,'short']]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.route('**/favicon.ico',route=>route.fulfill({status:204,body:''}));
  await page.goto(url);await page.waitForFunction(()=>typeof System!=='undefined');
  await page.evaluate(async()=>{window.reviewCC=await System.import('cc');});
  await page.waitForFunction(()=>{const visit=n=>n?(n.getComponent?.('GameApp')??n.children.map(visit).find(Boolean)):undefined;const app=visit(reviewCC.director.getScene());if(!app?.startupReady())return false;window.reviewApp=app;return true;},null,{timeout:60000});
  await page.evaluate(()=>{const h=reviewApp.model;h.tutorialStage=5;h.top=185;h.bottom=65;h.lockUntil=0;if(h.modal)h.activate('close');h.onChange();});
  const activate=async action=>{await page.evaluate(action=>{const h=reviewApp.model;h.lockUntil=0;h.activate(action);h.onChange();},action);await page.waitForTimeout(350);};
  const shot=async screen=>{
   // The world bundle (including equipment art) continues loading after home.
   // Capture complete pages instead of temporary image placeholders.
   await page.waitForFunction(()=>reviewApp.model.layout().filter(e=>e.kind==='image').every(e=>reviewApp.sprites.has(e.image)),null,{timeout:60000});
   await page.waitForFunction(()=>{
    const app=reviewApp,cc=reviewCC,labels=app.content.getComponentsInChildren(cc.Label).filter(l=>l.node.activeInHierarchy&&/^(sect-power|roster-power-\d+|detail-power)/.test(l.node.name));
    if(labels.length<2)return false;
    labels.forEach(l=>l.updateRenderData(true));
    const report=labels.map(l=>({id:l.node.name,text:l.string,size:l.fontSize,actual:l.actualFontSize,bitmap:l.font instanceof cc.BitmapFont,lines:l.textLayout.numberOfLines}));
    if(report.some(l=>l.actual<=0))return false;
    window.powerReport=report;return true;
   },null,{timeout:20000});
   const report=await page.evaluate(()=>window.powerReport);
   for(const label of report){assert.ok(label.bitmap,`${label.id} missing gold atlas`);assert.equal(label.lines,1,`${label.id} wraps`);assert.ok(label.actual>=label.size*.95,`${screen}-${name} shrank: ${JSON.stringify(label)}`);}
   results.push({screen,name,labels:report});
   await page.screenshot({path:`${output}/cocos-${screen}-${name}.png`});
   fs.writeFileSync(`${output}/cocos-review.json`,JSON.stringify({results,errors},null,2));
  };
  await activate('nav:home');await shot('home');
  await activate('nav:disciple');await shot('roster');
  await activate('detail:d1');await shot('detail');
  if(name==='long'){
   await page.evaluate(()=>{const h=reviewApp.model,original=h.rogue.store.snapshot.bind(h.rogue.store);h.rogue.store.snapshot=id=>({...original(id),attack:123456,maxHp:987654});h.onChange();});
   await shot('detail-large');await activate('roster');await shot('roster-large');await activate('nav:home');await shot('home-large');
  }
  await page.close();
 }
 assert.deepEqual(errors,[]);
 console.log('PASS Cocos combat power: 9 screenshots, long/short phones, gold bitmap captions and numbers, single lines without shrink, large values and no runtime errors.');
}finally{await browser.close();}
