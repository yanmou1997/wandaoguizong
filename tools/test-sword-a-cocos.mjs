import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// Review the real Cocos WebGL build, including its merged Graphics geometry.
const base=process.env.SWORD_COCOS_URL??'http://127.0.0.1:4173/build/web-sword-a-review/index.html';
const folder=process.env.SWORD_COCOS_OUTPUT??'docs/screenshots/sword-a-20261023';
fs.mkdirSync(folder,{recursive:true});
const errors=[],reviews=[];
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const save=()=>fs.writeFileSync(`${folder}/review.json`,JSON.stringify({url:base,errors,reviews},null,2)+'\n');
try{
 for(const [width,height,name] of [[390,844,'long-phone'],[375,667,'standard-phone']]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(`${r.status()} ${r.url()}`);});
  await page.route('**/favicon.ico',r=>r.fulfill({status:204,body:''}));
  await page.goto(base);await page.waitForFunction(()=>typeof System!=='undefined');
  await page.evaluate(async()=>{window.cc=await System.import('cc');});
  await page.waitForFunction(()=>{const visit=n=>n?(n.getComponent?.('GameApp')??n.children.map(visit).find(Boolean)):null;const a=visit(cc.director.getScene());if(a?.model&&a.startup.done&&a.fontLoadingComplete){window.app=a;window.home=a.model;return true;}return false;},null,{timeout:60000});
  await page.waitForFunction(()=>app.resourcesReady()&&!home.pendingScreen,null,{timeout:60000});
  await page.evaluate(()=>{home.tutorialStage=5;home.welcomePending=false;home.modal=null;home.picker=null;home.lockUntil=0;home.activate('nav:dungeon');});
  await page.waitForFunction(()=>app.resourcesReady()&&!home.pendingScreen&&home.screen==='dungeon'&&Date.now()>=home.lockUntil,null,{timeout:60000});
  const start=await page.evaluate(()=>{home.rogue.selected=home.disciples.state.disciples.find(d=>d.path==='剑修').id;const e=home.layout().find(e=>e.action==='rogue:start'),b=document.querySelector('canvas').getBoundingClientRect();return {x:b.x+(e.x+e.w/2)/750*b.width,y:b.y+(e.y+e.h/2)/home.height*b.height};});
  await page.touchscreen.tap(start.x,start.y);
  await page.waitForFunction(()=>!!home.rogue.run&&!!app.worldRenderer);
  const fixture=async kind=>{
   await page.evaluate(kind=>{
    const previous=home.rogue.run,r=new previous.constructor(previous.snapshot,[],91,()=>.51,kind==='boss'?'foundation':'qi_refining');
    home.rogue.run=r;window.reviewRun=r;r.invulnerable=1e6;r.spawnClock=999;r.attackClock=0;r.level=kind==='boss'?15:7;
    r.routeLevels=kind==='boss'?{'sword-count':4,'sword-pierce':3,'sword-direction':2,'sword-split':3,'sword-orbit':4}:{'sword-count':2,'sword-pierce':1};
    for(const f of r.effects.items)f.active=false;
    if(kind==='boss'){
     r.time=196;r.bossSpawned=true;r.bossIntro=0;r.eliteCount=10;r.beastTideWarnings=[true];
     const e=r.spawn('boss',-.6);e.x=r.x+225;e.y=r.y-155;e.hp=e.maxHp=6708;e.speed=0;e.bossCooldown=100;e.bornAt=0;
    }else{
     r.time=24;
     for(const [kind,dx,dy] of [['bear',265,-65],['wolf',-235,-225],['wolf',245,-240],['wolf',-230,240],['wolf',245,255]]){
      const e=r.spawn(kind,0);e.x=r.x+dx;e.y=r.y+dy;e.hp=e.maxHp=kind==='bear'?220:180;e.speed=0;e.bornAt=0;
     }
    }
    window.stepSword=r.update.bind(r);r.update=()=>{};window.reviewElapsed=0;home.onChange();
   },kind);
   await page.waitForFunction(()=>app.resourcesReady()&&!home.pendingScreen,null,{timeout:60000});
  };
  const frame=async(age,label)=>{
   await page.evaluate(age=>{while(reviewElapsed+1e-7<age){const dt=Math.min(1/120,age-reviewElapsed);stepSword(dt);reviewElapsed+=dt;}home.onChange();},age);
   await page.waitForTimeout(180);
   const state=await page.evaluate(()=>{
    const r=reviewRun,world=home.rogue.world(home.height),parts=[...app.worldRenderer.nodes.values()].flatMap(v=>(v.panels??[]).map(p=>({p,v})));
    const blades=parts.filter(({p})=>p.id.startsWith('flying-sword-')&&p.id.endsWith('-blade'));
    return {time:r.time,elapsed:reviewElapsed,blades:blades.map(({p,v})=>({id:p.id,opacity:p.opacity,x:p.x,y:p.y,width:p.w,rotation:p.rotation,uploaded:!!v.graphics?.model?.subModels.length})),launch:world.some(e=>e.id.startsWith('sword-launch-')&&e.opacity>.05),windup:world.some(e=>e.id.startsWith('array-sword-')),impact:world.some(e=>e.id.startsWith('sword-hit-flash-')),orbit:world.filter(e=>/^orbit-.*-blade$/.test(e.id)).length,tailWidths:world.filter(e=>e.id.startsWith('flying-sword-')&&e.id.endsWith('-afterimage')).map(e=>e.w),pools:[r.enemies.items.length,r.bullets.items.length,r.effects.items.length,r.orbs.items.length],failed:[...app.failedSprites]};
   });
   const screenshot=`${folder}/${name}-${label}.png`;await page.screenshot({path:screenshot});
   assert.deepEqual(state.pools,[64,240,180,96]);assert.deepEqual(state.failed,[]);
   assert.ok(state.blades.every(b=>b.uploaded&&b.opacity>=.95),'engine must upload opaque metal blades');
   assert.ok(state.tailWidths.every(w=>w<=96*2.3),'finite wakes stay within the prototype budget');
   reviews.push({name,label,screenshot,...state});save();return state;
  };
  await fixture('wave');
  const windup=await frame(.05,'01-windup');assert.ok(windup.windup);
  const launch=await frame(.15,'02-launch');assert.ok(launch.blades.length>=3&&launch.launch&&!launch.windup);
  const flight=await frame(.40,'03-flight');assert.ok(flight.blades.length>=3&&!flight.windup);
  const same=launch.blades.find(b=>flight.blades.some(f=>f.id===b.id)),later=flight.blades.find(b=>b.id===same.id);
  assert.ok(later.x-same.x>90,'physical sword must visibly move through open ground');
  const hit=await frame(.72,'04-impact');assert.ok(hit.impact,'contact flash follows actual collision');
  await fixture('boss');const boss=await frame(.55,'05-boss');assert.equal(boss.orbit,3);assert.ok(boss.blades.length>=6);
  // Let the same attack loop run naturally for several cycles in engine frames.
  await page.evaluate(()=>{reviewRun.update=stepSword;});await page.waitForTimeout(3600);
  assert.ok(await page.evaluate(()=>reviewRun.attackNumber>=3));
  await page.close();
 }
 assert.deepEqual(errors,[]);save();console.log(`PASS sword A in real Cocos: two phones, launch/travel/impact, three orbit blades, visible secondary swords and natural repeated attacks. ${folder}`);
}finally{save();await browser.close();}
