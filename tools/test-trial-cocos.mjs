import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';

// Consume a fresh actual Creator build. No browser-preview renderer is involved.
const folder=process.env.TRIAL_COCOS_OUTPUT??'docs/screenshots/trial-20261019/cocos';
const base=process.env.TRIAL_COCOS_URL??'http://127.0.0.1:4173/build/web-trial-review/index.html';
fs.mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const errors=[],missing=[],glyphWarnings=[],reviews=[];
try{
 for(const [width,height,name] of [[390,694,'standard'],[390,844,'long'],[375,600,'short']]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});
  page.on('pageerror',e=>errors.push(`${name}: ${e.message}`));
  page.on('console',m=>{if(m.type()==='error')errors.push(`${name}: ${m.text()}`);if(/missing.*(?:glyph|character)|(?:glyph|character).*not found|Can not find letter/i.test(m.text()))glyphWarnings.push(m.text());});
  page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))missing.push(`${r.status()} ${r.url()}`);});
  await page.route('**/favicon.ico',r=>r.fulfill({status:204,body:''}));
  // The project preview server sends .css as octet-stream; retain the build's
  // stylesheet byte-for-byte while providing its proper HTTP media type.
  await page.route('**/style.css',async route=>{const response=await route.fetch();await route.fulfill({response,contentType:'text/css',body:await response.body()});});
  await page.goto(base);
  await page.waitForFunction(()=>typeof System!=='undefined');
  await page.evaluate(async()=>{window.reviewCC=await System.import('cc');});
  await page.waitForFunction(()=>{const visit=n=>n?(n.getComponent?.('GameApp')??n.children.map(visit).find(Boolean)):undefined;const app=visit(reviewCC.director.getScene());if(app?.model&&app.fontLoadingComplete&&app.startup.done){window.reviewApp=app;window.reviewHome=app.model;return true;}return false;},null,{timeout:60000});
  await page.waitForFunction(()=>reviewApp.resourcesReady()&&Date.now()>=reviewHome.lockUntil);
  await page.evaluate(()=>{const h=reviewHome;h.top=185;h.bottom=65;h.activate('nav:dungeon');});
  await page.waitForFunction(()=>reviewHome.screen==='dungeon'&&!reviewHome.pendingScreen&&reviewApp.resourcesReady(),null,{timeout:60000});
  await page.waitForTimeout(450);
  const tap=async value=>{
   await page.waitForFunction(()=>Date.now()>=reviewHome.lockUntil&&!reviewHome.pendingScreen&&reviewApp.resourcesReady());
   const point=await page.evaluate(value=>{const h=reviewHome,e=h.layout().find(e=>e.action===value||e.id===value);if(!e)return null;const r=e.hit??e,b=document.querySelector('canvas').getBoundingClientRect();return {x:b.x+(r.x+r.w/2)/750*b.width,y:b.y+(r.y+r.h/2)/h.height*b.height};},value);
   assert.ok(point,`${name}: visible target ${value}`);await page.touchscreen.tap(point.x,point.y);await page.waitForTimeout(450);
  };
  const inspect=async label=>{
   await page.waitForTimeout(300);
   const state=await page.evaluate(()=>{
    const h=reviewHome,a=reviewApp,cc=reviewCC,items=h.layout(),nodes=a.renderedPage.nodes,issues=[],headlines=[],polygons=[],mist=[];
    const texture=a.sprites.get('trialScene');
    if(!texture?.texture)issues.push('trial scene is not loaded');
    for(const e of items){
     if(e.action&&e.action!=='blocked'&&(e.x<-.01||e.x+e.w>750.01||e.y+e.h>h.height-h.bottom+.01))issues.push('unsafe hit '+e.id);
     const node=nodes.get(e.id);
     if(e.id.startsWith('trial-mist-')){const alpha=e.kind==='cloud'?node?.getComponent(cc.Graphics)?.fillColor.a:node?.getComponent(cc.UIOpacity)?.opacity;mist.push({id:e.id,kind:e.kind,requested:e.opacity,alpha});if(alpha===undefined||alpha>Math.ceil(255*(e.opacity??1)))issues.push('opaque mist '+e.id);}
     if(e.clipPoints){const mask=node?.getComponent(cc.Mask),g=mask?.subComp;polygons.push({id:e.id,type:mask?.type,graphics:g instanceof cc.Graphics});if(mask?.type!==cc.Mask.Type.GRAPHICS_STENCIL||!(g instanceof cc.Graphics)||!node.getComponentInChildren(cc.Sprite)?.spriteFrame?.texture)issues.push('invalid rendered polygon '+e.id);}
     if(e.kind==='text'&&e.font==='brush'){
      const live=node?.getComponent(cc.Label),defs=a.brushFont?.fntConfig?.fontDefDictionary??{};
      for(const ch of e.text??'')if(!/\s/.test(ch)&&!defs[ch.codePointAt(0)])issues.push('missing brush glyph '+ch+' in '+e.id);
      if(!live||live.font!==a.brushFont)issues.push('wrong live headline font '+e.id);
      headlines.push({id:e.id,text:live?.string,requested:live?.fontSize,actual:live?.actualFontSize});
      if(live&&live.actualFontSize<e.size*.50)issues.push('excessive text shrink '+e.id);
     }
    }
    const portrait=nodes.get('rogue-prep-portrait')?.getComponent(cc.Mask);
    if(portrait?.type!==cc.Mask.Type.GRAPHICS_ELLIPSE)issues.push('portrait is not elliptical');
    return {issues,screen:h.screen,height:h.height,selected:h.rogue.selected,dungeon:h.rogue.selectedDungeon,headlines,polygons,mist,scene:{width:texture?.originalSize.width,height:texture?.originalSize.height},texts:Object.fromEntries(items.filter(e=>e.kind==='text').map(e=>[e.id,e.text]))};
   });
   await page.screenshot({path:`${folder}/${name}-${label}.png`});reviews.push({viewport:{width,height},label,...state});
   fs.writeFileSync(`${folder}/review-progress.json`,JSON.stringify({errors,missing,glyphWarnings,reviews},null,2)+'\n');
   assert.deepEqual(state.issues,[],`${name} ${label}`);assert.equal(state.polygons.length,4);return state;
  };
  await inspect('initial-save');
  // Only this fresh browser context gets a foundation disciple fixture, so the
  // prototype's unlocked second realm can exercise the real existing gate.
  await page.evaluate(()=>{const h=reviewHome;h.adventure.state.training.d2={...h.adventure.cultivation('d2'),majorRealm:'foundation',stage:'early',cultivationExp:0,cultivationExpRequired:3300};h.rogue.selected='d2';h.rogue.selectedDungeon='qi_refining';h.onChange();});
  const first=await inspect('qingyun');assert.equal(first.texts['rogue-name'],'沈知微');assert.equal(first.texts['rogue-enter-label'],'进入青云山外');
  await tap('rogue:dungeon:foundation');const second=await inspect('blackwind');
  assert.equal(second.dungeon,'foundation');assert.equal(second.texts['rogue-title'],'黑风山谷');assert.equal(second.texts['rogue-subtitle'],'4分钟挑战 · 单弟子出战');assert.equal(second.texts['rogue-enter-label'],'进入黑风山谷');
  await tap('dungeon-card-golden_core');assert.equal(await page.evaluate(()=>reviewHome.rogue.selectedDungeon),'foundation','locked realm does not select through touch');
  await page.evaluate(()=>reviewHome.rogue.action('rogue:dungeon:golden_core'));assert.equal(await page.evaluate(()=>reviewHome.rogue.selectedDungeon),'foundation','controller keeps the realm gate');
  await tap('rogue:menu:disciples');assert.equal(await page.evaluate(()=>reviewHome.rogue.menu),'disciples');await page.screenshot({path:`${folder}/${name}-chooser.png`});
  await tap('rogue:select:d3');assert.equal(await page.evaluate(()=>reviewHome.rogue.selected),'d3');assert.equal(await page.evaluate(()=>reviewHome.rogue.selectedDungeon),'qi_refining','weaker disciple resets unsupported selection');await inspect('changed-disciple');
  await tap('rogue:menu:artifacts');assert.equal(await page.evaluate(()=>reviewHome.rogue.menu),'artifacts');await tap('rogue:back');
  await tap('rogue:start');assert.equal(await page.evaluate(()=>reviewHome.rogue.run?.dungeonId??reviewHome.rogue.store.state.pending?.dungeonId),'qi_refining');assert.equal(await page.evaluate(()=>reviewHome.rogue.playing),true);await page.screenshot({path:`${folder}/${name}-combat.png`});
  await page.close();
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);assert.deepEqual(glyphWarnings,[]);
 const code='build/web-trial-review/assets/main/index.js';
 const build=fs.existsSync(code)?{file:code,sha256:crypto.createHash('sha256').update(fs.readFileSync(code)).digest('hex'),mtime:fs.statSync(code).mtime.toISOString()}:undefined;
 fs.writeFileSync(`${folder}/review.json`,JSON.stringify({url:base,build,errors,missing,glyphWarnings,reviews},null,2)+'\n');
 if(fs.existsSync(`${folder}/review-progress.json`))fs.unlinkSync(`${folder}/review-progress.json`);
 console.log(`PASS actual Cocos trial: 3 viewports; polygon stencils, fonts, realm selection/gates, disciple/equipment menus and start. ${folder}`);
}finally{await browser.close();}
