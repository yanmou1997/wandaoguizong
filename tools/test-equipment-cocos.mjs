import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// This test consumes an existing Creator build; it never rebuilds or changes it.
const folder='docs/screenshots/equipment-20261019/cocos';
const base=process.env.QINGYUN_EQUIPMENT_COCOS_URL??'http://127.0.0.1:4173/build/web-equipment-review/index.html';
fs.mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const errors=[],missing=[],glyphWarnings=[],reviews=[];
try{
 for(const [width,height,name] of [[375,600,'short'],[390,844,'long']]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});
  page.on('pageerror',e=>errors.push(`${name}: ${e.message}`));
  page.on('console',m=>{if(m.type()==='error')errors.push(`${name}: ${m.text()}`);if(/missing.*(?:glyph|character)|(?:glyph|character).*not found|Can not find letter/i.test(m.text()))glyphWarnings.push(m.text());});
  page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))missing.push(`${r.status()} ${r.url()}`);});
  await page.route('**/favicon.ico',r=>r.fulfill({status:204,body:''}));
  await page.goto(base);
  await page.waitForFunction(()=>typeof System!=='undefined');
  await page.evaluate(async()=>{window.reviewCC=await System.import('cc');});
  await page.waitForFunction(()=>{const visit=n=>n?(n.getComponent?.('GameApp')??n.children.map(visit).find(Boolean)):undefined;const app=visit(reviewCC.director.getScene());if(app?.model&&app.fontLoadingComplete&&app.startup.done){window.reviewApp=app;window.reviewHome=app.model;return true;}return false;},null,{timeout:60000});
  await page.waitForFunction(()=>reviewApp.resourcesReady()&&Date.now()>=reviewHome.lockUntil);
  await page.evaluate(()=>{reviewHome.top=185;reviewHome.bottom=65;reviewHome.activate('nav:disciple');});
  await page.waitForFunction(()=>reviewHome.screen==='disciple'&&!reviewHome.pendingScreen&&reviewApp.resourcesReady(),null,{timeout:60000});
  await page.waitForTimeout(600);

  const tap=async action=>{
   await page.waitForFunction(()=>Date.now()>=reviewHome.lockUntil&&!reviewHome.pendingScreen&&reviewApp.resourcesReady());
   const point=await page.evaluate(action=>{
    const h=reviewHome,e=h.layout().find(e=>e.action===action&&!e.disabled);
    if(!e)return null;const r=e.hit??e,box=document.querySelector('canvas').getBoundingClientRect();
    return {x:box.x+(r.x+r.w/2)/750*box.width,y:box.y+(r.y+r.h/2)/h.height*box.height};
   },action);
   assert.ok(point,`${name}: visible action ${action}`);
   await page.touchscreen.tap(point.x,point.y);
   await page.waitForTimeout(650);
  };
  const inspect=async label=>{
   await page.waitForTimeout(300);
   const state=await page.evaluate(()=>{
    const h=reviewHome,a=reviewApp,cc=reviewCC,items=h.layout(),visit=n=>n?[n,...n.children.flatMap(visit)]:[],nodes=visit(a.content),labels=a.content.getComponentsInChildren(cc.Label).filter(l=>l.node.activeInHierarchy),issues=[];
    const texture=a.sprites.get('equipmentAtlas'),font=a.brushFont,defs=font?.fntConfig?.fontDefDictionary??{};
    if(!(font instanceof cc.BitmapFont))issues.push('headlines do not use BitmapFont');
    if(!a.rosterFont)issues.push('roster font missing');
    if(!texture?.texture||texture.originalSize.width!==1024||texture.originalSize.height!==1024)issues.push('equipment atlas missing or wrong dimensions');
    if(items.some(e=>/^(nav-|disciple-nav-|detail-return$|detail-lock$|detail-more$|detail-menu-)/.test(e.id)))issues.push('removed navigation/actions returned');
    for(const e of items){
     if(e.action&&e.action!=='blocked'&&(e.x<-.01||e.x+e.w>750.01||e.y+e.h>h.height-h.bottom+.01))issues.push('unsafe hit '+e.id);
     if(e.kind==='image'&&['equipmentAtlas','artifactAtlas'].includes(e.image)){
      const node=nodes.find(n=>n.name===e.id),sprites=node?.getComponentsInChildren(cc.Sprite)??[];
      if(!sprites.some(s=>s.spriteFrame?.texture))issues.push('missing rendered sprite '+e.id);
     }
     if(e.kind==='text'&&e.font==='brush'){
      for(const ch of e.text??'')if(!/\s/.test(ch)&&!defs[ch.codePointAt(0)])issues.push('missing brush glyph '+ch+' in '+e.id);
      const live=labels.find(l=>l.node.name===e.id);
      if(!live||live.font!==font)issues.push('wrong live headline font '+e.id);
     }
    }
    return {issues,startupError:a.startupError,screen:h.screen,slot:h.equipmentSlot,height:h.height,atlas:{width:texture?.originalSize.width,height:texture?.originalSize.height},liveLabels:labels.length,headlines:labels.filter(l=>l.font===font).map(l=>({id:l.node.name,text:l.string,requested:l.fontSize,actual:l.actualFontSize})),equipmentSprites:items.filter(e=>e.image==='equipmentAtlas').length};
   });
   await page.screenshot({path:`${folder}/${name}-${label}.png`});
   assert.equal(state.startupError,'');assert.deepEqual(state.issues,[],`${name} ${label}`);assert.ok(state.liveLabels>10);
   reviews.push({viewport:{width,height},label,...state});
  };

  await tap('detail:d1');assert.equal(await page.evaluate(()=>reviewHome.selectedId),'d1');
  assert.equal(await page.evaluate(()=>reviewHome.layout().filter(e=>e.action?.startsWith('equipment:open:')).length),6);
  await inspect('detail-default');
  await page.evaluate(()=>{reviewHome.alchemy.state.stones=10000;reviewHome.onChange();});
  await tap('equipment:open:weapon');assert.equal(await page.evaluate(()=>reviewHome.equipmentSlot),'weapon');
  assert.equal(await page.evaluate(()=>reviewHome.layout().find(e=>e.id==='equipment-current-bonus').text),'攻击 +10%');
  await inspect('upgrade');
  const before=await page.evaluate(()=>({stones:reviewHome.alchemy.state.stones,attack:reviewHome.rogue.store.snapshot('d1').attack}));
  await tap('equipment:upgrade');
  assert.equal(await page.evaluate(()=>reviewHome.rogue.store.equipment('d1').weapon.level),2);
  assert.ok(await page.evaluate(before=>reviewHome.alchemy.state.stones<before.stones&&reviewHome.rogue.store.snapshot('d1').attack>=before.attack,before));
  await tap('equipment:close');
  await page.evaluate(()=>{reviewHome.rogue.store.state.profiles.d1.equipment.weapon={quality:'白',level:10};reviewHome.alchemy.state.materials.spirit_crystal=5;reviewHome.onChange();});
  await tap('equipment:open:weapon');
  assert.deepEqual(await page.evaluate(()=>['equipment-current-bonus','equipment-next-bonus'].map(id=>reviewHome.layout().find(e=>e.id===id).text)),['攻击 +19%','攻击 +29%']);
  await inspect('breakthrough');
  const stones=await page.evaluate(()=>reviewHome.alchemy.state.stones);
  await tap('equipment:breakthrough');
  assert.deepEqual(await page.evaluate(()=>reviewHome.rogue.store.equipment('d1').weapon),{quality:'绿',level:1});
  assert.equal(await page.evaluate(()=>reviewHome.alchemy.state.materials.spirit_crystal),0);
  assert.equal(await page.evaluate(()=>reviewHome.alchemy.state.stones),stones);
  await inspect('breakthrough-success');await tap('equipment:close');

  await page.evaluate(()=>{const h=reviewHome;h.rogue.store.state.profiles.d1.equipment=Object.fromEntries(['weapon','robe','trousers','shoulders','gloves','boots'].map((slot,i)=>[slot,{quality:['白','绿','蓝','紫','金','红'][i],level:[10,4,7,2,5,10][i]}]));h.adventure.state.artifacts=[{uid:'review-artifact',id:'sword_qingming_sword_box',quality:'紫',obtainedAt:1}];h.adventure.state.nextArtifactSerial=2;h.disciples.find('d1').artifactId='review-artifact';h.onChange();});
  const artifact=await page.evaluate(()=>{const e=reviewHome.layout();return {active:e.find(e=>e.id==='detail-artifact-active').text,cooldown:e.find(e=>e.id==='detail-artifact-cooldown').text,passive:e.find(e=>e.id==='detail-artifact-passive').text,upgrade:e.find(e=>e.id==='detail-artifact-no-upgrade-label').text,qualities:['weapon','robe','trousers','shoulders','gloves','boots'].map(slot=>e.find(v=>v.id==='detail-equipment-'+slot+'-rarity-label').text)};});
  assert.match(artifact.active,/万剑出匣/);assert.match(artifact.cooldown,/手动施放.*47/);assert.match(artifact.passive,/16%/);assert.equal(artifact.upgrade,'不可强化');assert.deepEqual(artifact.qualities,['凡品','良品','上品','极品','灵宝','至宝']);
  await inspect('six-rarities-artifact');
  await tap('artifact:open');assert.equal(await page.evaluate(()=>reviewHome.rogue.menu),'artifacts');await tap('rogue:back');
  assert.equal(await page.evaluate(()=>reviewHome.selectedId),'d1');
  await tap('dismiss:d1');assert.equal(await page.evaluate(()=>reviewHome.layout().find(e=>e.id==='modal-confirm').action),'dismiss-unlock');
  await inspect('dismiss-protected');await tap('close');
  await page.close();
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);assert.deepEqual(glyphWarnings,[]);
 fs.writeFileSync(`${folder}/review.json`,JSON.stringify({build:base,errors,missing,glyphWarnings,reviews},null,2)+'\n');
 console.log(`PASS actual Cocos equipment: ${reviews.length} screenshots; short/long touch navigation, real textures and bitmap fonts, 10%→11% upgrade, 19%→29% breakthrough, six rarities, unchanged artifact skill, no old footer buttons, and zero runtime/resource/glyph errors. Screenshots: ${folder}`);
}finally{await browser.close();}
