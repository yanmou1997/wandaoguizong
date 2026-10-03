import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {writeFileSync} from 'node:fs';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:750,height:1334}}),errors=[],results=[];
page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto('http://127.0.0.1:4173/build/web-upgrade-fix/index.html');await page.waitForTimeout(4000);
 await page.evaluate(async()=>{
  window.cc=await System.import('cc');window.app=cc.director.getScene().getChildByName('GameApp').getComponent('GameApp');
  window.metrics={renders:0,largeAllocations:0,bytes:0};
  const render=app.render.bind(app);app.render=()=>{metrics.renders++;render();};
  const device=cc.director.root.device,create=device.createBuffer.bind(device);
  device.createBuffer=info=>{metrics.bytes+=info.size;if(info.size>1e6)metrics.largeAllocations++;return create(info);};
  window.touch=(id,x,y)=>({getID:()=>id,getUILocation:()=>app.content.getComponent(cc.UITransform).convertToWorldSpaceAR(new cc.Vec3(x,-y,0))});
 });
 for(let path=0;path<3;path++){
  await page.evaluate(path=>{app.model.screen='dungeon';app.model.rogue.selected=app.model.disciples.state.disciples[path].id;app.model.rogue.action('rogue:start');const r=app.model.rogue.run;r.invulnerable=9999;r.hp=r.maxHp=1e7;for(let i=0;i<40;i++){const e=r.spawn('wolf');if(e){e.x=r.x+100+Math.cos(i)*90;e.y=r.y+Math.sin(i)*90;e.hp=e.maxHp=1e8;}}},path);
  await page.waitForTimeout(150);
  for(let upgrade=0;upgrade<6;upgrade++){
   await page.evaluate(()=>{const r=app.model.rogue.run;r.x=1100;app.touchStart(touch(1,100,1100));app.touchMove(touch(1,132,1100));r.xp=r.xpNeeded;});
   await page.waitForFunction(()=>app.model.rogue.run.choices.length>0&&app.combatHudNodes.has('upgrade-0'));
   await page.waitForTimeout(250);
   const immediate=await page.evaluate(()=>{
    metrics={renders:0,largeAllocations:0,bytes:0};
    const r=app.model.rogue.run,button=app.combatHudNodes.get('upgrade-0').node;
    button.emit(cc.Node.EventType.TOUCH_END);
    return {choices:r.choices.length,held:app.joystick?.id,renders:metrics.renders};
   });
   assert.equal(immediate.choices,0);assert.equal(immediate.held,1);assert.equal(immediate.renders,0,'no rebuilding scene inside touch dispatch');
   await page.waitForTimeout(100);
   const result=await page.evaluate(()=>({ ...metrics,moveX:app.model.rogue.run.moveX,bufferBytes:cc.director.root.device.memoryStatus.bufferSize}));
   assert.equal(result.renders,1,'one rebuild per upgrade');assert.equal(result.moveX,1,'held left thumb resumes without a new touch');
   assert.ok(result.largeAllocations<=2&&result.bytes<8*1024*1024,JSON.stringify(result));
   results.push({path,upgrade,...result});
   await page.evaluate(()=>app.touchEnd(touch(1,132,1100)));
  }
  await page.evaluate(()=>{app.model.rogue.run.status='lose';app.model.rogue.action('rogue:settle');});await page.waitForTimeout(100);
 }
 assert.deepEqual(errors,[]);
 writeFileSync('temp/cocos-upgrade-results.json',JSON.stringify({results,errors},null,2));
 console.log('PASS Cocos: 18 upgrades, one deferred HUD rebuild each, held-thumb recovery, bounded allocation.',{maxAllocationBytes:Math.max(...results.map(r=>r.bytes)),maxLargeAllocations:Math.max(...results.map(r=>r.largeAllocations))});
}finally{await browser.close();}
