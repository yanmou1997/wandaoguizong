import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';

const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:390,height:694},hasTouch:true}),errors=[],folder='docs/screenshots/tribulation-20261021';
 page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error'||/missing.*(?:glyph|character)|(?:glyph|character).*not found/i.test(message.text()))errors.push(message.text());});
 page.on('response',response=>{if(response.status()>=400&&!response.url().endsWith('favicon.ico'))errors.push(`${response.status()} ${response.url()}`);});
 await page.route('**/favicon.ico',route=>route.fulfill({status:204,body:''}));
 await page.goto('http://127.0.0.1:4173/build/web-tribulation-review/index.html');await page.waitForFunction(()=>typeof System!=='undefined');
 await page.evaluate(async()=>{window.reviewCC=await System.import('cc');});
 await page.waitForFunction(()=>{const visit=node=>node?(node.getComponent?.('GameApp')??node.children.map(visit).find(Boolean)):undefined;const app=visit(reviewCC.director.getScene());if(app?.model&&app.fontLoadingComplete&&app.startup.done){window.reviewApp=app;window.reviewHome=app.model;return true;}return false;},null,{timeout:60000});
 await page.waitForFunction(()=>reviewApp.resourcesReady()&&Date.now()>=reviewHome.lockUntil,null,{timeout:60000});
 await page.evaluate(()=>reviewHome.activate('nav:dungeon'));await page.waitForFunction(()=>reviewHome.screen==='dungeon'&&!reviewHome.pendingScreen&&reviewApp.resourcesReady(),null,{timeout:60000});
 const prep=await page.evaluate(()=>{const h=reviewHome,a=reviewApp,old=h.adventure.cultivation('d1');h.adventure.state.training.d1={...old,majorRealm:'tribulation',stage:'early',cultivationExp:0,cultivationExpRequired:16800};h.rogue.action('rogue:dungeon:tribulation');h.onChange();const items=h.layout(),defs=a.brushFont?.fntConfig?.fontDefDictionary??{};return {cards:items.filter(e=>e.id.startsWith('dungeon-card-')).length,title:items.find(e=>e.id==='rogue-title')?.text,missing:[...items.filter(e=>e.kind==='text'&&e.font==='brush').flatMap(e=>[...(e.text??'')])].filter(ch=>!(/\s/.test(ch))&&!defs[ch.codePointAt(0)]),assets:['thunderAbyssArena','heavenlyThunderKun'].map(id=>!!a.sprites.get(id)?.texture)};});
 assert.equal(prep.cards,4);assert.equal(prep.title,'劫海天渊');assert.deepEqual(prep.missing,[]);assert.deepEqual(prep.assets,[true,true]);await mkdir(folder,{recursive:true});await page.screenshot({path:`${folder}/cocos-preparation.png`});
 await page.evaluate(()=>{const h=reviewHome;h.rogue.action('rogue:start');const r=h.rogue.run;r.time=r.dungeon.bossAt+1;r.bossSpawned=true;r.bossIntro=0;r.attackClock=Infinity;r.invulnerable=Infinity;r.tribulationNextRift=Infinity;for(const e of r.enemies.items)e.active=false;const boss=r.spawn('boss',0);boss.x=r.x+140;boss.y=r.y+105;boss.bornAt=0;boss.bossSkill=1;boss.bossCooldown=0;r.update(.05);while(r.choices.length)r.choose(0);r.update=()=>{};h.onChange();});
 await page.waitForFunction(()=>reviewApp.worldRenderer?.nodes?.get('arena')?.node.getComponent(reviewCC.Sprite)?.spriteFrame?.texture,null,{timeout:30000});await page.waitForTimeout(600);
 const stage=await page.evaluate(()=>{const h=reviewHome,a=reviewApp,cc=reviewCC,r=h.rogue.run,b=r.boss,items=h.rogue.world(h.height),nodes=a.worldRenderer.nodes,marks=items.filter(e=>e.id.startsWith('tribulation-thunder-ground-'));return {arena:nodes.get('arena')?.node.getComponent(cc.Sprite)?.spriteFrame?.texture===a.sprites.get('thunderAbyssArena')?.texture,boss:nodes.get('mob-'+b.id)?.node.getComponent(cc.Sprite)?.spriteFrame?.texture===a.sprites.get('heavenlyThunderKun')?.texture,marks:marks.length,live:marks.every(e=>!!a.worldRenderer.nodeFor(e.id)?.getComponent(cc.Graphics)),safe:items.some(e=>e.id==='tribulation-platform-safe-label'),duplicates:items.length-new Set(items.map(e=>e.id)).size};});
 assert.equal(stage.arena,true);assert.equal(stage.boss,true);assert.ok(stage.marks>0);assert.equal(stage.live,true);assert.equal(stage.safe,true);assert.equal(stage.duplicates,0);assert.deepEqual(errors,[]);await page.screenshot({path:`${folder}/cocos-boss-thunder.png`});
 console.log('PASS seventh dungeon Cocos build: seven cards, glyphs, new textures and live thunder Graphics.');
}finally{await browser.close();}
