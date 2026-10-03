import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:750,height:1334}}),errors=[];
page.on('pageerror',error=>errors.push(error.stack??error.message));
page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});
const call=async(action)=>{await page.evaluate(async a=>{const cc=await System.import('cc'),app=cc.director.getScene().getChildByName('GameApp').getComponent('GameApp'),m=app.model;m.lockUntil=0;m.pendingScreen=null;m.activate(a);m.onChange();},action);await page.waitForTimeout(250)};
const inspect=async()=>page.evaluate(async()=>{const cc=await System.import('cc'),app=cc.director.getScene().getChildByName('GameApp').getComponent('GameApp'),m=app.model;return {screen:m.screen,ids:m.layout().map(e=>e.id),modal:m.modal?.title??null,drawCalls:cc.director.root.device.numDrawCalls};});
const shot=async(name)=>page.locator('canvas').first().screenshot({path:`temp/outgame-ui-v2-review/${name}.png`});
try{
 mkdirSync('temp/outgame-ui-v2-review',{recursive:true});
 await page.goto(`http://127.0.0.1:${process.env.COCOS_BUILD_PORT??4187}/`);await page.waitForTimeout(5500);
 await call('nav:alchemy');await page.evaluate(async()=>{const cc=await System.import('cc'),m=cc.director.getScene().getChildByName('GameApp').getComponent('GameApp').model;m.alchemy.state.herbs=1000000;m.alchemy.state.stones=1000000;m.onChange()});
 await call('alchemy-start');assert.equal((await inspect()).modal,'开炉确认');await call('alchemy-confirm');assert.ok((await inspect()).ids.includes('alchemy-material-flight-0'));
 await shot('alchemy-ignition-final');
 await page.evaluate(async()=>{const cc=await System.import('cc'),m=cc.director.getScene().getChildByName('GameApp').getComponent('GameApp').model;m.alchemy.state.job.endsAt=Date.now()-1;m.alchemy.state.job.success=true;m.onChange()});await call('alchemy-collect');assert.ok((await inspect()).ids.includes('alchemy-result-stage'));await shot('alchemy-result-final');await call('close');
 await call('nav:exploration');await page.evaluate(async()=>{const cc=await System.import('cc'),m=cc.director.getScene().getChildByName('GameApp').getComponent('GameApp').model;m.adventure.state.squad=[m.disciples.state.disciples[0].id];m.onChange()});await call('explore:start');assert.ok((await inspect()).ids.includes('explore-disciple-marker'));
 await page.evaluate(async()=>{const cc=await System.import('cc'),m=cc.director.getScene().getChildByName('GameApp').getComponent('GameApp').model;const j=m.adventure.state.expedition;j.startedAt=Date.now()-1000;j.endsAt=Date.now()+3000;m.onChange()});await page.waitForTimeout(300);
 const markerX=()=>page.evaluate(async()=>{const cc=await System.import('cc'),app=cc.director.getScene().getChildByName('GameApp').getComponent('GameApp');return app.content.getChildByName('explore-disciple-marker').position.x});const before=await markerX();await page.waitForTimeout(500);const after=await markerX();assert.ok(Math.abs(after-before)>12,`journey marker did not move continuously: ${before} -> ${after}`);await shot('exploration-active-final');
 await page.evaluate(async()=>{const cc=await System.import('cc'),m=cc.director.getScene().getChildByName('GameApp').getComponent('GameApp').model;const j=m.adventure.state.expedition;j.endsAt=Date.now()-1;for(const event of j.events)event.at=Date.now()-1;m.onChange()});await call('explore:collect');assert.ok((await inspect()).ids.includes('explore-result-earnings'));await shot('exploration-result-final');
 const result={alchemyResult:true,exploreResult:true,journeyMarkerDelta:+(after-before).toFixed(1),errors};writeFileSync('temp/outgame-ui-v2-review/cocos-flows.json',JSON.stringify(result,null,2));assert.deepEqual(errors,[]);console.log(JSON.stringify(result));
}finally{await browser.close()}
