import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';

// Exercise the Creator build and its live WebGL nodes, including real touches
// on the rendered start control. Fixtures only choose a disciple and a target.
const folder=process.env.TWO_PATH_COCOS_OUTPUT??'docs/screenshots/remove-beast-20261020/cocos';
const base=process.env.TWO_PATH_COCOS_URL??'http://127.0.0.1:4173/build/web-no-beast/index.html';
const buildFile='build/web-no-beast/assets/main/index.js';
const build=fs.existsSync(buildFile)?{file:buildFile,sha256:createHash('sha256').update(fs.readFileSync(buildFile)).digest('hex')}:null;
const errors=[],missing=[],glyphWarnings=[],reviews=[];
fs.mkdirSync(folder,{recursive:true});
const save=(extra={})=>fs.writeFileSync(`${folder}/review.json`,JSON.stringify({url:base,build,errors,missing,glyphWarnings,reviews,...extra},null,2)+'\n');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
let activePage,activeName;
try{
 for(const [width,height,name] of [[390,844,'long-phone'],[375,667,'standard-phone']]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});activePage=page;activeName=name;
  page.on('pageerror',e=>errors.push(`${name}: ${e.message}`));
  page.on('console',m=>{if(m.type()==='error')errors.push(`${name}: ${m.text()}`);if(/missing.*(?:glyph|character)|(?:glyph|character).*not found|Can not find letter/i.test(m.text()))glyphWarnings.push(`${name}: ${m.text()}`);});
  page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))missing.push(`${name}: ${r.status()} ${r.url()}`);});
  page.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')missing.push(`${name}: ${r.failure()?.errorText} ${r.url()}`);});
  await page.route('**/favicon.ico',r=>r.fulfill({status:204,body:''}));
  await page.goto(base);
  await page.waitForFunction(()=>typeof System!=='undefined');
  await page.evaluate(async()=>{window.reviewCC=await System.import('cc');});
  await page.waitForFunction(()=>{const visit=n=>n?(n.getComponent?.('GameApp')??n.children.map(visit).find(Boolean)):undefined,app=visit(reviewCC.director.getScene());if(app?.model&&app.fontLoadingComplete&&app.startup.done){window.reviewApp=app;window.reviewHome=app.model;return true;}return false;},null,{timeout:60000});
  const ready=async screen=>{
   await page.waitForFunction(screen=>reviewApp.resourcesReady()&&!reviewHome.pendingScreen&&Date.now()>=reviewHome.lockUntil&&(!screen||reviewHome.screen===screen),screen,{timeout:30000});
   await page.waitForTimeout(300);
  };
  const tap=async action=>{
   await ready();
   const point=await page.evaluate(action=>{const h=reviewHome,a=reviewApp,e=h.layout().find(e=>e.action===action);if(!e)return null;const node=a.renderedPage.nodes.get(e.id);if(!node?.activeInHierarchy)return null;const r=e.hit??e,b=document.querySelector('canvas').getBoundingClientRect();return {id:e.id,x:b.x+(r.x+r.w/2)/750*b.width,y:b.y+(r.y+r.h/2)/h.height*b.height};},action);
   assert.ok(point,`${name}: rendered touch target ${action}`);
   assert.ok(point.x>=0&&point.x<=width&&point.y>=0&&point.y<=height,`${name}: touch target outside viewport ${action}`);
   await page.touchscreen.tap(point.x,point.y);
   await page.waitForTimeout(300);
   return point;
  };
  const screenshot=async label=>{const path=`${folder}/${name}-${label}.png`;await page.screenshot({path});return path;};
  await ready();
  await page.evaluate(()=>reviewHome.activate('nav:disciple'));
  await ready('disciple');
  const roster=await page.evaluate(()=>{const h=reviewHome,items=h.layout();return {labels:items.filter(e=>/^roster-filter-\d+-label$/.test(e.id)).map(e=>e.text),paths:[...new Set(h.disciples.state.disciples.map(d=>d.path))],renderedLabels:items.filter(e=>/^roster-filter-\d+-label$/.test(e.id)).map(e=>reviewApp.renderedPage.nodes.get(e.id)?.getComponent(reviewCC.Label)?.string)};});
  assert.deepEqual(roster.labels,['全部','剑修','儒修']);assert.deepEqual(roster.renderedLabels,roster.labels);assert.deepEqual(roster.paths.sort(),['剑修','儒修'].sort());
  for(const path of ['剑修','儒修','全部']){await tap('filter:'+path);assert.equal(await page.evaluate(()=>reviewHome.pathFilter),path);assert.equal(await page.evaluate(path=>reviewHome.visibleRoster().every(d=>path==='全部'||d.path===path),path),true);}
  reviews.push({viewport:{width,height},label:'roster',...roster,screenshot:await screenshot('roster')});save();

  await page.evaluate(()=>reviewHome.activate('nav:dungeon'));
  await ready('dungeon');
  await tap('rogue:menu:artifacts');
  const artifacts=await page.evaluate(()=>{const items=reviewHome.layout();return {labels:items.filter(e=>/^artifact-filter-\d+-label$/.test(e.id)).map(e=>e.text),renderedLabels:items.filter(e=>/^artifact-filter-\d+-label$/.test(e.id)).map(e=>reviewApp.renderedPage.nodes.get(e.id)?.getComponent(reviewCC.Label)?.string)};});
  assert.deepEqual(artifacts.labels,['全部','剑修','儒修']);assert.deepEqual(artifacts.renderedLabels,artifacts.labels);
  for(const path of ['剑修','儒修','全部']){await tap('rogue:filter:'+path);assert.equal(await page.evaluate(()=>reviewHome.rogue.artifactFilter),path);assert.equal(await page.evaluate(path=>reviewHome.layout().filter(e=>/^artifact-path-\d+$/.test(e.id)).every(e=>path==='全部'||e.text.startsWith(path)),path),true);}
  reviews.push({viewport:{width,height},label:'artifacts',...artifacts,screenshot:await screenshot('artifacts')});save();
  await tap('rogue:back');

  for(const [path,label] of [['剑修','sword'],['儒修','scholar']]){
   await page.evaluate(path=>{const h=reviewHome;h.rogue.selected=h.disciples.state.disciples.find(d=>d.path===path).id;h.rogue.selectedDungeon='qi_refining';h.onChange();},path);
   await ready('dungeon');
   const startTouch=await tap('rogue:start');
   await page.waitForFunction(path=>reviewHome.rogue.run?.snapshot.path===path&&!!reviewApp.worldRenderer,path);
   await page.evaluate(()=>{const r=reviewHome.rogue.run;r.invulnerable=99;r.spawnClock=999;r.attackClock=0;for(const e of r.enemies.items)e.active=false;const target=r.spawn('bear',0);target.x=r.x+160;target.y=r.y;target.hp=target.maxHp=1e8;});
   // Observe a natural attack in live engine frames, then pause the director
   // after its geometry or sprite has rendered so the screenshot keeps it.
   const combat=await page.evaluate(async path=>{
    const started=performance.now();
    return await new Promise((resolve,reject)=>{
     const sample=()=>{
      const h=reviewHome,a=reviewApp,cc=reviewCC,r=h.rogue.run,nodes=a.worldRenderer?.nodes;
      const live=[...(nodes?.entries()??[])].flatMap(([id,v])=>v.panels?v.panels.map(p=>[p.id,v]):[[id,v]]).filter(([,v])=>v.node.activeInHierarchy&&(v.node.getComponent(cc.UIOpacity)?.opacity??255)>20);
      const vfx=live.filter(([id,v])=>path==='剑修'?id.startsWith('flying-sword-')&&id.endsWith('-blade')&&!!v.node.getComponent(cc.Graphics)?.model?.subModels.length:id.startsWith('ink-ground-')&&!!v.node.getComponent(cc.Sprite)?.spriteFrame?.texture);
      if(vfx.length){
       const required=['arenaGround','spriteAtlas','enemyAtlas','combatInkAtlas','battleCalligraphy','artifactAtlas'],textures=Object.fromEntries(required.map(key=>{const f=a.sprites.get(key);return [key,{loaded:!!f?.texture,width:f?.originalSize.width,height:f?.originalSize.height}];}));
       cc.director.pause();
       resolve({path:r.snapshot.path,time:r.time,attackNumber:r.attackNumber,bulletCount:r.bullets.items.filter(b=>b.active&&b.kind==='sword').length,scholarSealCount:r.effects.items.filter(f=>f.active&&f.kind==='scholar-seal').length,hasSummons:'summons' in r,resourceKeys:[...a.sprites.keys()],failedSprites:[...a.failedSprites],textures,liveVfxIds:vfx.map(([id])=>id),liveWorldNodes:live.length,worldHasRemovedImages:h.rogue.world(h.height).some(e=>e.image==='beastMotionAtlas'||e.image==='summonAtlas'),scholarUsesInkTexture:path!=='儒修'||vfx.every(([,v])=>v.node.getComponent(cc.Sprite).spriteFrame.texture===a.sprites.get('combatInkAtlas').texture)});
      }else if(performance.now()-started>5000)reject(Error(path+' did not render its natural attack VFX'));
      else requestAnimationFrame(sample);
     };requestAnimationFrame(sample);
    });
   },path);
   assert.equal(combat.path,path);assert.equal(combat.hasSummons,false);assert.equal(combat.worldHasRemovedImages,false);assert.equal(combat.scholarUsesInkTexture,true);assert.deepEqual(combat.failedSprites,[]);
   assert.ok(!combat.resourceKeys.includes('beastMotionAtlas')&&!combat.resourceKeys.includes('summonAtlas'));
   for(const [key,texture] of Object.entries(combat.textures))assert.ok(texture.loaded&&texture.width>0&&texture.height>0,`${path}: missing actual texture ${key}`);
   reviews.push({viewport:{width,height},label,startTouch,...combat,screenshot:await screenshot(label)});save();
   await page.evaluate(()=>{reviewCC.director.resume();const h=reviewHome;h.rogue.run.status='lose';h.onChange();});
   await tap('rogue:settle');
   assert.equal(await page.evaluate(()=>reviewHome.rogue.run),null);
  }
  await page.close();activePage=null;
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);assert.deepEqual(glyphWarnings,[]);
 save({success:true});
 console.log(`PASS actual Cocos two-path build: 2 phone viewports, live roster/artifact filters, real start touches, rendered sword/ink VFX and loaded textures, no retired resources or summon pool, no script/asset errors. ${folder}`);
}catch(error){
 if(activePage&&!activePage.isClosed())await activePage.screenshot({path:`${folder}/${activeName}-failure.png`}).catch(()=>{});
 save({success:false,failure:String(error?.stack??error)});throw error;
}finally{await browser.close();}
