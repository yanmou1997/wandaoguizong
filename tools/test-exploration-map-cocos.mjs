import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const folder='docs/screenshots/exploration-map-20261009';fs.mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.route('**/favicon.ico',r=>r.fulfill({status:204,body:''}));
 await page.goto('http://127.0.0.1:4173/build/web-exploration-review/index.html');await page.waitForFunction(()=>typeof System!=='undefined');
 await page.evaluate(async()=>window.reviewCC=await System.import('cc'));
 await page.waitForFunction(()=>{const visit=n=>n?(n.getComponent?.('GameApp')??n.children.map(visit).find(Boolean)):undefined;const app=visit(reviewCC.director.getScene());if(app?.model&&app.fontLoadingComplete){window.reviewApp=app;return true;}return false;},null,{timeout:60000});
 await page.evaluate(()=>{const h=reviewApp.model;h.top=185;h.bottom=65;h.activate('nav:exploration');});await page.waitForTimeout(1200);
 const tap=async(action,wait=800)=>{const point=await page.evaluate(action=>{const h=reviewApp.model,e=h.layout().find(e=>e.action===action&&!e.disabled);if(!e)throw Error('Missing '+action);const r=document.querySelector('canvas').getBoundingClientRect();return {x:r.x+(e.x+e.w/2)/750*r.width,y:r.y+(e.y+e.h/2)/h.height*r.height};},action);await page.mouse.click(point.x,point.y);if(wait)await page.waitForTimeout(wait);};
 const shot=name=>page.screenshot({path:`${folder}/${name}.png`});
 for(let i=0;i<4;i++){
  await tap('map:'+i,i?90:800);assert.equal(await page.evaluate(()=>reviewApp.model.exploreMap),i);
  if(i){const camera=await page.evaluate(()=>{const node=reviewApp.animated.find(a=>a.item.id==='world-map-art')?.node;const art=node?.getChildByName('ClippedArt');return {scale:art?.scale.x,x:art?.position.x,mask:!!node?.getComponent(reviewCC.Mask)};});assert.ok(camera.scale>1&&camera.x>0&&camera.mask,'actual Cocos artwork camera inside stationary mask');if(i===3)await shot('switch-midpoint');await page.waitForTimeout(780);}
  await shot('region-'+i);
 }
 for(let route=0;route<3;route++){await tap('route:'+route);assert.equal(await page.evaluate(()=>reviewApp.model.layout().filter(e=>/^explore-node-\d+$/.test(e.id)).length),[3,5,7][route]);}
 await tap('map:0',0);await tap('map:2',0);await tap('map:1');assert.equal(await page.evaluate(()=>reviewApp.model.exploreMap),1);assert.ok(!await page.evaluate(()=>reviewApp.model.layout().some(e=>e.id==='explore-map-outgoing')));
 await page.setViewportSize({width:375,height:600});await page.evaluate(()=>{reviewApp.model.top=185;reviewApp.model.bottom=65;reviewApp.model.onChange();});await page.waitForTimeout(500);await shot('short-screen');
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(500);await tap('map:0');await tap('squad:0');await tap('pick:d1');await tap('explore:start',1300);
 assert.ok(await page.evaluate(()=>reviewApp.model.adventure.state.expedition));await shot('journey');
 await page.evaluate(()=>{const h=reviewApp.model;h.activate('map:3');h.activate('route:0');});assert.equal(await page.evaluate(()=>reviewApp.model.adventure.state.expedition.map),0);
 await tap('journal:open');await tap('journal:close');assert.deepEqual(errors,[]);
 console.log('PASS Cocos: four regional selections by touch, masked camera animation, route redraw, rapid taps, short screen, dispatch, journal and expedition lock; no runtime errors.');
}finally{await browser.close();}
