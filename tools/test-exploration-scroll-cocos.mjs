import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// Run against a freshly built Cocos project: Canvas preview cannot expose node
// churn, Mask allocations or retained Cocos touch bindings.
const folder='docs/screenshots/exploration-scroll-fix-20261019';
fs.mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:375,height:600},hasTouch:true}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto('http://127.0.0.1:4173/build/web-exploration-review/index.html');
 await page.waitForFunction(()=>typeof System!=='undefined');
 await page.evaluate(async()=>window.cc=await System.import('cc'));
 await page.waitForFunction(()=>{const visit=n=>n?(n.getComponent?.('GameApp')??n.children.map(visit).find(Boolean)):undefined;const app=visit(cc.director.getScene());if(app?.model&&app.fontLoadingComplete&&app.startup.done){window.app=app;window.h=app.model;return true;}return false;},null,{timeout:60000});
 await page.evaluate(()=>{h.top=185;h.bottom=65;h.screen='exploration';h.onChange();});
 await page.waitForFunction(()=>app.resourcesReady(),null,{timeout:60000});
 await page.waitForTimeout(500);
 await page.evaluate(()=>{
  h.modal={title:'游 历 归 来',body:''};
  h.receipt={title:'游 历 归 来',subtitle:'青云山外 · 深入路线',detail:'收获已入库',at:Date.now(),rewards:[],exploration:{map:0,area:'青云山外',route:'深入路线',minutes:2,nodes:5,discipleName:'白映雪',cultivation:400,stones:620,herbs:50,materials:{spirit_crystal:12,spirit_fruit:5,spirit_ore:6,beast_core:4,spring_essence:2,breakthrough_jade:1},artifacts:[],notes:['行囊丰盈，平安归宗。']}};
  h.explorePortrait='disciplePortrait1';h.onChange();
 });
 await page.waitForTimeout(350);
 const geometry=await page.evaluate(()=>{
  const e=h.layout(),b=h.explorationScrollBounds,r=document.querySelector('canvas').getBoundingClientRect();
  return {clip:{x:r.x,y:r.y,width:r.width,height:(b.top-2)/h.height*r.height},heading:e.filter(item=>/^explore-result-(title|route|tagline)$/.test(item.id)).map(({id,y,h,scrollContent,clipArea})=>({id,y,h,scrollContent,clipArea})),top:b.top};
 });
 assert.equal(geometry.heading.length,3);
 for(const title of geometry.heading){assert.ok(!title.scrollContent&&!title.clipArea,title.id+' belongs to the fixed header');assert.ok(title.y+title.h<=geometry.top,title.id+' ends above the scroll viewport');}
 const headerBefore=await page.screenshot({clip:geometry.clip});
 await page.screenshot({path:`${folder}/fixed-top.png`});
 const result=await page.evaluate(async()=>{
  const times=[],roots=new Set(),masks=new Set(),nodesBefore=app.renderedPage.nodes,initialIds=new Map([...nodesBefore].map(([id,node])=>[id,node.uuid]));
  let destroyed=0;const destroy=cc.Node.prototype.destroy;cc.Node.prototype.destroy=function(){destroyed++;return destroy.apply(this,arguments);};
  const max=h.explorationScrollBounds.max;
  try{
   for(let i=0;i<30;i++){
    const t=performance.now();h.scrollExploration(max/30);app.render();times.push(performance.now()-t);roots.add(app.content.uuid);
    for(const node of app.content.children)if(node.name.startsWith('ExploreClipArea-'))masks.add(node.uuid);
    await new Promise(resolve=>requestAnimationFrame(resolve));
   }
  }finally{cc.Node.prototype.destroy=destroy;}
  const nodesRetained=[...app.renderedPage.nodes].every(([id,node])=>initialIds.get(id)===node.uuid),body=app.content.children.find(n=>n.name.startsWith('ExploreClipArea-'));
  return {rootCount:roots.size,maskCount:masks.size,destroyCalls:destroyed,nodesRetained,max,scroll:h.explorationScroll,renderMs:times,mean:times.reduce((s,t)=>s+t,0)/times.length,headerAboveBody:['explore-result-title','explore-result-route','explore-result-tagline','explore-result-header-cloud'].every(id=>{const node=app.renderedPage.nodes.get(id);return node.parent===app.content&&node.getSiblingIndex()>body.getSiblingIndex();})};
 });
 assert.equal(result.rootCount,1,'a drag keeps the same HomeUI scene');
 assert.equal(result.maskCount,1,'a drag keeps the same body Mask');
 assert.equal(result.destroyCalls,0,'a drag does not destroy render nodes');
 assert.equal(result.nodesRetained,true,'text, art, Mask and footer nodes are retained');
 assert.equal(result.headerAboveBody,true,'the fixed header is a sibling drawn above the masked body');
 assert.ok(Math.abs(result.scroll-result.max)<.01,'the final rewards remain reachable');
 const headerAfter=await page.screenshot({clip:geometry.clip});
 assert.ok(headerBefore.equals(headerAfter),'header pixels remain identical across the entire scroll');
 await page.screenshot({path:`${folder}/fixed-end.png`});
 await page.evaluate(()=>{h.scrollExploration(-1e6);h.onChange();});await page.waitForTimeout(150);
 assert.ok(headerBefore.equals(await page.screenshot({clip:geometry.clip})),'reverse scrolling preserves the header too');
 // A previously offscreen button must gain a real Cocos hit target without
 // rebuilding its card. This catches stale closures and missing listeners.
 await page.evaluate(()=>{
  window.originalLayout=h.layout;
  h.lockUntil=0;
  h.layout=()=>h.applyExplorationScroll([
   {id:'test-scroll',kind:'panel',x:0,y:0,w:0,h:0,scrollLayout:{key:'retained-control',top:200,bottom:900,height:1400}},
   {id:'test-control',kind:'panel',x:100,y:1100,w:550,h:100,fill:'#17605A',scrollContent:true,action:'explore:adjust'},
   {id:'test-control-label',kind:'text',x:120,y:1120,w:510,h:60,text:'调整路线',size:30,color:'#FFFFFF',scrollContent:true},
  ]);
  app.render();
 });
 const button=await page.evaluate(()=>{
  const item=app.renderedPage.items.find(item=>item.id==='test-control');
  if(!item)return null;
  const node=app.renderedPage.nodes.get(item.id),root=app.content.uuid,uuid=node.uuid,wasActive=node.getChildByName('ExploreHitTarget').active;
  h.scrollExploration(1e6);app.render();
  const current=app.renderedPage.items.find(e=>e.id===item.id),hit=current.hit??current,r=document.querySelector('canvas').getBoundingClientRect();
  return {sameRoot:root===app.content.uuid,sameNode:uuid===app.renderedPage.nodes.get(item.id).uuid,wasActive,isActive:app.renderedPage.nodes.get(item.id).getChildByName('ExploreHitTarget').active,point:{x:r.x+(hit.x+hit.w/2)/750*r.width,y:r.y+(hit.y+hit.h/2)/h.height*r.height}};
 });
 assert.ok(button,'scroll fixture exposes its real Cocos control');
 assert.equal(button.wasActive,false,'button starts outside the viewport');
 assert.equal(button.sameRoot,true);assert.equal(button.sameNode,true);
 assert.equal(button.isActive,true,'revealing the button updates its retained hit target');
 await page.touchscreen.tap(button.point.x,button.point.y);await page.waitForTimeout(400);
 assert.equal(await page.evaluate(()=>h.receipt),null,'the revealed retained control handles its real touch action');
 await page.evaluate(()=>{h.layout=window.originalLayout;});
 assert.deepEqual(errors,[]);
 fs.writeFileSync(`${folder}/fixed-metrics.json`,JSON.stringify(result,null,2));
 console.log(`PASS actual Cocos scroll: one root / one Mask / zero destroyed nodes over 30 updates; unchanged header pixels; mean render ${result.mean.toFixed(2)} ms.`);
}finally{await browser.close();}
