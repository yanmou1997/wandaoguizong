import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
fs.mkdirSync('docs/screenshots/recruit-game-ui-20261008',{recursive:true});

const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const errors=[];
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.route('**/favicon.ico',route=>route.fulfill({status:204,body:''}));
 await page.goto('http://127.0.0.1:4173/build/web-disciple-review/index.html');
 await page.waitForFunction(()=>typeof System!=='undefined');
 await page.evaluate(async()=>{window.reviewCC=await System.import('cc');});
 await page.waitForFunction(()=>{const cc=window.reviewCC;const visit=n=>n?(n.getComponent?.('GameApp')??n.children.map(visit).find(Boolean)):undefined;const app=visit(cc.director.getScene());if(app?.model&&app.fontLoadingComplete){window.reviewApp=app;return true;}return false;},null,{timeout:60000});
 const act=async action=>{await page.evaluate(action=>{const app=window.reviewApp;app.model.lockUntil=0;app.model.top=185;app.model.bottom=65;app.model.activate(action);},action);await page.waitForTimeout(1100);};
 const tap=async (action,id)=>{
  const point=await page.evaluate(({action,id})=>{const h=window.reviewApp.model;h.lockUntil=0;const e=h.layout().find(e=>e.action===action&&!e.disabled&&(!id||e.id===id));const box=document.querySelector('canvas').getBoundingClientRect();return {x:box.x+(e.x+e.w/2)/750*box.width,y:box.y+(e.y+e.h/2)/h.height*box.height};},{action,id});
  await page.mouse.click(point.x,point.y);await page.waitForTimeout(1100);
 };

 const shot=async name=>{await page.screenshot({path:`docs/screenshots/recruit-game-ui-20261008/${name}.png`});};
 await act('nav:disciple');await page.evaluate(()=>{reviewApp.model.tutorialStage=5;reviewApp.model.disciples.state.tokens=0;});await tap('recruit');
 assert.ok(await page.evaluate(()=>reviewApp.model.layout().find(e=>e.id==='modal-confirm').disabled));await shot('zero-token');
 await tap('close');
 await page.evaluate(()=>{reviewApp.model.disciples.state.tokens=2;});await tap('recruit');await tap('candidate:2');await shot('candidate');
 const before=await page.evaluate(()=>({d:reviewApp.model.disciples.candidates()[2],count:reviewApp.model.disciples.state.disciples.length}));
 await tap('confirm-recruit');
 assert.deepEqual(await page.evaluate(()=>({modal:reviewApp.model.modal.kind,tokens:reviewApp.model.disciples.state.tokens,count:reviewApp.model.disciples.state.disciples.length})),{modal:'result',tokens:1,count:before.count+1});
 assert.deepEqual(await page.evaluate(id=>reviewApp.model.disciples.find(id),before.d.id),before.d);await shot('result');
 await tap('view-recruited');assert.equal(await page.evaluate(()=>reviewApp.model.trainingId),before.d.id);await tap('training:back');await act('nav:disciple');
 await page.evaluate(()=>{const h=reviewApp.model;h.disciples.state.tokens=40;while(h.disciples.state.disciples.length<7){const result=h.disciples.recruit(0);if(!result.ok)throw Error(result.message);}h.onChange();});await tap('recruit');await tap('confirm-recruit');await shot('capacity-result');await tap('recruit:roster');assert.equal(await page.evaluate(()=>reviewApp.model.modal),null);
 await page.setViewportSize({width:375,height:600});await act('nav:disciple');await page.evaluate(()=>{const h=reviewApp.model;h.modal={kind:'recruit'};h.onChange();});await shot('short-full');
 assert.deepEqual(errors,[]);console.log('PASS actual Cocos recruit: zero-token state, candidate touch, confirmed selection and spend, result/cultivation navigation, 7→8 capacity return, compact screen, no runtime errors.');
}finally{await browser.close();}
