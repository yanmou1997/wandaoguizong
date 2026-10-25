import {chromium} from 'playwright';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const base=process.env.SWORD_ARTIFACT_URL??'http://127.0.0.1:4173/build/web-sword-active-v2/index.html';
const folder=process.env.SWORD_ARTIFACT_OUTPUT??'docs/screenshots/sword-active-v2-20261024';
fs.mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const report={url:base,errors:[],frames:[],performance:[]};
const save=()=>fs.writeFileSync(`${folder}/review.json`,JSON.stringify(report,null,2)+'\n');
try{
 for(const [width,height,name] of [[375,667,'standard'],[390,844,'long']]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});
  page.on('pageerror',e=>report.errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))report.errors.push(`${r.status()} ${r.url()}`);});
  await page.goto(base);await page.waitForFunction(()=>typeof System!=='undefined');
  await page.evaluate(async()=>{window.cc=await System.import('cc');});
  await page.waitForFunction(()=>{const visit=n=>n?(n.getComponent?.('GameApp')??n.children.map(visit).find(Boolean)):null;const a=visit(cc.director.getScene());if(a?.model&&a.startup.done&&a.fontLoadingComplete){window.app=a;window.home=a.model;return true;}return false;},null,{timeout:60000});
  await page.waitForFunction(()=>app.resourcesReady()&&!home.pendingScreen,null,{timeout:60000});
  await page.evaluate(()=>{home.tutorialStage=5;home.welcomePending=false;home.modal=null;home.lockUntil=0;home.activate('nav:dungeon');});
  await page.waitForFunction(()=>app.resourcesReady()&&!home.pendingScreen&&home.screen==='dungeon'&&Date.now()>=home.lockUntil,null,{timeout:60000});
  await page.evaluate(()=>{home.rogue.selected=home.disciples.state.disciples.find(d=>d.path==='剑修').id;home.rogue.action('rogue:start');});
  await page.waitForFunction(()=>!!home.rogue.run&&!!app.worldRenderer);
  for(const [id,slug] of [['sword_qingming_sword_box','wanjian'],['sword_zhaxian_token','zhanxian']]){
   await page.evaluate(({id,slug})=>{
    const old=home.rogue.run,r=new old.constructor({...old.snapshot,artifactId:id,artifactQuality:'紫'},[],91,()=>.51,slug==='zhanxian'?'foundation':'qi_refining');
    home.rogue.run=r;window.reviewRun=r;r.invulnerable=1e6;r.spawnClock=999;r.attackClock=999;r.level=7;r.time=24;r.spawnStep=()=>{};
    r.routeLevels={'sword-count':2,'sword-pierce':1};for(const f of r.effects.items)f.active=false;
    if(slug==='zhanxian'){
     r.time=196;r.level=15;r.bossSpawned=true;r.bossIntro=0;
     const e=r.spawn('boss',-.6);e.x=r.x+190;e.y=r.y-170;e.hp=e.maxHp=6708;e.speed=0;e.bossCooldown=999;e.bornAt=0;
    }else for(const [kind,dx,dy] of [['bear',165,-135],['wolf',-90,-235],['wolf',235,-285],['wolf',-245,195],['wolf',240,225]]){
     const e=r.spawn(kind,0);e.x=r.x+dx;e.y=r.y+dy;e.hp=e.maxHp=kind==='bear'?1800:1000;e.speed=0;e.bornAt=0;
    }
    window.stepArtifact=r.update.bind(r);r.update=()=>{};window.reviewAge=0;home.onChange();
   },{id,slug});
   await page.waitForFunction(()=>app.resourcesReady()&&!home.pendingScreen,null,{timeout:60000});
   const button=await page.evaluate(()=>{const e=home.layout().find(e=>e.action==='rogue:artifact'),b=document.querySelector('canvas').getBoundingClientRect();return {x:b.x+(e.x+e.w/2)/750*b.width,y:b.y+(e.y+e.h/2)/home.height*b.height};});
   await page.touchscreen.tap(button.x,button.y);
   assert.ok(await page.evaluate(()=>reviewRun.artifactCooldown>0),'actual artifact button must cast');
   for(const [age,label] of [[0,'01-cast'],[.10,'02-form'],[.27,'03-flight'],[.52,'04-decay'],[1.1,'05-finished']]){
    await page.evaluate(age=>{while(reviewAge+1e-7<age){const dt=Math.min(1/120,age-reviewAge);stepArtifact(dt);reviewAge+=dt;}home.onChange();},age);
    await page.waitForTimeout(140);
    const state=await page.evaluate(()=>{
     const world=home.rogue.world(home.height),parts=[...app.worldRenderer.nodes.values()].flatMap(v=>(v.panels??[]).filter(p=>p.id.startsWith('artifact-')).map(p=>({id:p.id,alpha:p.opacity,uploaded:!!v.graphics?.model?.subModels.length})));
     return {time:reviewRun.time,age:reviewAge,elements:world.length,artifactElements:parts.length,blades:parts.filter(p=>p.id.endsWith('-blade')),rank0:parts.filter(p=>p.id.includes('-rank0-')&&p.id.endsWith('-blade')).length,rank1:parts.filter(p=>p.id.includes('-rank1-')&&p.id.endsWith('-blade')).length,contact:parts.find(p=>p.id.endsWith('-contact'))?.alpha??0,failed:[...app.failedSprites],drawCalls:cc.director.root.device.numDrawCalls,geometryBytes:[...app.worldRenderer.nodes.values()].reduce((sum,n)=>sum+(n.graphics?.model?.subModels.reduce((sum,m)=>sum+m.inputAssembler.vertexBuffers[0].size+m.inputAssembler.indexBuffer.size,0)??0),0)};
    });
    assert.deepEqual(state.failed,[]);assert.ok(state.blades.every(p=>p.uploaded),'all sword meshes must be uploaded in Cocos');
    if(age===0&&slug==='wanjian'){assert.equal(state.rank0,5);assert.equal(state.rank1,5);}
    if(age===0&&slug==='zhanxian')assert.equal(state.contact,1);
    if(age===1.1)assert.ok(!state.blades.some(p=>p.id.includes('-master-')||p.id.includes('-rank')));
    const screenshot=`${folder}/${name}-${slug}-${label}.png`;await page.screenshot({path:screenshot});
    report.frames.push({name,slug,label,screenshot,...state});save();
   }
   if(name==='long'){
    // Repeated full-build casts at 1.6s intervals are a stress fixture only.
    // Actual cooldown enforcement was checked through the real button above.
    const performance=await page.evaluate(async()=>{
     const r=reviewRun;r.level=10000;r.choices=[];r.spawnStep=()=>{};r.time=24;r.bossSpawned=false;
     for(const pool of [r.enemies,r.effects,r.bullets,r.floats,r.orbs])for(const item of pool.items)item.active=false;
     for(const route of ['sword-count','sword-pierce','sword-direction','sword-split','sword-orbit'])r.routeLevels[route]=6;
     for(let i=0;i<40;i++){const e=r.spawn('wolf',i*2.4);e.x=r.x+Math.cos(i*2.4)*(190+i*3);e.y=r.y+Math.sin(i*2.4)*(190+i*3);e.hp=e.maxHp=1e8;e.speed=0;e.bornAt=0;}
     r.attackClock=0;r.update=stepArtifact;r.artifactReadyAt=0;r.useArtifact();
     const timer=setInterval(()=>{r.artifactReadyAt=0;r.useArtifact();},1600);
     await new Promise(resolve=>setTimeout(resolve,1500));
     const samples=[],draws=[],worldSizes=[];let last=performance.now(),start=last,peakNodes=0;
     await new Promise(resolve=>{const frame=now=>{samples.push(now-last);last=now;draws.push(cc.director.root.device.numDrawCalls);worldSizes.push([...app.worldRenderer.nodes.values()].reduce((n,v)=>n+(v.panels?.length??1),0));peakNodes=Math.max(peakNodes,app.worldRenderer.nodes.size);if(now-start<6000)requestAnimationFrame(frame);else resolve();};requestAnimationFrame(frame);});
     clearInterval(timer);r.update=()=>{};samples.sort((a,b)=>a-b);
     const renderNodes=[...app.worldRenderer.nodes.values(),...Object.values(app.worldRenderer.idle).flat()];
     return {fps:samples.length/samples.reduce((a,b)=>a+b,0)*1000,p95ms:samples[Math.floor(samples.length*.95)],averageDrawCalls:draws.reduce((a,b)=>a+b,0)/draws.length,peakDrawCalls:Math.max(...draws),peakElements:Math.max(...worldSizes),peakNodes,geometryBytes:renderNodes.reduce((sum,n)=>sum+(n.graphics?.model?.subModels.reduce((sum,m)=>sum+m.inputAssembler.vertexBuffers[0].size+m.inputAssembler.indexBuffer.size,0)??0),0),colors:app.worldRenderer.colors.size,pools:[r.enemies.items.length,r.bullets.items.length,r.effects.items.length,r.orbs.items.length]};
    });
    assert.deepEqual(performance.pools,[64,240,180,96]);assert.ok(performance.geometryBytes<20*1024*1024);assert.ok(performance.averageDrawCalls<240);assert.ok(performance.peakNodes<240);
    report.performance.push({slug,...performance});save();console.log(slug,JSON.stringify(performance));
   }
  }
  await page.close();
 }
 assert.deepEqual(report.errors,[]);save();console.log(`PASS Cocos sword artifacts: two phone sizes, real touch casts, five stages, uploaded geometry and repeated full-build stress. ${folder}`);
}finally{save();await browser.close();}
