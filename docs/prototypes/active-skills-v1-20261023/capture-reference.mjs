import {chromium} from 'playwright';
import fs from 'node:fs';

// Isolated review fixtures in the existing Cocos build. No game source edits.
const folder='docs/prototypes/active-skills-v1-20261023/reference';
fs.mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const entries=[
 {slug:'01-wanjian',id:'sword_qingming_sword_box',path:'剑修',boss:false},
 {slug:'02-zhanxian',id:'sword_zhaxian_token',path:'剑修',boss:true},
 {slug:'03-shanhe',id:'scholar_shanhe_scroll',path:'儒修',boss:false},
 {slug:'04-tianshu',id:'scholar_heavenly_book',path:'儒修',boss:false},
];
const metadata=[];
try{
 const page=await browser.newPage({viewport:{width:750,height:1334},deviceScaleFactor:1,hasTouch:true});
 await page.goto('http://127.0.0.1:4173/build/web-sword-a-review/index.html');
 await page.waitForFunction(()=>typeof System!=='undefined');
 await page.evaluate(async()=>{window.cc=await System.import('cc');});
 await page.waitForFunction(()=>{const visit=n=>n?(n.getComponent?.('GameApp')??n.children.map(visit).find(Boolean)):null;const a=visit(cc.director.getScene());if(a?.model&&a.startup.done&&a.fontLoadingComplete){window.app=a;window.home=a.model;return true;}return false;},null,{timeout:60000});
 await page.waitForFunction(()=>app.resourcesReady()&&!home.pendingScreen,null,{timeout:60000});
 await page.evaluate(()=>{home.tutorialStage=5;home.welcomePending=false;home.modal=null;home.picker=null;home.lockUntil=0;home.activate('nav:dungeon');});
 await page.waitForFunction(()=>app.resourcesReady()&&!home.pendingScreen&&home.screen==='dungeon'&&Date.now()>=home.lockUntil,null,{timeout:60000});
 const start=await page.evaluate(()=>{home.rogue.selected=home.disciples.state.disciples.find(d=>d.path==='剑修').id;const e=home.layout().find(e=>e.action==='rogue:start'),b=document.querySelector('canvas').getBoundingClientRect();return {x:b.x+(e.x+e.w/2)/750*b.width,y:b.y+(e.y+e.h/2)/home.height*b.height};});
 await page.touchscreen.tap(start.x,start.y);
 await page.waitForFunction(()=>!!home.rogue.run&&!!app.worldRenderer);
 for(const entry of entries){
  const state=await page.evaluate(entry=>{
   const old=home.rogue.run,d=home.disciples.state.disciples.find(d=>d.path===entry.path);
   const snapshot={...home.rogue.store.snapshot(d.id),artifactId:entry.id,artifactQuality:'紫'};
   const r=new old.constructor(snapshot,[],91,()=>.51,entry.boss?'foundation':'qi_refining');
   home.rogue.run=r;window.referenceRun=r;r.invulnerable=1e6;r.spawnClock=999;r.attackClock=999;
   r.level=entry.boss?15:7;r.time=entry.boss?196:24;r.eliteCount=10;r.beastTideWarnings=[true];
   r.routeLevels=entry.path==='剑修'?{'sword-count':2,'sword-pierce':1}:{'scholar-range':2,'scholar-multicast':1};
   for(const pool of [r.effects,r.bullets,r.enemies,r.numbers,r.orbs])if(pool)for(const item of pool.items)item.active=false;
   if(entry.boss){
    r.bossSpawned=true;r.bossIntro=0;const e=r.spawn('boss',-.6);e.x=r.x+190;e.y=r.y-170;e.hp=e.maxHp=6708;e.speed=0;e.bossCooldown=100;e.bornAt=0;
   }else{
    for(const [kind,dx,dy] of [['bear',165,-135],['wolf',-90,-235],['wolf',235,-285],['wolf',-245,195],['wolf',240,225]]){
     const e=r.spawn(kind,0);e.x=r.x+dx;e.y=r.y+dy;e.hp=e.maxHp=kind==='bear'?1800:1000;e.speed=0;e.bornAt=0;
    }
   }
   r.update=()=>{};home.onChange();
   return {skill:r.artifact.active,artifact:r.artifact.name,path:r.snapshot.path,referenceDungeon:r.dungeonId,width:750,height:home.height};
  },entry);
  await page.waitForFunction(()=>app.resourcesReady()&&!home.pendingScreen,null,{timeout:60000});
  await page.waitForTimeout(250);
  await page.screenshot({path:`${folder}/${entry.slug}-clean.png`});
  await page.evaluate(()=>{referenceRun.useArtifact();home.onChange();});
  await page.waitForTimeout(120);
  await page.screenshot({path:`${folder}/${entry.slug}-current.png`});
  metadata.push({...entry,...state});
  console.log(`Captured ${entry.slug} ${state.skill}`);
 }
 fs.writeFileSync(`${folder}/capture-info.json`,JSON.stringify({source:'Existing Cocos WebGL build web-sword-a-review; isolated staged combat fixtures, not live player session',entries:metadata},null,2)+'\n');
}finally{await browser.close();}
