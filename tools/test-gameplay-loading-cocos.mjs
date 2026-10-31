import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import fs from 'node:fs';

// A fresh Creator build is required; this is intentionally separate from preview/domain tests.
const url=process.argv[2]??process.env.COCOS_REVIEW_URL??'http://127.0.0.1:4173/build/web-self-audit-20261026/index.html';
const out='temp/gameplay-loading-cocos-review';fs.mkdirSync(out,{recursive:true});
const report={url,passed:false,errors:[],checkpoints:[],release:null,pause:null,resourceWait:null};
const save=()=>fs.writeFileSync(`${out}/review.json`,JSON.stringify(report,null,2)+'\n');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
let page;
try{
 page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
 page.on('pageerror',error=>report.errors.push(error.message));
 page.on('response',response=>{if(response.status()>=400&&!response.url().endsWith('favicon.ico'))report.errors.push(`${response.status()} ${response.url()}`);});
 await page.goto(url);await page.waitForFunction(()=>typeof System!=='undefined');
 await page.evaluate(async()=>{window.reviewCC=await System.import('cc');});
 await page.waitForFunction(()=>{
  const visit=node=>node?(node.getComponent?.('GameApp')??node.children.map(visit).find(Boolean)):null;
  const app=visit(reviewCC.director.getScene());if(app?.startup.done&&app.fontLoadingComplete){window.reviewApp=app;window.home=app.model;return true;}return false;
 },null,{timeout:60000});
 await page.evaluate(()=>{home.tutorialStage=5;home.welcomePending=false;home.modal=null;home.lockUntil=0;home.onChange();});
 const ready=async screen=>{
  await page.waitForFunction(screen=>{const app=reviewApp,names=Array.from(app.neededSprites);return names.some(name=>typeof name!=='string')||home.screen===screen&&!home.pendingScreen&&!app.waitingForArt&&!app.assetsChanged&&!app.renderPending&&names.every(name=>!!app.sprites.get(name)?.isValid);},screen,{timeout:60000});
  const invalid=await page.evaluate(()=>Array.from(reviewApp.neededSprites).filter(name=>typeof name!=='string').map(name=>Object.prototype.toString.call(name)));
  assert.deepEqual(invalid,[],`${screen}: every required resource name must remain a string after the Cocos build`);
 };
 const act=async action=>page.evaluate(action=>{home.lockUntil=0;home.activate(action);},action);
 const checkpoint=async label=>{
  const state=await page.evaluate(()=>{
   const app=reviewApp,entry=app.renderedPage,images=(entry?.items??[]).filter(item=>item.kind==='image').map(item=>{
    const node=entry.nodes.get(item.id),sprite=node?.getComponent(reviewCC.Sprite)??node?.getComponentInChildren(reviewCC.Sprite);
    return {id:item.id,image:item.image,valid:!!sprite?.spriteFrame?.isValid&&!!sprite.spriteFrame.texture?.isValid};
   });
   return {screen:home.screen,sprites:[...app.sprites.keys()].sort(),needed:[...app.neededSprites].sort(),failed:[...app.failedSprites],images};
  });
  assert.deepEqual(state.failed,[],`${label}: image loads succeed`);
  assert.ok(state.images.every(image=>image.valid),`${label}: all displayed image nodes have valid Cocos textures: ${JSON.stringify(state.images.filter(image=>!image.valid))}`);
  report.checkpoints.push({label,...state});save();return state;
 };

 await ready('home');
 const initial=await checkpoint('home');
 const allowed=await page.evaluate(()=>[...reviewApp.requiredNames('home'),'startupScene']);
 assert.deepEqual(initial.sprites.filter(name=>!allowed.includes(name)),[],'home does not eagerly load unrelated sprites');
 assert.equal(initial.sprites.some(name=>/^(explorePortrait|enemyAtlas|moonFoxAtlas|chixiaoDragon|boneEmperor)/.test(name)),false);
 assert.equal(initial.sprites.filter(name=>/^disciplePortrait/.test(name)).length,1,'only the actual home portrait is loaded');
 await page.screenshot({path:`${out}/home.png`});

 await act('nav:exploration');await ready('exploration');
 const firstMap=await checkpoint('exploration-qingyun');
 const regions=['explorationQingyun','explorationForest','explorationRuins','explorationAbyss','explorationMoonwood','explorationAncientArray','explorationThunderSea','explorationHeavenGate'];
 assert.deepEqual(firstMap.sprites.filter(name=>regions.includes(name)),['explorationQingyun']);
 const currentPortraits=await page.evaluate(()=>home.disciples.state.disciples.map(d=>d.appearanceId));
 assert.deepEqual(firstMap.sprites.filter(name=>/^explorePortrait/.test(name)).sort(),currentPortraits.map(name=>name.replace('disciplePortrait','explorePortrait')).sort(),'exploration loads current disciples, not all 36 portraits');
 await act('map:4');await ready('exploration');
 const secondMap=await checkpoint('exploration-moonwood');
 assert.ok(secondMap.images.some(image=>image.image==='explorationMoonwood'));
 assert.deepEqual(secondMap.sprites.filter(name=>regions.includes(name)).sort(),['explorationQingyun','explorationMoonwood'].sort());

 await act('nav:disciple');await ready('disciple');
 const roster=await checkpoint('roster');
 assert.deepEqual(roster.sprites.filter(name=>/^disciplePortrait/.test(name)).sort(),[...currentPortraits].sort());
 const offers=await page.evaluate(()=>home.disciples.candidates().map(d=>d.appearanceId));
 await act('recruit');await ready('disciple');
 for(let index=0;index<offers.length;index++){
  await act(`candidate:${index}`);await ready('disciple');
  const recruitment=await checkpoint(`recruitment-candidate-${index}`);
  assert.ok(recruitment.images.some(image=>image.id==='reveal-portrait'&&image.image===offers[index]),`selected candidate ${offers[index]} has a real rendered sprite`);
  assert.deepEqual(recruitment.sprites.filter(name=>/^disciplePortrait/.test(name)).sort(),[...new Set([...currentPortraits,...offers.slice(0,index+1)])].sort(),'candidate portraits load as each offer is viewed');
 }
 await act('candidate:1');await act('confirm-recruit');await ready('disciple');
 assert.equal(await page.evaluate(()=>home.disciples.state.disciples.at(-1).appearanceId),offers[1]);
 await act('recruit:roster');await ready('disciple');
 await page.screenshot({path:`${out}/recruited-roster.png`});

 // Age only unused resources. Deferred Cocos node destruction must precede texture release.
 await act('nav:home');await ready('home');
 const retired=await page.evaluate(()=>{
  const app=reviewApp,name='explorationMoonwood',frame=app.sprites.get(name);
  if(!frame||app.neededSprites.has(name))throw Error('expected an unused loaded map texture');
  window.retiredMapFrame=frame;
  const stale=Date.now()-60000;for(const key of app.assetLastUsed.keys())if(!app.neededSprites.has(key))app.assetLastUsed.set(key,stale);
  app.releaseIdleArt(Date.now());return {name,scheduled:app.retiringSprites.has(name),validBefore:frame.isValid};
 });
 assert.equal(retired.scheduled,true);
 await page.waitForTimeout(750);
 await page.waitForFunction(()=>!reviewApp.sprites.has('explorationMoonwood'),null,{timeout:10000});
 const released=await page.evaluate(()=>({stillRegistered:reviewApp.releaseSprites.has('explorationMoonwood'),oldFrameValid:retiredMapFrame.isValid,homePresent:reviewApp.requiredNames('home').every(name=>reviewApp.sprites.has(name))}));
 assert.equal(released.stillRegistered,false);assert.equal(released.oldFrameValid,false);assert.equal(released.homePresent,true);
 await act('nav:exploration');await ready('exploration');
 const reloaded=await page.evaluate(()=>({valid:reviewApp.sprites.get('explorationMoonwood')?.isValid,newFrame:reviewApp.sprites.get('explorationMoonwood')!==retiredMapFrame}));
 assert.equal(reloaded.valid,true);assert.equal(reloaded.newFrame,true);
 report.release={...retired,...released,...reloaded};await checkpoint('map-reloaded');

 // Use an isolated saved progression fixture to select two distinct unlocked encounters.
 const fixture=await page.evaluate(()=>home.adventure.run(()=>{home.adventure.state.training.d1={majorRealm:'golden_core',stage:'early',cultivationExp:0,cultivationExpRequired:6000,cultivationOverflow:0,breakthroughInsightBonus:0};return 'Cocos resource fixture';}));
 assert.equal(fixture.ok,true);
 await act('nav:dungeon');await ready('dungeon');
 await act('rogue:select:d1');await act('rogue:dungeon:foundation');await ready('dungeon');
 const tiger=await checkpoint('foundation-selected');
 for(const name of ['blackWindArena','windTiger','vfxTigerClaw','vfxTigerRoar'])assert.ok(tiger.sprites.includes(name));
 for(const name of ['chixiaoDragon','vfxDragonFlame','boneEmperor','heavenlyThunderKun'])assert.equal(tiger.sprites.includes(name),false,`${name} is not part of the selected encounter`);
 await act('rogue:dungeon:golden_core');await ready('dungeon');
 const dragon=await checkpoint('golden-core-selected');
 for(const name of ['chixiaoDragon','vfxDragonFlame','vfxDragonOrb'])assert.ok(dragon.sprites.includes(name));
 assert.equal(dragon.sprites.includes('boneEmperor'),false);
 await act('rogue:start');await ready('dungeon');
 await page.waitForFunction(()=>!!home.rogue.run&&!!reviewApp.worldRenderer,null,{timeout:30000});
 await page.evaluate(()=>{
  const run=home.rogue.run;run.invulnerable=20;run.bossSpawned=true;run.bossIntro=0;
  const boss=run.spawn('boss',0);boss.x=run.x+160;boss.y=run.y-150;boss.hp=boss.maxHp=100000;boss.attack=0;boss.speed=0;boss.bossCooldown=100;boss.bornAt=0;
  run.fx('dragon-lane-warning',run.x-180,run.y-80,40,20,0,run.x+220,run.y-80);
  run.fx('dragon-orb-warning',run.x+120,run.y+150,70,20,0);
  run.revision++;home.onChange();
 });
 await page.waitForTimeout(200);
 const renderedCombat=await page.evaluate(()=>{
  const app=reviewApp,world=home.rogue.world(home.height);
  return ['chixiaoDragon','vfxDragonFlame','vfxDragonOrb'].map(image=>{const items=world.filter(item=>item.image===image);return {image,count:items.length,valid:items.length>0&&items.every(item=>{const sprite=app.worldRenderer.nodeFor(item.id)?.getComponent(reviewCC.Sprite);return sprite?.spriteFrame?.isValid&&sprite.spriteFrame.texture===app.sprites.get(image)?.texture;})};});
 });
 assert.ok(renderedCombat.every(item=>item.valid),`selected boss/VFX have real rendered textures: ${JSON.stringify(renderedCombat)}`);
 await page.screenshot({path:`${out}/selected-boss-vfx.png`});

 await page.evaluate(()=>{
  window.worldCalls={generated:0,drawn:0};const rogue=home.rogue,renderer=reviewApp.worldRenderer,world=rogue.world,draw=renderer.draw;
  rogue.world=function(...args){worldCalls.generated++;return world.apply(this,args);};
  renderer.draw=function(...args){worldCalls.drawn++;return draw.apply(this,args);};
 });
 await act('rogue:pause');await page.waitForTimeout(200);
 const pausedBefore=await page.evaluate(()=>({...worldCalls,time:home.rogue.run.time,revision:home.rogue.run.revision,paused:home.rogue.run.paused}));
 await page.waitForTimeout(500);
 const pausedAfter=await page.evaluate(()=>({...worldCalls,time:home.rogue.run.time,revision:home.rogue.run.revision,paused:home.rogue.run.paused}));
 assert.equal(pausedBefore.paused,true);assert.deepEqual(pausedAfter,pausedBefore,'paused combat neither regenerates world elements nor redraws unchanged geometry');
 await act('rogue:pause');await page.waitForTimeout(250);
 const resumed=await page.evaluate(()=>({...worldCalls,time:home.rogue.run.time,paused:home.rogue.run.paused}));
 assert.equal(resumed.paused,false);assert.ok(resumed.generated>pausedAfter.generated&&resumed.drawn>pausedAfter.drawn&&resumed.time>pausedAfter.time);
 report.pause={pausedBefore,pausedAfter,resumed,renderedCombat};save();

 // Force a required encounter texture to remain unavailable while real Cocos frames continue.
 await page.evaluate(()=>{
  const app=reviewApp,run=home.rogue.run,name='chixiaoDragon';window.heldCombatAsset={name,frame:app.sprites.get(name)};
  app.sprites.delete(name);app.failedSprites.add(name);home.onChange();
  run.invulnerable=0;run.spawnClock=0;const enemy=run.spawn('wolf',0);enemy.x=run.x;enemy.y=run.y;enemy.cooldown=0;enemy.hp=enemy.maxHp=100000;
  window.combatSnapshot=()=>({time:run.time,hp:run.hp,revision:run.revision,spawnClock:run.spawnClock,enemies:run.enemies.items.filter(enemy=>enemy.active).map(enemy=>({id:enemy.id,x:enemy.x,y:enemy.y,hp:enemy.hp,cooldown:enemy.cooldown})),counts:{...worldCalls}});
 });
 await page.waitForFunction(()=>reviewApp.waitingForArt&&reviewApp.renderedPage.items.some(item=>item.id==='art-loading-scrim'));
 const waitingBefore=await page.evaluate(()=>combatSnapshot());
 await page.waitForTimeout(500);
 const waitingAfter=await page.evaluate(()=>combatSnapshot());
 assert.deepEqual(waitingAfter,waitingBefore,'resource waiting freezes simulation time, spawning, enemy movement, damage and world drawing');
 assert.equal(await page.evaluate(()=>reviewApp.startup.done),true,'resource waiting keeps the completed startup screen dismissed');
 await page.screenshot({path:`${out}/combat-resource-wait.png`});
 await page.evaluate(()=>{const app=reviewApp,held=heldCombatAsset;app.sprites.set(held.name,held.frame);app.failedSprites.delete(held.name);app.assetVersion++;app.assetsChanged=true;home.onChange();});
 await ready('dungeon');await page.waitForTimeout(200);
 const recovered=await page.evaluate(()=>combatSnapshot());
 assert.ok(recovered.time>waitingAfter.time&&recovered.counts.drawn>waitingAfter.counts.drawn,'restoring the required texture resumes real simulation and rendering');
 report.resourceWait={waitingBefore,waitingAfter,recovered};await checkpoint('combat-recovered');
 assert.deepEqual(report.errors,[]);report.passed=true;save();
 console.log('PASS Cocos gameplay loading: home-only startup, selected maps/portraits/recruits/encounters, real boss/VFX textures, deferred release/reload, paused draw reuse and frozen simulation during resource wait.');
}catch(error){
 report.failure={message:error.message,stack:error.stack};
 if(page){
  report.failure.state=await page.evaluate(()=>typeof reviewApp==='undefined'?null:{screen:home.screen,pending:home.pendingScreen,waiting:reviewApp.waitingForArt,needed:[...reviewApp.neededSprites].map(name=>typeof name==='string'?name:`INVALID:${Object.prototype.toString.call(name)}`),sprites:[...reviewApp.sprites.keys()],failed:[...reviewApp.failedSprites],loading:[...reviewApp.loadingSprites]}).catch(()=>null);
  await page.screenshot({path:`${out}/failure.png`}).catch(()=>{});
 }
 throw error;
}finally{save();await browser.close();}
