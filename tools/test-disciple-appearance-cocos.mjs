import {chromium} from 'playwright';
import {seedDungeonClears} from './breakthrough-fixture.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
fs.mkdirSync('docs/screenshots/disciple-portraits-20261009',{recursive:true});

const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const errors=[];
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.route('**/favicon.ico',route=>route.fulfill({status:204,body:''}));
 await page.goto('http://127.0.0.1:4173/build/web-portrait-review/index.html');
 await page.waitForFunction(()=>typeof System!=='undefined');
 await page.evaluate(async()=>{window.reviewCC=await System.import('cc');});
 await page.waitForFunction(()=>{const cc=window.reviewCC;const visit=n=>n?(n.getComponent?.('GameApp')??n.children.map(visit).find(Boolean)):undefined;const app=visit(cc.director.getScene());if(app?.model&&app.fontLoadingComplete){window.reviewApp=app;return true;}return false;},null,{timeout:60000});
 await page.evaluate(seedDungeonClears);
 const act=async action=>{await page.evaluate(action=>{const app=window.reviewApp;app.model.lockUntil=0;app.model.top=185;app.model.bottom=65;app.model.activate(action);},action);await page.waitForTimeout(1100);};
 const tap=async (action,id)=>{
  const point=await page.evaluate(({action,id})=>{const h=window.reviewApp.model;h.lockUntil=0;const e=h.layout().find(e=>e.action===action&&!e.disabled&&(!id||e.id===id));const box=document.querySelector('canvas').getBoundingClientRect();return {x:box.x+(e.x+e.w/2)/750*box.width,y:box.y+(e.y+e.h/2)/h.height*box.height};},{action,id});
  await page.mouse.click(point.x,point.y);await page.waitForTimeout(1100);
 };
 const shot=async name=>{
  const state=await page.evaluate(async()=>{const app=window.reviewApp,cc=await System.import('cc'),items=app.model.layout();return {error:app.startupError,hasNavigation:items.some(e=>/^(nav-|disciple-nav-)/.test(e.id)),height:app.model.height,bottom:app.model.bottom,labels:app.content.getComponentsInChildren(cc.Label).filter(l=>l.node.activeInHierarchy).map(l=>({name:l.node.name,text:l.string,size:l.fontSize}))};});
  assert.ok(!state.error,state.error);assert.equal(state.hasNavigation,false,'bottom navigation must stay removed');
  assert.ok(state.labels.length>10,'live Cocos labels missing');
  await page.screenshot({path:`docs/screenshots/disciple-portraits-20261009/cocos-${name}.png`});
 };
 await page.waitForFunction(()=>window.reviewApp.model.pageReady('disciple'),null,{timeout:60000});
 await act('nav:disciple');await shot('roster');
 const rendered=await page.evaluate(()=>{const app=reviewApp;return app.model.layout().filter(e=>/^roster-portrait-\d+$/.test(e.id)).map(e=>({image:e.image,texture:app.sprites.get(e.image)?.texture?.uuid}));});
 assert.equal(new Set(rendered.map(e=>e.image)).size,4);assert.ok(rendered.every(e=>e.texture));assert.equal(new Set(rendered.map(e=>e.texture)).size,4);
 await tap('detail:d1');assert.equal(await page.evaluate(()=>window.reviewApp.model.selectedId),'d1');await shot('detail');
 await tap('cultivate:d1');assert.equal(await page.evaluate(()=>window.reviewApp.model.training),true);await shot('training');
 const before=await page.evaluate(()=>window.reviewApp.model.adventure.xp('d1'));
 await tap('train:stone');assert.ok(await page.evaluate(()=>window.reviewApp.model.adventure.xp('d1'))>before);
 await page.evaluate(()=>{const h=window.reviewApp.model;h.adventure.state.training.d1={majorRealm:'nascent_soul',stage:'late',cultivationExp:10500,cultivationExpRequired:10500,cultivationOverflow:0,breakthroughInsightBonus:.05};h.alchemy.state.stones=36053;h.alchemy.state.herbs=644;h.onChange();});
 await page.waitForTimeout(250);await tap('breakthrough:open');assert.equal(await page.evaluate(()=>window.reviewApp.model.breakthroughOpen),true);await shot('breakthrough');
 await tap('breakthrough:back','disciple-header-back');assert.equal(await page.evaluate(()=>window.reviewApp.model.breakthroughOpen),false);await tap('breakthrough:open');await tap('breakthrough:back','break-return');assert.equal(await page.evaluate(()=>window.reviewApp.model.breakthroughOpen),false);await tap('training:back');await tap('roster');
 assert.equal(await page.evaluate(()=>window.reviewApp.model.training),false);
 assert.ok(await page.evaluate(()=>window.reviewApp.brushFont instanceof window.reviewCC.BitmapFont),'headlines must use bundled bitmap glyphs');
 for(const id of ['d1','d2']){
  await act('detail:'+id);await act('cultivate:'+id);await shot(id+'-training');
  await page.evaluate(id=>{const h=window.reviewApp.model;h.adventure.state.training[id]={majorRealm:'foundation',stage:'late',cultivationExp:5100,cultivationExpRequired:5100,cultivationOverflow:0,breakthroughInsightBonus:0};h.disciples.find(id).trait='tribulationless_body';h.onChange();},id);
  await page.waitForTimeout(250);await tap('breakthrough:open');await shot(id+'-breakthrough');
  await tap('breakthrough:begin');await page.waitForTimeout(4400);await shot(id+'-success');
  assert.equal(await page.evaluate(()=>reviewApp.model.layout().find(e=>e.id==='success-hero-art').image),'breakthroughCeremony');
  assert.ok(await page.evaluate(()=>window.reviewApp.model.layout().some(e=>e.id==='success-title'&&e.text==='破境功成')));
  const glyphSize=await page.evaluate(()=>{const app=window.reviewApp;const label=app.content.getComponentsInChildren(window.reviewCC.Label).find(l=>l.node.name==='success-title');return {requested:label.fontSize,rendered:label.actualFontSize};});
  assert.ok(glyphSize.rendered>=glyphSize.requested*.85,`success calligraphy shrank: ${JSON.stringify(glyphSize)}`);
  await tap('breakthrough:close-result');await tap('training:back');await act('nav:disciple');
 }
 await page.evaluate(()=>{reviewApp.model.tutorialStage=5;reviewApp.model.disciples.state.tokens=40;});
 await tap('recruit');await tap('candidate:2');await shot('recruit');
 const candidate=await page.evaluate(()=>reviewApp.model.disciples.candidates()[2]);
 await tap('confirm-recruit');assert.equal(await page.evaluate(()=>reviewApp.model.layout().find(e=>e.id==='reveal-portrait').image),candidate.appearanceId);await shot('recruit-result');
 await tap('view-recruited');await tap('training:back');await act('nav:disciple');
 await page.evaluate(()=>{const h=reviewApp.model;while(h.disciples.state.disciples.length<8){const result=h.disciples.recruit(0);if(!result.ok)throw Error(result.message);}h.onChange();});
 const faces=await page.evaluate(()=>reviewApp.model.disciples.state.disciples.map(d=>d.appearanceId));assert.equal(new Set(faces).size,8);
 await shot('full-roster');await page.setViewportSize({width:375,height:600});await act('nav:disciple');await shot('short');
 assert.deepEqual(errors,[]);console.log('PASS actual Cocos WebGL: distinct loaded textures, individual cultivation/breakthrough, candidate/result identity, 8 unique roster portraits, compact screen; no console/script errors.');
}finally{await browser.close();}

