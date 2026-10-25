import {seedDungeonClears} from './breakthrough-fixture.mjs';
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
 await page.evaluate(seedDungeonClears);
 const read=()=>page.evaluate(()=>{const app=window.reviewApp,items=app.model.layout(),get=id=>items.find(item=>item.id===id);return {title:get('break-ritual-title')?.text,active:[0,1,2,3].find(i=>get('break-ritual-stage-'+i)?.fill==='#F9D684'),progress:get('break-ritual-progress')?.w,scene:get('break-scene-art')?.image,resultScene:get('success-hero-art')?.image,resultTitle:get('success-title')?.text,texture:!!app.sprites.get('breakthroughCeremony')?.texture,button:get('success-continue')?.action};});
 for(const id of ['d1','d2']){
  await page.evaluate(id=>{const h=window.reviewApp.model,d=h.disciples.find(id);h.training=false;h.breakthroughOpen=false;h.breakthroughResult=null;h.adventure.state.training[id]={majorRealm:'foundation',stage:'late',cultivationExp:5100,cultivationExpRequired:5100,cultivationOverflow:0,breakthroughInsightBonus:0};d.trait='tribulationless_body';h.alchemy.state.stones=50000;h.alchemy.state.herbs=1000;h.lockUntil=0;h.activate('detail:'+id);},id);
  await page.waitForTimeout(250);
  const detail=await page.evaluate(()=>{const h=window.reviewApp.model,items=h.layout();return {state:{screen:h.screen,selectedId:h.selectedId,training:h.training,modal:h.modal},ids:items.map(item=>item.id).filter(id=>id.startsWith('detail-')).slice(-20),buttons:['detail-cultivate','detail-growth'].map(id=>{const e=items.find(item=>item.id===id);return {id,height:e?.h,action:e?.action};})};});
  assert.ok(detail.buttons.every(button=>button.height>=70&&button.action),JSON.stringify(detail));
  if(id==='d1')await page.screenshot({path:`${folder}/detail.png`});
  await page.evaluate(id=>{const h=window.reviewApp.model;for(const action of ['cultivate:'+id,'breakthrough:open']){h.lockUntil=0;h.activate(action);}},id);
  await page.waitForFunction(()=>!!window.reviewApp.sprites.get('breakthroughCultivator')?.texture);
  const preview=await page.evaluate(()=>{const h=window.reviewApp.model,hero=h.layout().find(item=>item.id==='break-hero-art');return {image:hero?.image,fade:hero?.fadeBottom};});
  assert.equal(preview.image,'breakthroughCultivator');assert.equal(preview.fade,undefined);
  if(id==='d1')await page.screenshot({path:`${folder}/breakthrough.png`});
  await page.evaluate(()=>{const h=window.reviewApp.model;h.lockUntil=0;h.activate('breakthrough:begin');});
  await page.waitForFunction(()=>window.reviewApp.model.breakthroughResult?.success===true);
  await page.evaluate(()=>{const h=window.reviewApp.model;h.breakthroughAt=Date.now()-2200;h.onChange();});
  await page.waitForTimeout(150);
  const stage=await read();assert.equal(stage.scene,'breakthroughCeremony');assert.equal(stage.texture,true);assert.equal(stage.active,2);assert.ok(stage.progress>0);
  if(id==='d1')await page.screenshot({path:`${folder}/stage.png`});
  await page.evaluate(()=>{const h=window.reviewApp.model;h.breakthroughAt=Date.now()-4400;h.onChange();});
  await page.waitForTimeout(150);
  const result=await read();assert.equal(result.resultScene,'breakthroughCeremony');assert.equal(result.resultTitle,'破境功成');assert.equal(result.button,'breakthrough:close-result');
  assert.equal(await page.evaluate(()=>window.reviewApp.model.layout().some(item=>item.id==='success-sect'||item.id==='success-header-plaque')),false);
  if(id==='d1')await page.screenshot({path:`${folder}/success.png`});
  await page.evaluate(()=>{window.reviewApp.model.lockUntil=0;});
  const point=await page.evaluate(()=>{const h=window.reviewApp.model,e=h.layout().find(item=>item.id==='success-continue'),box=document.querySelector('canvas').getBoundingClientRect();return {x:box.x+(e.x+e.w/2)/750*box.width,y:box.y+(e.y+e.h/2)/h.height*box.height};});
  await page.mouse.click(point.x,point.y);
  await page.waitForFunction(()=>window.reviewApp.model.breakthroughResult===null);
 }
 assert.deepEqual(errors,[]);
 console.log('PASS actual Cocos WebGL: detail buttons, transparent breakthrough portrait, live stages, clean success header, and touch return.');
}finally{await browser.close();}
