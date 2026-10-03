import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {existsSync} from 'node:fs';
const out=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController';export * from './assets/scripts/progression/AdventureData';export * from './assets/scripts/progression/AdventureStore';export * from './assets/scripts/progression/WorldStorage';export * from './assets/scripts/disciple/DiscipleData';export * from './assets/scripts/alchemy/AlchemyData';`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const {HomeController,initialSect,initialAlchemy,WORLD_KEY,ADVENTURE_KEY}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const memory=()=>{const values=new Map();let fail=false;return {values,fail:v=>fail=v,getItem:k=>values.get(k)??null,setItem:(k,v)=>{if(fail)throw Error('存储空间不足');values.set(k,v);}};};
const storage=memory();storage.values.set('qingyun.sect.v1',JSON.stringify(initialSect()));storage.values.set('qingyun.alchemy.v1',JSON.stringify(initialAlchemy()));
const m=new HomeController(1334,56,32,storage),a=m.adventure;
assert.ok(storage.values.has(WORLD_KEY));assert.equal(m.disciples.state.tokens,5);assert.equal(m.alchemy.state.herbs,80);assert.equal(JSON.parse(storage.values.get('qingyun.sect.v1')).tokens,5);
assert.ok(a.autoTeam('squad').ok);assert.equal(a.startExplore(1,100000).ok,false);assert.equal(a.startExplore(-1).ok,false);
assert.ok(a.startExplore(0,100000).ok);const reward=structuredClone(a.state.expedition.reward),expected=JSON.stringify(a.state.expedition);
assert.equal(a.startExplore(0,100000).ok,false);assert.equal(a.cycleSlot('squad',0).ok,false);assert.equal(m.disciples.dismiss('d2').ok,false);assert.equal(m.alchemy.start('qi',m.disciples.find('d2'),100000).ok,false);assert.equal(a.train('d1',false).ok,false);
assert.equal(a.collectExplore(119999).ok,false);assert.equal(JSON.stringify(new HomeController(1334,56,32,storage).adventure.state.expedition),expected);
const snapshot=JSON.stringify([a.state,m.disciples.state,m.alchemy.state]);storage.fail(true);assert.equal(a.collectExplore(120000).ok,false);assert.equal(JSON.stringify([a.state,m.disciples.state,m.alchemy.state]),snapshot);
storage.fail(false);assert.ok(a.collectExplore(120000).ok);assert.equal(a.state.explored,1);assert.equal(m.alchemy.state.stones,5000+reward.stones);assert.equal(m.disciples.state.tokens,5+reward.tokens);assert.equal(a.collectExplore(120000).ok,false);assert.equal(a.xp('d1'),45);
for(const [map,time] of [[1,200000],[0,300000],[2,400000]]){assert.ok(a.startExplore(map,time).ok);assert.ok(a.collectExplore(time+[20,45,90][map]*1000).ok);}
m.disciples.state.tokens=0;assert.ok(a.startExplore(0,500000).ok);assert.ok(a.collectExplore(520000).ok);assert.ok(m.disciples.state.tokens>=1);
const before=m.alchemy.state.stones;assert.ok(a.train('d1',false).ok);assert.equal(m.alchemy.state.stones,before-100);m.alchemy.state.inventory.qi.上品=1;assert.ok(a.train('d1',true).ok);assert.equal(m.alchemy.count('qi'),0);assert.equal(a.train('d1',true).ok,false);
const anchor=a.state.incomeAt;assert.equal(a.claimIncome(anchor-1).ok,false);assert.equal(a.claimIncome(anchor+59999).ok,false);assert.ok(a.claimIncome(anchor+3600000).ok);const stones=m.alchemy.state.stones;
assert.equal(a.claimIncome(anchor+3600000).ok,false);assert.ok(a.claimIncome(anchor+25*3600000).ok);assert.equal(m.alchemy.state.stones-stones,480*5);assert.equal(a.claimIncome(anchor+25*3600000).ok,false);
m.disciples.state.tokens=5;for(let i=0;i<2;i++)assert.ok(m.disciples.recruit().ok);
assert.ok(a.autoTeam('formation').ok);assert.equal(a.state.formation.length,5);assert.equal(a.startBattle(1).ok,false);assert.ok(a.startBattle(0).ok);assert.equal(a.startBattle(0).ok,false);assert.equal(a.train('d2',false).ok,false);assert.equal(m.disciples.dismiss('d2').ok,false);
assert.equal(a.state.battle.friends.length,5);assert.equal(a.state.battle.enemies.length,5);assert.deepEqual(new HomeController(1334,56,32,storage).adventure.state.battle,a.state.battle);
assert.equal(a.act('unknown','e0').ok,false);m.alchemy.state.inventory.return.普通=1;assert.ok(a.act('heal','e0').ok);assert.equal(m.alchemy.count('return'),0);m.alchemy.state.inventory.heart.普通=1;assert.ok(a.act('focus','e0').ok);assert.equal(m.alchemy.count('heart'),0);
const failState=JSON.stringify([a.state,m.alchemy.state]);storage.fail(true);assert.equal(a.act('skill','e0').ok,false);assert.equal(JSON.stringify([a.state,m.alchemy.state]),failState);storage.fail(false);
for(let i=0;i<220&&a.state.battle.result==='playing';i++){const actor=a.actor();assert.ok(actor);assert.ok(a.act(actor.mp>=2&&actor.root!=='土'&&actor.root!=='木'?'skill':'attack',a.targets(a.state.battle.enemies)[0].id).ok);}
assert.equal(a.state.battle.result,'win');const won=m.alchemy.state.stones;assert.ok(a.finishBattle().ok);assert.equal(m.alchemy.state.stones,won+600);assert.equal(a.finishBattle().ok,false);assert.equal(a.state.cleared,1);
assert.ok(a.startBattle(1).ok);const retreat=m.alchemy.state.stones;assert.ok(a.finishBattle(true).ok);assert.equal(m.alchemy.state.stones,retreat);
assert.ok(a.startBattle(1).ok);for(let i=0;i<260&&a.state.battle.result==='playing';i++)assert.ok(a.act('guard','e0').ok);assert.equal(a.state.battle.result,'lose');assert.ok(a.finishBattle().ok);assert.equal(m.alchemy.state.stones,retreat);
assert.equal(new HomeController(1334,56,32,storage).adventure.state.cleared,1);
const one=new HomeController(1334,56,32,storage),two=new HomeController(1334,56,32,storage);assert.ok(one.adventure.train('d1',false).ok);const latest=storage.values.get(WORLD_KEY);assert.equal(two.adventure.train('d1',false).ok,false);assert.equal(storage.values.get(WORLD_KEY),latest);
for(const raw of ['{broken',JSON.stringify({version:99,values:{}})]){const bad=memory();bad.values.set(WORLD_KEY,raw);const broken=new HomeController(1334,56,32,bad);assert.ok(broken.adventure.notice);assert.equal(broken.adventure.startExplore(0).ok,false);assert.equal(broken.disciples.recruit().ok,false);assert.equal(bad.values.get(WORLD_KEY),raw);}
const malformed=memory(),m0=new HomeController(1334,56,32,malformed),root=JSON.parse(malformed.values.get(WORLD_KEY));root.values[ADVENTURE_KEY]=JSON.stringify({...m0.adventure.state,battle:{}});malformed.values.set(WORLD_KEY,JSON.stringify(root));const m1=new HomeController(1334,56,32,malformed);assert.ok(m1.adventure.notice);assert.equal(m1.adventure.train('d1',false).ok,false);
console.log('PASS phases 4–6 domain: map unlocks, fixed rewards, timers, occupations, atomic rollback, cultivation/pills, capped income, five-unit combat/AI/win/loss, persistence, corruption, stale-tab protection and legacy migration.');
// Check the distinct five-element choices and resource rollback independently of random recruits.
function combat(){const x=new HomeController();x.disciples.recruit();x.disciples.recruit();x.adventure.autoTeam('formation');x.adventure.startBattle(0);return x;}
for(const root of ['金','木','水','火','土']){
 const x=combat(),b=x.adventure.state.battle;b.friends[0].root=root;b.friends[0].mp=5;b.friends[1].hp=1;const oldHp=b.enemies.map(f=>f.hp);
 assert.ok(x.adventure.act('skill','e0').ok);const next=x.adventure.state.battle;assert.equal(next.friends[0].mp,3);
 if(root==='木')assert.ok(next.friends[1].hp>1);else if(root==='土')assert.ok(next.friends.every(f=>f.guard));else if(root==='金')assert.ok(next.enemies[0].hp<oldHp[0]);else assert.ok(next.enemies.every((f,i)=>f.hp<oldHp[i]));
}
const lowMana=combat();lowMana.adventure.state.battle.friends[0].mp=0;const unmoved=JSON.stringify(lowMana.adventure.state);assert.equal(lowMana.adventure.act('skill','e0').ok,false);assert.equal(JSON.stringify(lowMana.adventure.state),unmoved);
function damage(root){const x=combat(),b=x.adventure.state.battle;b.friends[0].root=root;b.friends[0].attack=100;b.enemies[0].root='木';b.enemies[0].hp=b.enemies[0].maxHp=1000;b.enemies[0].defense=0;x.adventure.act('attack','e0');return 1000-x.adventure.state.battle.enemies[0].hp;}
assert.equal(damage('金'),135);assert.equal(damage('土'),80);assert.equal(damage('水'),100);
const capped=new HomeController();capped.adventure.state.training.d1={level:20,xp:0};assert.equal(capped.adventure.train('d1',false).ok,false);assert.equal(capped.alchemy.state.stones,5000);
console.log('PASS combat skills, mana failure, exact elemental multipliers and cultivation cap.');
const finalTeam=combat();finalTeam.adventure.finishBattle(true);finalTeam.disciples.state.disciples.forEach(d=>finalTeam.adventure.state.training[d.id]={level:20,xp:0});
for(let stage=0;stage<3;stage++){
 assert.ok(finalTeam.adventure.startBattle(stage).ok);
 for(let i=0;i<100&&finalTeam.adventure.state.battle.result==='playing';i++)assert.ok(finalTeam.adventure.act('attack',finalTeam.adventure.targets(finalTeam.adventure.state.battle.enemies)[0].id).ok);
 assert.equal(finalTeam.adventure.state.battle.result,'win');assert.ok(finalTeam.adventure.finishBattle().ok);assert.equal(finalTeam.adventure.state.cleared,stage+1);
}
console.log('PASS all three dungeon unlocks, victories and reward settlements.');
if(process.argv.includes('--domain-only'))process.exit(0);
await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',sourcemap:true,tsconfig:'tsconfig.check.json'});
const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser=await chromium.launch({headless:true,executablePath:existsSync(chrome)?chrome:undefined});
try{
 const context=await browser.newContext({viewport:{width:750,height:1334}}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const click=a=>page.locator(`[data-action="${a}"]`).first().click(),ready=()=>page.waitForSelector('html[data-ready="true"]');
 const state=()=>page.evaluate(()=>({world:window.home.adventure.state,sect:window.home.disciples.state,alchemy:window.home.alchemy.state,screen:window.home.screen,toast:window.home.toast,modal:window.home.modal}));
 const shot=async name=>{await page.waitForTimeout(280);await page.screenshot({path:'docs/screenshots/'+name+'.png'});};
 assert.equal((await page.request.get('http://127.0.0.1:4173/assets/resources/audio/mountain.wav')).status(),200);assert.equal((await page.request.get('http://127.0.0.1:4173/assets/resources/audio/chime.wav')).status(),200);
 await page.goto('http://127.0.0.1:4173/?full&view=exploration');await ready();assert.equal((await state()).screen,'exploration');await click('squad:auto');await shot('phase4_exploration');await click('explore:start');const first=(await state()).world.expedition;assert.ok(first);await shot('phase4_running');
 await page.reload();await ready();assert.deepEqual((await state()).world.expedition,first);await click('explore:collect');assert.match((await state()).toast,/尚未/);await page.waitForTimeout(Math.max(0,first.endsAt-Date.now())+300);await click('explore:collect');assert.equal((await state()).world.explored,1);await shot('phase4_rewards');await click('close');
 await click('nav:home');await shot('phase6_home');await click('training:open');await click('train:stone');assert.ok((await state()).alchemy.stones<5000+first.reward.stones);await shot('phase6_training');
 await click('nav:dungeon');await click('formation:auto');await click('battle:start');assert.match((await state()).toast,/五名/);
 for(let i=0;i<2;i++){await click('recruit');await click('confirm-recruit');await click('close');}
 await click('formation:auto');await page.waitForTimeout(2500);await shot('phase5_formation');await click('battle:start');await page.waitForTimeout(2500);await shot('phase5_battle');
 await click('target:e3');assert.match((await state()).toast,/前排/);
 const actor=await page.evaluate(()=>window.home.adventure.actor().id);await click('target:e1');await click('battle:skill');assert.notEqual(await page.evaluate(()=>window.home.adventure.actor()?.id),actor);
 await page.reload();await ready();await click('nav:dungeon');assert.ok((await state()).world.battle.acted.length>=1);
 for(let i=0;i<220&&(await state()).world.battle.result==='playing';i++){const choice=await page.evaluate(()=>{const a=window.home.adventure.actor();return a.mp>=2&&a.root!=='木'&&a.root!=='土'?'battle:skill':'battle:attack';});await click(choice);}
 assert.equal((await state()).world.battle.result,'win');await shot('phase5_victory');await click('battle:finish');await shot('phase5_rewards');await click('close');await page.reload();await ready();assert.equal((await state()).world.cleared,1);assert.equal((await state()).world.battle,null);
 await click('nav:home');await click('settings');await click('music');await click('sound');await click('close');await page.reload();await ready();assert.equal(await page.evaluate(()=>window.home.music),false);assert.equal(await page.evaluate(()=>window.home.sound),false);
 // Browser clock control verifies the actual income button without editing the user's or test save.
 await page.clock.install();await page.clock.fastForward(61000);await click('nav:home');const incomeBefore=(await state()).alchemy.stones;await click('income');assert.ok((await state()).alchemy.stones>=incomeBefore+5);await shot('phase6_offline');await click('close');await click('income');assert.match((await state()).toast,/每分钟/);
 for(const [name,width,height] of [['short',375,600],['long',390,844],['android',412,915]]){
  await page.setViewportSize({width,height});for(const view of ['exploration','dungeon','training']){
   await page.goto(`http://127.0.0.1:4173/?full&capsule&view=${view}`);await ready();await shot(`phase7_${view}_${name}`);const es=await page.evaluate(()=>window.home.layout()),nav=es.find(e=>e.id==='nav-home');assert.ok(es.filter(e=>['explore-main','battle-start','training-back'].includes(e.id)).every(e=>e.y+e.h<nav.y));assert.ok(es.every(e=>Number.isFinite(e.x)&&Number.isFinite(e.y)&&Number.isFinite(e.w)&&Number.isFinite(e.h)));
   if(view==='dungeon'){await click('battle:start');await page.waitForTimeout(2500);await shot('phase7_battle_'+name);await click('battle:guard');assert.equal((await state()).world.battle.acted.length,1);const board=await page.evaluate(()=>window.home.layout());assert.ok(board.find(e=>e.id==='battle-log-paper').y+board.find(e=>e.id==='battle-log-paper').h<nav.y);await click('battle:retreat');await click('confirm-retreat');await click('close');}
  }
 }
 assert.deepEqual(errors,[]);console.log('PASS phases 4–7 browser: actual exploration wait/reload/reward, cultivation, recruitment to five, target/skill/AI combat victory, reward persistence, three mobile sizes and direct routes.');
}finally{await browser.close();}

