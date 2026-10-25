import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';

// Only the independently built Creator output is loaded here. All fixtures live
// in isolated browser contexts; the actual touch selection and entry gates run.
const folder=process.env.MOON_COCOS_OUTPUT??'docs/screenshots/moon-forest-20261020/cocos';
const base=process.env.MOON_COCOS_URL??'http://127.0.0.1:4173/build/web-moon-forest-review/index.html';
fs.mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const errors=[],missing=[],glyphWarnings=[],reviews=[];
const save=()=>fs.writeFileSync(`${folder}/review-progress.json`,JSON.stringify({url:base,errors,missing,glyphWarnings,reviews},null,2)+'\n');
try{
 for(const [width,height,name] of [[390,694,'standard'],[375,600,'short']]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});
  page.on('pageerror',e=>errors.push(`${name}: ${e.message}`));
  page.on('console',m=>{if(m.type()==='error')errors.push(`${name}: ${m.text()}`);if(/missing.*(?:glyph|character)|(?:glyph|character).*not found|Can not find letter/i.test(m.text()))glyphWarnings.push(`${name}: ${m.text()}`);});
  page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))missing.push(`${r.status()} ${r.url()}`);});
  await page.route('**/favicon.ico',r=>r.fulfill({status:204,body:''}));
  await page.route('**/style.css',async route=>{const response=await route.fetch();await route.fulfill({response,contentType:'text/css',body:await response.body()});});
  await page.goto(base);
  await page.waitForFunction(()=>typeof System!=='undefined');
  await page.evaluate(async()=>{window.reviewCC=await System.import('cc');});
  await page.waitForFunction(()=>{const visit=n=>n?(n.getComponent?.('GameApp')??n.children.map(visit).find(Boolean)):undefined;const app=visit(reviewCC.director.getScene());if(app?.model&&app.fontLoadingComplete&&app.startup.done){window.reviewApp=app;window.reviewHome=app.model;return true;}return false;},null,{timeout:60000});
  await page.waitForFunction(()=>reviewApp.resourcesReady()&&Date.now()>=reviewHome.lockUntil);
  await page.evaluate(()=>{const h=reviewHome;h.top=185;h.bottom=65;h.activate('nav:dungeon');});
  await page.waitForFunction(()=>reviewHome.screen==='dungeon'&&!reviewHome.pendingScreen&&reviewApp.resourcesReady(),null,{timeout:60000});
  const tap=async action=>{
   await page.waitForFunction(()=>Date.now()>=reviewHome.lockUntil&&!reviewHome.pendingScreen&&reviewApp.resourcesReady());
   await page.waitForFunction(action=>{const item=reviewHome.layout().find(e=>e.action===action||e.id===action);return item&&reviewApp.renderedPage.items.find(e=>e.id===item.id)?.action===item.action;},action);
   const point=await page.evaluate(action=>{const h=reviewHome,e=h.layout().find(e=>e.action===action||e.id===action);if(!e)return null;const r=e.hit??e,b=document.querySelector('canvas').getBoundingClientRect();return {x:b.x+(r.x+r.w/2)/750*b.width,y:b.y+(r.y+r.h/2)/h.height*b.height};},action);
   assert.ok(point,`${name}: target ${action}`);await page.touchscreen.tap(point.x,point.y);await page.waitForTimeout(400);
  };
  const inspectPrep=async label=>{
   await page.waitForTimeout(250);
   const state=await page.evaluate(()=>{
    const h=reviewHome,a=reviewApp,cc=reviewCC,items=h.layout(),nodes=a.renderedPage.nodes,issues=[],fonts=[];
    for(const e of items){
     if(e.action&&e.action!=='blocked'){const r=e.hit??e;if(r.x<-.01||r.x+r.w>750.01||r.y+r.h>h.height-h.bottom+.01)issues.push('unsafe hit '+e.id);}
     if(e.kind==='text'&&e.font==='brush'){
      const live=nodes.get(e.id)?.getComponent(cc.Label),defs=a.brushFont?.fntConfig?.fontDefDictionary??{};
      for(const ch of e.text??'')if(!/\s/.test(ch)&&!defs[ch.codePointAt(0)])issues.push('missing brush glyph '+ch+' in '+e.id);
      if(live?.font!==a.brushFont)issues.push('wrong live headline font '+e.id);
      fonts.push({id:e.id,text:live?.string,size:live?.actualFontSize});
     }
    }
    const cards=items.filter(e=>e.id.startsWith('dungeon-card-')).map(e=>({id:e.id,action:e.action??null}));
    const assets=['moonForest','moonFoxAtlas','moonSpirit'].map(id=>{const f=a.sprites.get(id);if(!f?.texture)issues.push('missing '+id);return {id,width:f?.originalSize.width,height:f?.originalSize.height};});
    return {issues,cards,fonts,assets,selected:h.rogue.selectedDungeon,texts:Object.fromEntries(items.filter(e=>e.kind==='text').map(e=>[e.id,e.text]))};
   });
   await page.screenshot({path:`${folder}/${name}-${label}.png`});reviews.push({name,label,...state});save();assert.deepEqual(state.issues,[]);assert.equal(state.cards.length,4);return state;
  };
  const locked=await inspectPrep('locked-selection');assert.equal(locked.cards.find(c=>c.id==='dungeon-card-nascent_soul').action,null);
  await tap('dungeon-card-nascent_soul');assert.notEqual(await page.evaluate(()=>reviewHome.rogue.selectedDungeon),'nascent_soul','locked realm selected through touch');
  await page.evaluate(()=>{const h=reviewHome;h.adventure.state.training.d1={...h.adventure.cultivation('d1'),majorRealm:'nascent_soul',stage:'early',cultivationExpRequired:8700};h.rogue.selected='d1';h.onChange();});
  await tap('rogue:dungeon:nascent_soul');const prep=await inspectPrep('moon-selection');
  assert.equal(prep.selected,'nascent_soul');assert.equal(prep.texts['rogue-title'],'幽月古林');assert.equal(prep.texts['rogue-subtitle'],'5分20秒挑战 · 单弟子出战');assert.equal(prep.texts['rogue-enter-label'],'进入幽月古林');
  await tap('rogue:start');assert.equal(await page.evaluate(()=>reviewHome.rogue.run?.dungeonId),'nascent_soul');assert.equal(await page.evaluate(()=>reviewHome.rogue.playing),true);
  await page.waitForFunction(()=>reviewApp.worldRenderer?.nodes?.get('arena')?.node.getComponent(reviewCC.Sprite)?.spriteFrame?.texture);
  await page.screenshot({path:`${folder}/${name}-forest.png`});
  await page.evaluate(()=>{
   const r=reviewHome.rogue.run;r.invulnerable=Infinity;r.attackClock=Infinity;r.level=50;r.choices=[];r.time=r.dungeon.bossAt-.04;r.update(.05);r.bossIntro=0;r.shake=0;
   const b=r.boss;for(const e of r.enemies.items)if(e!==b)e.active=false;for(const f of r.effects.items)f.active=false;for(const b of r.bullets.items)b.active=false;for(const p of r.pickups.items)p.active=false;
   r.x=1200;r.y=1240;b.x=1100;b.y=1200;b.bornAt=0;r.reviewStep=r.update.bind(r);r.update=()=>{};reviewHome.onChange();
  });
  const inspectSkill=async(kind,phase,elapsed,label)=>{
   await page.evaluate(({kind,phase,elapsed})=>{
    const h=reviewHome,r=h.rogue.run,b=r.boss;r.cancelMoonFoxCast();r.x=1200;r.y=1240;b.x=1100;b.y=1200;b.phasePause=0;b.phaseShown=phase===2;b.hp=b.maxHp*(phase===2?.4:1);b.bossSkill=['boomerang','sweep','orbit'].indexOf(kind);r.beginMoonFoxCast(b);
    for(let i=0;i<Math.round(elapsed/.01);i++)r.reviewStep(.01);h.onChange();
   },{kind,phase,elapsed});
   await page.waitForTimeout(350);
   const state=await page.evaluate(()=>{
    const h=reviewHome,r=h.rogue.run,a=reviewApp,cc=reviewCC,items=h.rogue.world(h.height),nodes=a.worldRenderer.nodes,issues=[],cast=r.moonFoxCast,b=r.boss,source=a.sprites.get('moonFoxAtlas'),sprite=nodes.get('mob-'+b.id)?.node.getComponent(cc.Sprite),frame=sprite?.spriteFrame;
    const crop=items.find(e=>e.id==='mob-'+b.id)?.crop,arena=nodes.get('arena')?.node.getComponent(cc.Sprite)?.spriteFrame;
    if(frame?.texture!==source.texture)issues.push('fox is not the atlas texture');
    if(frame?.rect.x!==source.originalSize.width*(b.phaseShown?.5:0)||frame?.rect.width!==source.originalSize.width*.5)issues.push('wrong phase crop');
    if(arena?.texture!==a.sprites.get('moonForest')?.texture)issues.push('wrong forest texture');
    for(const e of items)if(![e.x,e.y,e.w,e.h].every(Number.isFinite))issues.push('nonfinite '+e.id);
    const hazards=items.filter(e=>e.id.startsWith('moon-blade-')&&e.id.endsWith('-crescent')||e.id==='moon-tail-warning'||e.id==='moon-tail-sweep-edge'||e.id==='moon-wheel-guide');
    for(const e of hazards){const n=a.worldRenderer.nodeFor(e.id),g=n?.getComponent(cc.Graphics);if(!n?.active||!g)issues.push('hazard not live Graphics '+e.id);if(n&&n.name===e.id&&Math.hypot(n.position.x-(e.x+e.w/2),n.position.y+(e.y+e.h/2))>.01)issues.push('hazard position mismatch '+e.id);}
    const bladeBounds=[];
    for(const blade of r.moonBlades.filter(v=>v.active)){
     const item=items.find(e=>e.id==='moon-blade-'+blade.id+'-crescent'),ground=items.find(e=>e.id==='arena');if(!item||Math.hypot(item.x+item.w/2-blade.x-ground.x,item.y+item.h/2-blade.y-ground.y)>.01)issues.push('draw/collision mismatch '+blade.id);
     if(item&&cast.kind==='orbit'){
      const angle=(item.rotation??0)*Math.PI/180,dx=(Math.abs(Math.cos(angle))*item.w+Math.abs(Math.sin(angle))*item.h)/2,dy=(Math.abs(Math.sin(angle))*item.w+Math.abs(Math.cos(angle))*item.h)/2,x=item.x+item.w/2,y=item.y+item.h/2,bounds={id:blade.id,left:x-dx,right:x+dx,top:y-dy,bottom:y+dy};bladeBounds.push(bounds);
      if(bounds.left<0||bounds.right>750||bounds.top<h.top+248||bounds.bottom>h.height)issues.push('orbit crescent hidden by HUD or viewport '+blade.id);
     }
    }
    if(cast.kind==='orbit'&&bladeBounds.length!==4)issues.push('missing orbit blade bounds');
    return {issues,cast:cast.kind,phase:cast.phase,blades:r.moonBlades.filter(b=>b.active).length,crop,actualCrop:{x:frame?.rect.x,width:frame?.rect.width,height:frame?.rect.height},hazards:hazards.map(e=>e.id),bladeBounds,hudBottom:h.top+248,viewportHeight:h.height,bossName:h.layout().find(e=>e.id==='boss-name')?.text,finite:!issues.some(v=>v.startsWith('nonfinite'))};
   });
   await page.screenshot({path:`${folder}/${name}-${label}.png`});reviews.push({name,label,...state});save();assert.deepEqual(state.issues,[],`${name} ${label}`);assert.equal(state.cast,kind);assert.equal(state.phase,phase);assert.ok(state.hazards.length>0);assert.ok(state.bossName.includes(phase===2?'血月':'幽月狐君'));if(kind==='orbit')assert.equal(state.blades,4);if(kind==='boomerang')assert.equal(state.blades,phase===2?3:2);
  };
  await inspectSkill('boomerang',1,1.1,'double-moon');await inspectSkill('sweep',1,.45,'tail-warning');await inspectSkill('sweep',1,.85,'tail-sweep');await inspectSkill('orbit',1,.45,'wheel-warning');await inspectSkill('orbit',1,1.8,'moon-wheel');await inspectSkill('orbit',2,1.8,'bloodmoon');await inspectSkill('boomerang',2,1.1,'triple-moon');
  await page.close();
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);assert.deepEqual(glyphWarnings,[]);
 const code='build/web-moon-forest-review/assets/main/index.js',build=fs.existsSync(code)?{file:code,sha256:crypto.createHash('sha256').update(fs.readFileSync(code)).digest('hex'),mtime:fs.statSync(code).mtime.toISOString()}:undefined;
 fs.writeFileSync(`${folder}/review.json`,JSON.stringify({url:base,build,errors,missing,glyphWarnings,reviews},null,2)+'\n');
 if(fs.existsSync(`${folder}/review-progress.json`))fs.unlinkSync(`${folder}/review-progress.json`);
 console.log('PASS actual Cocos moon forest: standard/short viewports, four realm cards, real touch gates/entry, both atlas phase crops, live Graphics matching blade collision, all skill snapshots, no script/texture/glyph errors. '+folder);
}catch(error){save();throw error;}finally{await browser.close();}
