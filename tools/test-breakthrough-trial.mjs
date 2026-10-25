import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import fs from 'node:fs';

const out=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController';export * from './assets/scripts/progression/RealmData';export * from './assets/scripts/progression/WorldStorage';export * from './assets/scripts/progression/BreakthroughTrial';export * from './assets/scripts/rogue/DungeonConfig';`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const disk=()=>{const data=new Map();return {data,fail:false,getItem:key=>data.get(key)??null,setItem(key,value){if(this.fail)throw Error('full');data.set(key,value);}};};
const fresh=storage=>new m.HomeController(1334,185,65,storage??disk());
const late=realm=>({majorRealm:realm,stage:'late',cultivationExp:m.stageRequirement(realm,'late'),cultivationExpRequired:m.stageRequirement(realm,'late'),cultivationOverflow:0,breakthroughInsightBonus:0});
const prepare=(h,realm)=>assert.ok(h.adventure.run(()=>{h.adventure.state.training.d1=late(realm);h.adventure.state.training.d2=late(realm);h.alchemy.state.stones=1000000;h.alchemy.state.herbs=10000;h.alchemy.state.inventory.break.极品=5;return 'ready';}).ok);
const start=(h,id,dungeon)=>{const r=h.rogue.store.start(id,[],dungeon);assert.ok(r.result.ok,r.result.message);return h.rogue.store.state.pending.id;};
const win=(h,id,dungeon)=>{const runId=start(h,id,dungeon);assert.ok(h.rogue.store.settle(true,1,[],runId).ok);};
const act=(h,action)=>{h.lockUntil=0;h.activate(action);};
const snapshot=h=>JSON.stringify([h.adventure.state,h.alchemy.state,h.disciples.state,h.rogue.store.state]);
const ui=(h,id)=>h.layout().find(e=>e.id===id);

// Every major transition uses the current realm's dungeon, including the first and ascension.
for(const [index,realm] of m.DUNGEON_IDS.entries()){
 const storage=disk(),h=fresh(storage);prepare(h,realm);let rolls=0;h.adventure.random=()=>{rolls++;return 0;};
 const before=snapshot(h),saved=storage.getItem(m.WORLD_KEY);
 const blocked=h.adventure.breakthrough('d1',undefined,'trial-blocked');assert.equal(blocked.ok,false);assert.match(blocked.message,new RegExp(m.DUNGEONS[realm].name));
 assert.equal(snapshot(h),before);assert.equal(storage.getItem(m.WORLD_KEY),saved);assert.equal(rolls,0);
 act(h,'cultivate:d1');act(h,'breakthrough:open');assert.equal(ui(h,'break-begin').disabled,true);assert.match(ui(h,'break-trial-label').text,new RegExp(m.DUNGEONS[realm].name));
 if(index>0){win(h,'d2','qi_refining');assert.equal(h.adventure.breakthroughTrial('d1').cleared,false,'lower dungeon must not unlock '+realm);}
 win(h,'d2',realm);assert.equal(h.adventure.breakthroughTrial('d1').cleared,true,'a different disciple shares the unlock');
 assert.equal(ui(h,'break-begin').action,'breakthrough:begin');assert.match(ui(h,'break-trial-label').text,/已通关/);
 const cost=h.adventure.breakthroughCost('d1'),stones=h.alchemy.state.stones;const result=h.adventure.breakthrough('d1',undefined,'trial-blocked');
 assert.equal(result.ok,true);assert.equal(result.value.success,true);assert.equal(h.adventure.cultivation('d1').majorRealm,m.MAJOR_REALMS[index+1]);assert.equal(h.alchemy.state.stones,stones-cost.stones);assert.equal(rolls,1);
 const reloaded=fresh(storage);assert.equal(reloaded.adventure.breakthroughTrial('d2').cleared,true);assert.equal(reloaded.adventure.cultivation('d1').majorRealm,m.MAJOR_REALMS[index+1]);
 assert.equal(reloaded.rogue.store.state.clearedDungeons[realm],1);
}

// Chance modifiers, pills and existing cultivation cannot bypass the trial, and spend nothing.
{
 const h=fresh();prepare(h,'golden_core');h.disciples.find('d1').trait='tribulationless_body';
 const before=snapshot(h);for(const pill of [undefined,'极品']){const r=h.adventure.breakthrough('d1',pill);assert.equal(r.ok,false);assert.match(r.message,/落霞洞天/);assert.equal(snapshot(h),before);}
 h.disciples.find('d1').trait='plain';h.disciples.find('d1').talent=50;const noPillSpent=snapshot(h);assert.equal(h.adventure.breakthrough('d1','极品').ok,false);assert.equal(snapshot(h),noPillSpent);
 win(h,'d2','golden_core');h.adventure.random=()=>.999;const cost=h.adventure.breakthroughCost('d1'),stones=h.alchemy.state.stones,pills=h.alchemy.state.inventory.break.极品;
 const failed=h.adventure.breakthrough('d1','极品');assert.ok(failed.ok);assert.equal(failed.value.success,false);assert.equal(h.alchemy.state.stones,stones-cost.stones);assert.equal(h.alchemy.state.inventory.break.极品,pills-1);assert.equal(h.adventure.cultivation('d1').breakthroughInsightBonus,.05);
 h.disciples.find('d1').trait='tribulationless_body';assert.equal(h.adventure.breakthrough('d1').value.success,true);
}

// Losing, aborting, exploring or failing the durable settlement does not award a clear.
{
 const storage=disk(),h=fresh(storage);prepare(h,'foundation');
 let runId=start(h,'d2','foundation');assert.ok(h.rogue.store.settle(false,20,[],runId).ok);assert.equal(h.adventure.breakthroughTrial('d1').cleared,false);
 start(h,'d2','foundation');assert.ok(h.rogue.store.recover().ok);assert.equal(h.adventure.breakthroughTrial('d1').cleared,false);
 assert.ok(h.adventure.setTeamMember('squad',0,'d2').ok);assert.ok(h.adventure.startExplore(1,1000000,0).ok);assert.ok(h.adventure.collectExplore(h.adventure.state.expedition.endsAt).ok);assert.equal(h.adventure.breakthroughTrial('d1').cleared,false);
 runId=start(h,'d2','foundation');storage.fail=true;const before=snapshot(h);assert.equal(h.rogue.store.settle(true,10,[],runId).ok,false);assert.equal(snapshot(h),before);assert.equal(h.adventure.breakthroughTrial('d1').cleared,false);storage.fail=false;
 assert.ok(h.rogue.store.settle(true,10,[],runId).ok);assert.equal(h.rogue.store.settle(true,10,[],runId).ok,false);assert.equal(h.rogue.store.state.clearedDungeons.foundation,1);
 assert.ok(h.rogue.store.dismissDisciple('d2').ok);assert.equal(h.adventure.breakthroughTrial('d1').cleared,true,'sect achievement survives the clearing disciple leaving');
 storage.fail=true;const ready=snapshot(h);assert.equal(h.adventure.breakthrough('d1').ok,false);assert.equal(snapshot(h),ready);storage.fail=false;
}

// Unidentified historical totals do not imply a particular dungeon; existing realms are retained.
{
 for(const version of [1,2,3]){
  const storage=disk(),h=fresh(storage);prepare(h,'foundation');
  const save=JSON.parse(storage.getItem(m.WORLD_KEY));save.values[m.ROGUE_SAVE_KEY]=JSON.stringify({version,profiles:{},clears:12,serial:15,pending:null});storage.setItem(m.WORLD_KEY,JSON.stringify(save));
  const old=fresh(storage);assert.equal(old.adventure.cultivation('d1').majorRealm,'foundation');assert.equal(old.adventure.breakthroughTrial('d1').cleared,false);
  const known=JSON.parse(storage.getItem(m.WORLD_KEY)),rogue=JSON.parse(known.values[m.ROGUE_SAVE_KEY]);rogue.version=version;rogue.clearedDungeons={foundation:1};known.values[m.ROGUE_SAVE_KEY]=JSON.stringify(rogue);storage.setItem(m.WORLD_KEY,JSON.stringify(known));
  assert.equal(fresh(storage).adventure.breakthroughTrial('d1').cleared,true);
 }
 for(const raw of ['broken',JSON.stringify({version:3,clears:1,clearedDungeons:{foundation:'1'}}),JSON.stringify({version:3,clears:1,clearedDungeons:{foundation:-1}})]){
  const trial=m.breakthroughTrial({getItem:()=>raw},'foundation');assert.equal(trial.cleared,false);assert.match(trial.reason,/异常/);
 }
 const h=fresh();assert.ok(h.adventure.run(()=>{h.adventure.gainXp('d1',600);return 'small stage';}).ok);assert.equal(h.adventure.cultivation('d1').stage,'middle');assert.equal(h.adventure.breakthroughTrial('d1').cleared,false);
}

// The same gate appears in home guidance, roster filtering, training and the shortcut to the right trial.
{
 const h=fresh();prepare(h,'foundation');h.tutorialStage=5;
 assert.match(ui(h,'home-next-label').text,/突破前.*黑风山谷/);assert.equal(ui(h,'hotspot-dot'),undefined);
 act(h,'nav:disciple');assert.ok(h.layout().some(e=>e.id.startsWith('roster-status-label')&&e.text==='待通关'));
 act(h,'filter:可突破');assert.equal(h.visibleRoster().length,0);act(h,'filter:可突破');
 act(h,'cultivate:d1');assert.match(ui(h,'training-tip').text,/黑风山谷/);act(h,'breakthrough:open');
 act(h,'breakthrough:begin');assert.equal(h.breakthroughResult,null);assert.match(h.toast,/黑风山谷/);
 h.pageReady=()=>false;act(h,'breakthrough:trial');assert.equal(h.pendingScreen,'dungeon');assert.equal(h.rogue.selectedDungeon,'foundation');assert.equal(h.rogue.selected,'d1');
 h.pageReady=()=>true;h.tick(Date.now()+1000);assert.equal(h.screen,'dungeon');
 win(h,'d2','foundation');act(h,'nav:home');assert.match(ui(h,'home-next-label').text,/可突破/);
 act(h,'nav:disciple');act(h,'filter:可突破');assert.equal(h.visibleRoster().length,2);
}
console.log('PASS breakthrough trial model: eight realm gates, shared/persistent clears, strict matching, no blocked costs, chance/pill behavior, failed saves, loss/recovery, legacy saves, roster and home guidance.');

await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',sourcemap:true,tsconfig:'tsconfig.check.json'});
const output='temp/breakthrough-trial-review';fs.mkdirSync(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}),errors=[];
try{
 for(const [name,width,height] of [['short',375,600],['long',390,844]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});page.on('pageerror',error=>errors.push(error.message));
  const ready=()=>page.waitForSelector('html[data-ready="true"]');const settled=()=>page.waitForFunction(()=>Date.now()>=home.lockUntil);
  const click=async action=>{await page.locator(`button[data-action="${action}"]`).first().click();await settled();};
  await page.goto('http://127.0.0.1:4173/?full&capsule&view=disciple');await ready();
  await page.evaluate(()=>{home.adventure.run(()=>{for(const id of ['d1','d2'])home.adventure.state.training[id]={majorRealm:'foundation',stage:'late',cultivationExp:5100,cultivationExpRequired:5100,cultivationOverflow:0,breakthroughInsightBonus:0};home.alchemy.state.stones=100000;home.alchemy.state.herbs=10000;return 'trial fixture';});home.onChange();});
  await click('detail:d1');await click('cultivate:d1');await click('breakthrough:open');
  assert.equal(await page.locator('button[data-id="break-begin"]').isDisabled(),true);
  const issues=await page.evaluate(()=>{const items=home.layout(),text=items.find(e=>e.id==='break-trial-label'),paper=items.find(e=>e.id==='break-paper'),trial=items.find(e=>e.id==='break-trial'),ctx=document.querySelector('canvas').getContext('2d'),issues=[];ctx.font=`${text.size}px QingyunRosterText`;if(ctx.measureText(text.text).width>text.w+1)issues.push('trial label too wide');if(trial.y<paper.y||trial.y+trial.h>paper.y+paper.h)issues.push('trial escapes paper');const b=document.querySelector('button[data-id="break-trial"]'),r=b.getBoundingClientRect();if(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)!==b)issues.push('trial shortcut covered');return issues;});assert.deepEqual(issues,[]);
  await page.screenshot({path:`${output}/${name}-blocked.png`});await click('breakthrough:trial');
  assert.equal(await page.evaluate(()=>home.rogue.selectedDungeon),'foundation');assert.equal(await page.evaluate(()=>home.screen),'dungeon');
  // Simulate the combat outcome; use the actual UI settlement to award the achievement.
  await page.evaluate(()=>{home.rogue.action('rogue:select:d2');home.onChange();});await click('rogue:start');
  await page.evaluate(()=>{home.rogue.run.status='win';home.onChange();});await click('rogue:settle');
  await page.reload();await ready();await click('detail:d1');await click('cultivate:d1');await click('breakthrough:open');
  assert.equal(await page.locator('button[data-id="break-begin"]').isDisabled(),false);assert.match(await page.evaluate(()=>home.layout().find(e=>e.id==='break-trial-label').text),/已通关/);
  await page.screenshot({path:`${output}/${name}-unlocked.png`});await click('breakthrough:begin');assert.equal(await page.evaluate(()=>home.adventure.cultivation('d1').majorRealm),'golden_core');
  await page.close();
 }
 assert.deepEqual(errors,[]);console.log('PASS breakthrough trial browser: short/long phones, blocked button and shortcut, other-disciple victory settlement, reload and successful breakthrough. Screenshots: '+output);
}finally{await browser.close();}
