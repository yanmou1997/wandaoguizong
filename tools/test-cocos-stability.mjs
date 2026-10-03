import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:750,height:1334}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto('http://127.0.0.1:4173/build/'+(process.argv[2]??'web-stability')+'/index.html');
 await page.waitForTimeout(5000);
 await page.evaluate(async()=>{window.testCC=await System.import('cc');});
 await page.waitForFunction(()=>window.testCC.director.root&&window.testCC.director.getScene()?.getChildByName('GameApp')?.getComponent('GameApp')?.sprites.size>=12,{},{timeout:30000});
 const initial=await page.evaluate(async()=>{const cc=await System.import('cc');return cc.director.root.device.memoryStatus.bufferSize;});
 const rounds=[];
 for(let round=0;round<6;round++){
  await page.evaluate(async round=>{
   const cc=await System.import('cc'),app=cc.director.getScene().getChildByName('GameApp').getComponent('GameApp'),home=app.model;
   home.screen='dungeon';home.rogue.selected=home.disciples.state.disciples[round%3].id;home.rogue.action('rogue:start');
   const run=home.rogue.run;if(!run)throw Error('failed to start');
   run.invulnerable=9999;run.hp=run.maxHp=1000000;run.spawnClock=999;
   const routes=[['sword-count','sword-pierce','sword-direction','sword-split','sword-orbit'],['scholar-range','scholar-multicast','scholar-chain','scholar-ink','scholar-control','scholar-echo'],['beast-count','beast-blood','beast-codex','beast-guard','beast-breed','beast-fury']];
   for(const route of routes[round%3])run.routeLevels[route]=6;
   for(let i=0;i<40;i++){const e=run.spawn(i%4?'wolf':'archer');if(e){e.x=run.x+Math.cos(i*2.4)*(80+i*3);e.y=run.y+Math.sin(i*2.4)*(80+i*3);e.hp=e.maxHp=1e8;}}
  },round);
  await page.waitForTimeout(6000);
  const active=await page.evaluate(async()=>{
   const cc=await System.import('cc'),app=cc.director.getScene().getChildByName('GameApp').getComponent('GameApp');
   const graphics=app.worldLayer.getComponentsInChildren(cc.Graphics);
   return {bufferBytes:cc.director.root.device.memoryStatus.bufferSize,graphics:graphics.length,nodes:app.worldLayer.children.length,maxShapeBytes:Math.max(0,...graphics.flatMap(g=>g.model?.subModels.map(s=>s.inputAssembler.vertexBuffers[0].size+s.inputAssembler.indexBuffer.size)??[]))};
  });
  assert.ok(active.graphics>0);assert.ok(active.maxShapeBytes<128*1024,JSON.stringify(active));assert.ok(active.bufferBytes<24*1024*1024,JSON.stringify(active));
  await page.evaluate(async()=>{const cc=await System.import('cc'),app=cc.director.getScene().getChildByName('GameApp').getComponent('GameApp');app.model.rogue.run.status='lose';app.model.rogue.action('rogue:settle');});
  await page.waitForTimeout(400);
  const released=await page.evaluate(async()=>{const cc=await System.import('cc');return cc.director.root.device.memoryStatus.bufferSize;});
  rounds.push({round,...active,released});
 }
 for(let i=3;i<rounds.length;i++)assert.ok(Math.abs(rounds[i].released-rounds[i-3].released)<256*1024,'GPU buffers must return to the same per-path baseline');
 assert.deepEqual(errors,[]);
 writeFileSync('temp/cocos-stability-results.json',JSON.stringify({initial,rounds,errors},null,2));
 console.log('PASS actual Cocos WebGL: six high-load combat entries/exits; bounded GPU buffers.',{initial,rounds});
}finally{await browser.close();}
