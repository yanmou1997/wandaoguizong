import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const folder='temp/breakthrough-cocos-review';
fs.mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
 await page.route('**/favicon.ico',route=>route.fulfill({status:204,body:''}));
 await page.goto('http://127.0.0.1:4173/build/web-breakthrough-review/index.html');
 await page.waitForFunction(()=>typeof System!=='undefined');
 await page.evaluate(async()=>{window.reviewCC=await System.import('cc');});
 await page.waitForFunction(()=>{const cc=window.reviewCC,find=node=>node?(node.getComponent?.('GameApp')??node.children.map(find).find(Boolean)):undefined;const app=find(cc.director.getScene());if(app?.model?.pageReady('disciple')){window.reviewApp=app;return true;}return false;},null,{timeout:60000});
 const read=()=>page.evaluate(()=>{const app=window.reviewApp,items=app.model.layout(),get=id=>items.find(item=>item.id===id);return {title:get('break-ritual-title')?.text,active:[0,1,2,3].find(i=>get('break-ritual-stage-'+i)?.fill==='#F9D684'),progress:get('break-ritual-progress')?.w,scene:get('break-scene-art')?.image,resultScene:get('success-hero-art')?.image,resultTitle:get('success-title')?.text,texture:!!app.sprites.get('breakthroughCeremony')?.texture,button:get('success-continue')?.action};});
 for(const id of ['d1','d2']){
  await page.evaluate(id=>{const h=window.reviewApp.model,d=h.disciples.find(id);h.adventure.state.training[id]={majorRealm:'foundation',stage:'late',cultivationExp:5100,cultivationExpRequired:5100,cultivationOverflow:0,breakthroughInsightBonus:0};d.trait='tribulationless_body';h.alchemy.state.stones=50000;h.alchemy.state.herbs=1000;for(const action of ['detail:'+id,'cultivate:'+id,'breakthrough:open','breakthrough:begin']){h.lockUntil=0;h.activate(action);}},id);
  await page.waitForFunction(()=>window.reviewApp.model.breakthroughResult?.success===true);
  await page.waitForFunction(()=>Date.now()-window.reviewApp.model.breakthroughAt>2200);
  const stage=await read();assert.equal(stage.scene,'breakthroughCeremony');assert.equal(stage.texture,true);assert.equal(stage.active,2);assert.ok(stage.progress>0);
  if(id==='d1')await page.screenshot({path:`${folder}/stage.png`});
  await page.waitForFunction(()=>Date.now()-window.reviewApp.model.breakthroughAt>4400);
  const result=await read();assert.equal(result.resultScene,'breakthroughCeremony');assert.equal(result.resultTitle,'破境功成');assert.equal(result.button,'breakthrough:close-result');
  if(id==='d1')await page.screenshot({path:`${folder}/success.png`});
  const point=await page.evaluate(()=>{const h=window.reviewApp.model,e=h.layout().find(item=>item.id==='success-continue'),box=document.querySelector('canvas').getBoundingClientRect();return {x:box.x+(e.x+e.w/2)/750*box.width,y:box.y+(e.y+e.h/2)/h.height*box.height};});
  await page.mouse.click(point.x,point.y);
  await page.waitForFunction(()=>window.reviewApp.model.breakthroughResult===null);
 }
 assert.deepEqual(errors,[]);
 console.log('PASS actual Cocos WebGL: two disciples share ritual image, live stage/progress, success page, and touch return.');
}finally{await browser.close();}
