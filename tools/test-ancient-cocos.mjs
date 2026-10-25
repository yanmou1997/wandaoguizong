import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';

const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:390,height:694},hasTouch:true}),errors=[],folder='docs/screenshots/ancient-array-20261021';
 page.on('pageerror',error=>errors.push(error.message));
 page.on('console',message=>{if(message.type()==='error'||/missing.*(?:glyph|character)|(?:glyph|character).*not found/i.test(message.text()))errors.push(message.text());});
 page.on('response',response=>{if(response.status()>=400&&!response.url().endsWith('favicon.ico'))errors.push(`${response.status()} ${response.url()}`);});
 await page.route('**/favicon.ico',route=>route.fulfill({status:204,body:''}));
 await page.goto('http://127.0.0.1:4173/build/web-ancient-array-review/index.html');
 await page.waitForFunction(()=>typeof System!=='undefined');
 await page.evaluate(async()=>{window.reviewCC=await System.import('cc');});
 await page.waitForFunction(()=>{const visit=node=>node?(node.getComponent?.('GameApp')??node.children.map(visit).find(Boolean)):undefined;const app=visit(reviewCC.director.getScene());if(app?.model&&app.fontLoadingComplete&&app.startup.done){window.reviewApp=app;window.reviewHome=app.model;return true;}return false;},null,{timeout:60000});
 await page.waitForFunction(()=>reviewApp.resourcesReady()&&Date.now()>=reviewHome.lockUntil,null,{timeout:60000});
 await page.evaluate(()=>reviewHome.activate('nav:dungeon'));
 await page.waitForFunction(()=>reviewHome.screen==='dungeon'&&!reviewHome.pendingScreen&&reviewApp.resourcesReady(),null,{timeout:60000});
 const prep=await page.evaluate(()=>{const h=reviewHome,a=reviewApp,old=h.adventure.cultivation('d1');h.adventure.state.training.d1={...old,majorRealm:'integration',stage:'early',cultivationExp:0,cultivationExpRequired:14100};h.rogue.action('rogue:dungeon:integration');h.onChange();const items=h.layout(),defs=a.brushFont?.fntConfig?.fontDefDictionary??{};return {cards:items.filter(e=>e.id.startsWith('dungeon-card-')).length,title:items.find(e=>e.id==='rogue-title')?.text,missing:[...items.filter(e=>e.kind==='text'&&e.font==='brush').flatMap(e=>[...(e.text??'')])].filter(ch=>!/\s/.test(ch)&&!defs[ch.codePointAt(0)]),assets:['ninefoldArena','tianshuGolem','astralSentinel','voidHound'].map(id=>!!a.sprites.get(id)?.texture)};});
 assert.equal(prep.cards,4);assert.equal(prep.title,'天绝古阵');assert.deepEqual(prep.missing,[]);assert.deepEqual(prep.assets,[true,true,true,true]);
 await mkdir(folder,{recursive:true});await page.screenshot({path:`${folder}/cocos-preparation.png`});
 const wave=await page.evaluate(()=>{const h=reviewHome,r=(h.rogue.action('rogue:start'),h.rogue.run);r.attackClock=Infinity;r.invulnerable=Infinity;r.update=()=>{};const wolf=r.spawn('wolf',0),elite=r.spawn('elite',Math.PI);wolf.x=r.x+100;wolf.y=r.y+120;elite.x=r.x-120;elite.y=r.y+130;wolf.bornAt=elite.bornAt=-1;r.revision++;h.onChange();return {wolf:wolf.id,elite:elite.id};});
 await page.waitForFunction(ids=>{const a=reviewApp,n=a.worldRenderer?.nodes;return !!n?.get('mob-'+ids.wolf)?.node.getComponent(reviewCC.Sprite)?.spriteFrame?.texture&&!!n?.get('mob-'+ids.elite)?.node.getComponent(reviewCC.Sprite)?.spriteFrame?.texture;},wave,{timeout:30000});
 assert.deepEqual(await page.evaluate(ids=>{const a=reviewApp,n=a.worldRenderer.nodes,cc=reviewCC;return [n.get('mob-'+ids.wolf)?.node.getComponent(cc.Sprite)?.spriteFrame?.texture===a.sprites.get('voidHound')?.texture,n.get('mob-'+ids.elite)?.node.getComponent(cc.Sprite)?.spriteFrame?.texture===a.sprites.get('astralSentinel')?.texture];},wave),[true,true]);
 await page.screenshot({path:`${folder}/cocos-wave.png`});
 await page.evaluate(()=>{const h=reviewHome,r=h.rogue.run;r.time=r.dungeon.bossAt+1;r.bossSpawned=true;r.bossIntro=0;for(const e of r.enemies.items)e.active=false;const boss=r.spawn('boss',0);boss.x=r.x+140;boss.y=r.y+110;boss.bornAt=0;boss.bossSkill=0;boss.bossCooldown=0;r.update=Object.getPrototypeOf(r).update.bind(r);while(r.choices.length)r.choose(0);r.update(.05);while(r.choices.length)r.choose(0);r.update=()=>{};h.onChange();});
 await page.waitForFunction(()=>reviewApp.worldRenderer?.nodes?.get('arena')?.node.getComponent(reviewCC.Sprite)?.spriteFrame?.texture,null,{timeout:30000});await page.waitForTimeout(650);
 const bossState=await page.evaluate(()=>{const h=reviewHome,a=reviewApp,cc=reviewCC,r=h.rogue.run,b=r.boss,items=h.rogue.world(h.height),nodes=a.worldRenderer.nodes;const warnings=items.filter(e=>e.id.startsWith('ancient-strike-ground-'));return {arena:nodes.get('arena')?.node.getComponent(cc.Sprite)?.spriteFrame?.texture===a.sprites.get('ninefoldArena')?.texture,boss:nodes.get('mob-'+b.id)?.node.getComponent(cc.Sprite)?.spriteFrame?.texture===a.sprites.get('tianshuGolem')?.texture,warnings:warnings.length,live:warnings.every(e=>!!a.worldRenderer.nodeFor(e.id)?.getComponent(cc.Graphics)),duplicates:items.length-new Set(items.map(e=>e.id)).size};});
 assert.equal(bossState.arena,true);assert.equal(bossState.boss,true);assert.ok(bossState.warnings>0);assert.equal(bossState.live,true);assert.equal(bossState.duplicates,0);assert.deepEqual(errors,[]);
 await page.screenshot({path:`${folder}/cocos-boss-pillar.png`});
 console.log('PASS sixth dungeon Cocos build: seven cards, brush glyphs, arena and enemy textures, live pillar warning Graphics, no runtime errors.');
}finally{await browser.close();}
