import {seedDungeonClears} from './breakthrough-fixture.mjs';
import {build} from 'esbuild';
import assert from 'node:assert/strict';

const bundled=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController';export * from './assets/scripts/progression/RealmData';export * from './assets/scripts/app/PhaseConfig';export * from './assets/scripts/ui/FormalOutgame';`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const disk=()=>{const values=new Map();return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};};
const ui=(controller,id)=>controller.layout().find(item=>item.id===id);
const unlock=controller=>{controller.lockUntil=0;};
const ready=(controller,id,realm='qi_refining')=>{seedDungeonClears(controller,[realm]);assert.ok(controller.adventure.run(()=>{controller.adventure.state.training[id]={majorRealm:realm,stage:'late',cultivationExp:m.stageRequirement(realm,'late'),cultivationExpRequired:m.stageRequirement(realm,'late'),cultivationOverflow:0,breakthroughInsightBonus:0};return 'ready';}).ok);};

// New-player loop: recruitment, expedition, alchemy, cultivation and first breakthrough.
{
 const storage=disk(),h=new m.HomeController(1334,56,32,storage);assert.equal(h.tutorialStage,0);h.activate('recruit');h.activate('candidate:0');h.activate('confirm-recruit');assert.equal(h.disciples.state.disciples.length,5);assert.equal(h.tutorialStage,1);h.tick(Date.now()+1000);h.activate('view-recruited');const id=h.trainingId;assert.equal(h.training,true);assert.equal(ui(h,'training-name')?.text,h.disciples.find(id).name.split('').join('\n'));
 h.activate('training:back');assert.ok(h.adventure.setTeamMember('squad',0,id).ok);assert.ok(h.adventure.startExplore(0,1_000_000,0).ok);const trip=h.adventure.state.expedition;assert.ok(h.adventure.collectExplore(trip.endsAt).ok);h.alchemy.random=()=>0;assert.ok(h.alchemy.start('qi',h.disciples.find('d2'),1_000_000).ok);const furnace=h.alchemy.state.job;assert.ok(h.alchemy.collect(furnace.endsAt).ok);h.tick(Date.now()+5000);h.activate('cultivate:'+id);assert.ok(h.adventure.train(id,true).ok);ready(h,id);h.tick(Date.now()+5000);h.activate('breakthrough:open');assert.equal(ui(h,'break-chance')?.text,'100%');assert.ok(h.adventure.breakthrough(id).ok);assert.equal(h.adventure.cultivation(id).majorRealm,'foundation');assert.equal(new m.HomeController(1334,56,32,storage).tutorialStage,1);
}

// The guided loop can complete through the actual UI actions.
{
 const h=new m.HomeController(1334,56,32,disk());h.alchemy.random=()=>0;h.activate('recruit');h.activate('confirm-recruit');const recruitId=h.modal.id;assert.equal(h.tutorialStage,1);h.tick(Date.now()+2000);h.activate('view-recruited');unlock(h);h.activate('training:back');unlock(h);h.openModule(m.GameModule.EXPLORATION);unlock(h);h.activate('squad:0');h.activate('pick:'+recruitId);h.activate('explore:start');assert.ok(h.adventure.state.expedition);const trip=h.adventure.state.expedition,delta=Date.now()-trip.endsAt-1000;assert.ok(h.adventure.run(()=>{const t=h.adventure.state.expedition;t.startedAt+=delta;t.endsAt+=delta;for(const event of t.events)event.at+=delta;return 'elapsed';}).ok);unlock(h);h.activate('explore:collect');assert.equal(h.tutorialStage,2);h.activate('explore:adjust');h.openModule(m.GameModule.ALCHEMY);unlock(h);h.activate('alchemy-start');h.activate('alchemy-confirm');const furnace=h.alchemy.state.job,elapsed=Date.now()-furnace.endsAt-1000;assert.ok(h.adventure.run(()=>{const j=h.alchemy.state.job;j.startedAt+=elapsed;j.endsAt+=elapsed;return 'elapsed';}).ok);unlock(h);h.activate('alchemy-collect');assert.equal(h.tutorialStage,3);unlock(h);h.activate('close');unlock(h);h.activate('cultivate:'+recruitId);unlock(h);h.activate('train:pill');assert.equal(h.tutorialStage,4);ready(h,recruitId);unlock(h);h.activate('breakthrough:open');unlock(h);h.activate('breakthrough:begin');assert.equal(h.tutorialStage,5);assert.equal(h.adventure.cultivation(recruitId).majorRealm,'foundation');
}

// The exact disciple and recipe survive the cultivation -> alchemy -> cultivation trip.
{
 const storage=disk(),h=new m.HomeController(1334,56,32,storage);assert.ok(h.adventure.run(()=>{h.disciples.find('d2').name='沈云舟';for(const q of ['凡品','良品','上品','极品'])h.alchemy.state.inventory.qi[q]=0;return 'setup';}).ok);
 h.activate('cultivate:d2');unlock(h);assert.equal(ui(h,'train-pill')?.action,'training:alchemy');h.activate('training:alchemy');assert.equal(h.screen,m.GameModule.ALCHEMY);assert.equal(h.recipeId,'qi');assert.equal(h.returnContext.discipleId,'d2');
 h.alchemistId='d2';h.alchemy.random=()=>0;unlock(h);h.activate('alchemy-start');h.activate('alchemy-confirm');const job=h.alchemy.state.job;assert.ok(job);h.openModule(m.GameModule.HOME);assert.ok(h.alchemy.state.job);const resumed=new m.HomeController(1334,56,32,storage);assert.equal(resumed.returnContext?.discipleId,'d2');assert.equal(resumed.recipeId,'qi');assert.ok(resumed.adventure.run(()=>{resumed.alchemy.state.job.startedAt=Date.now()-(job.endsAt-job.startedAt)-1000;resumed.alchemy.state.job.endsAt=Date.now()-1000;return 'time';}).ok);resumed.openModule(m.GameModule.ALCHEMY);unlock(resumed);resumed.activate('alchemy-collect');assert.ok(resumed.alchemy.count('qi')>0);assert.equal(ui(resumed,'alchemy-result-close-label')?.text,'返回沈云舟培养');resumed.tick(Date.now()+1000);resumed.activate('alchemy:return');assert.equal(resumed.trainingId,'d2');assert.equal(resumed.screen,m.GameModule.DISCIPLE);assert.equal(ui(resumed,'train-pill')?.action,'train:pill');unlock(resumed);resumed.activate('train:pill');assert.ok(resumed.adventure.xp('d2')>0);
}

// The disciple's pill-growth page belongs to Disciple and keeps its return target.
{
 const h=new m.HomeController(1334,56,32,disk());h.activate('detail:d2');h.activate('growth:d2');assert.equal(h.screen,m.GameModule.DISCIPLE);assert.equal(ui(h,'nav-dungeon'),undefined);assert.equal(ui(h,'growth-use')?.action,'growth:alchemy');h.activate('growth:alchemy');assert.equal(h.returnContext?.page,'GROWTH');assert.equal(h.returnContext?.discipleId,'d2');assert.equal(h.recipeId,'qi');
}

// The saved return target survives a new controller instance.
{
 const storage=disk(),h=new m.HomeController(1334,56,32,storage);h.activate('cultivate:d2');unlock(h);h.activate('training:alchemy');const resumed=new m.HomeController(1334,56,32,storage);assert.equal(resumed.returnContext?.discipleId,'d2');assert.equal(resumed.recipeId,'qi');
}

// A full late stage takes priority over an empty pill inventory.
{
 const h=new m.HomeController(1334,56,32,disk());ready(h,'d2');assert.ok(h.adventure.run(()=>{for(const q of ['凡品','良品','上品','极品'])h.alchemy.state.inventory.qi[q]=0;return 'empty';}).ok);h.activate('cultivate:d2');assert.equal(ui(h,'breakthrough-open')?.action,'breakthrough:open');assert.equal(ui(h,'train-pill'),undefined);const blocked=h.rogue.store.use('d2','qi','凡品','bottleneck:pill');assert.equal(blocked.ok,false);assert.ok(blocked.message.includes('突破'));
}
// A breakthrough notice appears only when its materials are actually available.
{
 const h=new m.HomeController(1334,56,32,disk());ready(h,'d1');assert.ok(h.adventure.run(()=>{h.alchemy.state.stones=0;h.alchemy.state.herbs=0;return 'spent';}).ok);assert.notEqual(ui(h,'home-next-action')?.action,'breakthrough:d1');assert.ok(h.adventure.run(()=>{h.alchemy.state.stones=1000;h.alchemy.state.herbs=100;return 'supplied';}).ok);assert.equal(ui(h,'home-next-action')?.action,'breakthrough:d1');assert.equal(ui(h,'recruit')?.action,'recruit');
}
// Even a seven-line rare-reward receipt fits above the next-step buttons.
{
 const items=m.exploreResultView({title:'游历归来',subtitle:'古修遗迹',detail:['归来','修为','阶段','机缘','法宝','材料','灵石'].join('\n'),rewards:[],at:0},1334),detail=items.find(item=>item.id==='explore-result-detail'),again=items.find(item=>item.id==='explore-result-again');assert.ok(detail.lineHeight*7<=detail.h);assert.ok(detail.y+detail.h<again.y);
}

// Timed tasks restore from disk. Their claims and duplicate action IDs award once.
{
 const storage=disk(),h=new m.HomeController(1334,56,32,storage),d=h.disciples.find('d2'),herbs=h.alchemy.state.herbs;
 assert.ok(h.alchemy.start('qi',d,1_000_000,1,'brew:1').ok);assert.equal(h.alchemy.state.herbs,herbs-8);assert.equal(h.alchemy.start('qi',d,1_000_000,1,'brew:1').ok,false);
 const restored=new m.HomeController(1334,56,32,storage),job=restored.alchemy.state.job;assert.equal(job.id,h.alchemy.state.job.id);assert.equal(restored.alchemy.busy(d.id,job.endsAt-1),true);assert.equal(restored.alchemy.busy(d.id,job.endsAt),false);assert.ok(restored.alchemy.collect(job.endsAt,'brew:claim:1').ok);const count=restored.alchemy.count('qi');assert.equal(restored.alchemy.collect(job.endsAt,'brew:claim:1').ok,false);assert.equal(restored.alchemy.count('qi'),count);assert.equal(new m.HomeController(1334,56,32,storage).alchemy.count('qi'),count);
 const x=new m.HomeController(1334,56,32,storage);assert.ok(x.adventure.setTeamMember('squad',0,'d1').ok);assert.ok(x.adventure.startExplore(0,1_000_000,0,'travel:1').ok);const y=new m.HomeController(1334,56,32,storage),trip=y.adventure.state.expedition;assert.ok(trip);assert.equal(y.adventure.startExplore(0,1_000_000,0,'travel:1').ok,false);assert.ok(y.adventure.collectExplore(trip.endsAt,'travel:claim:1').ok);const explored=y.adventure.state.explored;assert.equal(y.adventure.collectExplore(trip.endsAt,'travel:claim:1').ok,false);assert.equal(new m.HomeController(1334,56,32,storage).adventure.state.explored,explored);
}
// Last selected area and route survive restart; a running task takes precedence.
{
 const storage=disk(),h=new m.HomeController(1334,56,32,storage);h.activate('map:2');h.activate('route:2');const selected=new m.HomeController(1334,56,32,storage);assert.equal(selected.exploreMap,2);assert.equal(selected.adventure.exploreRoute,2);assert.ok(selected.adventure.setTeamMember('squad',0,'d1').ok);assert.ok(selected.adventure.startExplore(0,1_000_000,0).ok);const running=new m.HomeController(1334,56,32,storage);assert.equal(running.exploreMap,0);assert.equal(running.adventure.exploreRoute,0);assert.equal(running.adventure.state.squad[0],'d1');assert.ok(running.adventure.collectExplore(running.adventure.state.expedition.endsAt).ok);const claimed=new m.HomeController(1334,56,32,storage);assert.equal(claimed.exploreMap,0);assert.equal(claimed.adventure.exploreRoute,0);
}

// Switching the selected disciple must clear the previous result, repeatedly.
{
 const h=new m.HomeController(1334,56,32,disk());h.activate('cultivate:d1');unlock(h);for(let i=0;i<20;i++){h.activate('train:stone');h.activate('training:next');assert.equal(h.trainingAt,0);assert.equal(h.trainingRise,null);assert.ok(!h.layout().some(item=>item.id.startsWith('training-rise-')||item.id.startsWith('training-qi-')));h.activate('training:prev');}assert.ok(h.adventure.xp('d1')>0);
}

// Guaranteed breakthroughs reject pills, including a second guaranteed major realm.
{
 const h=new m.HomeController(1334,56,32,disk());assert.ok(h.adventure.run(()=>{h.alchemy.state.inventory.break.凡品=2;return 'pills';}).ok);for(const realm of ['qi_refining','foundation']){ready(h,'d1',realm);h.activate('cultivate:d1');unlock(h);h.activate('breakthrough:open');assert.ok(ui(h,'break-keep-note')?.text.includes('无需使用破境丹'));for(let quality=1;quality<=4;quality++){assert.equal(ui(h,'break-pill-'+quality)?.disabled,true);assert.equal(ui(h,'break-pill-'+quality)?.action,undefined);}const stock=h.alchemy.state.inventory.break.凡品;assert.equal(h.adventure.breakthrough('d1','凡品').ok,false);assert.equal(h.alchemy.state.inventory.break.凡品,stock);assert.ok(h.adventure.breakthrough('d1').ok);assert.equal(h.alchemy.state.inventory.break.凡品,stock);h.activate('training:back');unlock(h);}
 assert.equal(h.adventure.cultivation('d1').majorRealm,'golden_core');
}
// A saved pill selection is cleared if the current breakthrough becomes guaranteed.
{
 const h=new m.HomeController(1334,56,32,disk());ready(h,'d1','golden_core');assert.ok(h.adventure.run(()=>{h.adventure.state.training.d1.breakthroughInsightBonus=.25;h.alchemy.state.inventory.break.凡品=1;return 'guaranteed';}).ok);h.activate('cultivate:d1');unlock(h);h.activate('breakthrough:open');h.breakthroughPill='凡品';assert.match(ui(h,'break-source-1')?.text??'',/破境丹\s+\+0%/);unlock(h);h.activate('breakthrough:begin');assert.equal(h.breakthroughResult?.success,true);assert.equal(h.alchemy.state.inventory.break.凡品,1);
}
// Every high-impact command rejects a repeated action ID or an already claimed task.
{
 const h=new m.HomeController(1334,56,32,disk());const tokens=h.disciples.state.tokens;assert.ok(h.disciples.recruit(0,'recruit:tap').ok);assert.equal(h.disciples.recruit(0,'recruit:tap').ok,false);assert.equal(h.disciples.state.tokens,tokens-1);
 const stones=h.alchemy.state.stones;assert.ok(h.adventure.train('d1',false,'train:tap').ok);assert.equal(h.adventure.train('d1',false,'train:tap').ok,false);assert.equal(h.alchemy.state.stones,stones-100);
 assert.ok(h.adventure.run(()=>{h.alchemy.state.inventory.qi.凡品=2;return 'pill stock';}).ok);assert.ok(h.rogue.store.use('d1','qi','凡品','pill:tap').ok);const pills=h.alchemy.state.inventory.qi.凡品,exp=h.adventure.xp('d1');assert.equal(h.rogue.store.use('d1','qi','凡品','pill:tap').ok,false);assert.equal(h.alchemy.state.inventory.qi.凡品,pills);assert.equal(h.adventure.xp('d1'),exp);
 ready(h,'d1');const before=h.alchemy.state.stones,cost=h.adventure.breakthroughCost('d1').stones;assert.ok(h.adventure.breakthrough('d1',undefined,'break:tap').ok);assert.equal(h.adventure.breakthrough('d1',undefined,'break:tap').ok,false);assert.equal(h.alchemy.state.stones,before-cost);
 const started=h.rogue.store.start('d2',[],'qi_refining','dungeon:start:tap');assert.ok(started.result.ok);assert.equal(h.rogue.store.start('d2',[],'qi_refining','dungeon:start:tap').result.ok,false);const runId=h.rogue.store.state.pending.id;assert.ok(h.rogue.store.settle(false,0,[],runId).ok);const settled=h.alchemy.state.stones;assert.equal(h.rogue.store.settle(false,0,[],runId).ok,false);assert.equal(h.alchemy.state.stones,settled);
}
// Immediate repeated UI actions consume, create and claim only once.
{
 const r=new m.HomeController(1334,56,32,disk());r.activate('recruit');const tokens=r.disciples.state.tokens;r.activate('confirm-recruit');r.activate('confirm-recruit');assert.equal(r.disciples.state.tokens,tokens-1);assert.equal(r.disciples.state.disciples.length,5);
 const p=new m.HomeController(1334,56,32,disk());assert.ok(p.adventure.run(()=>{p.alchemy.state.inventory.qi.凡品=2;return 'stock';}).ok);p.activate('cultivate:d2');unlock(p);p.activate('train:pill');p.activate('train:pill');assert.equal(p.alchemy.state.inventory.qi.凡品,1);
 const a=new m.HomeController(1334,56,32,disk());a.alchemy.random=()=>0;a.activate('nav:alchemy');unlock(a);const herbs=a.alchemy.state.herbs;a.activate('alchemy-start');a.activate('alchemy-confirm');a.activate('alchemy-confirm');assert.equal(a.alchemy.state.nextId,2);assert.equal(a.alchemy.state.herbs,herbs-8);assert.ok(a.adventure.run(()=>{const j=a.alchemy.state.job,delta=Date.now()-j.endsAt-1;j.startedAt+=delta;j.endsAt+=delta;return 'elapsed';}).ok);unlock(a);a.activate('alchemy-collect');const pills=a.alchemy.count('qi');a.activate('alchemy-collect');assert.equal(a.alchemy.count('qi'),pills);
 const e=new m.HomeController(1334,56,32,disk());e.activate('nav:exploration');unlock(e);assert.ok(e.adventure.setTeamMember('squad',0,'d1').ok);e.activate('explore:start');e.activate('explore:start');assert.ok(e.adventure.state.expedition);assert.equal(e.adventure.state.explored,0);assert.ok(e.adventure.run(()=>{const j=e.adventure.state.expedition,delta=Date.now()-j.endsAt-1;j.startedAt+=delta;j.endsAt+=delta;for(const event of j.events)event.at+=delta;return 'elapsed';}).ok);unlock(e);e.activate('explore:collect');e.activate('explore:collect');assert.equal(e.adventure.state.explored,1);
 const b=new m.HomeController(1334,56,32,disk());ready(b,'d1');b.activate('cultivate:d1');unlock(b);b.activate('breakthrough:open');unlock(b);const cost=b.adventure.breakthroughCost('d1').stones,before=b.alchemy.state.stones;b.activate('breakthrough:begin');b.activate('breakthrough:begin');assert.equal(b.alchemy.state.stones,before-cost);assert.equal(b.adventure.cultivation('d1').majorRealm,'foundation');
}
console.log('PASS UX seal: new-player and missing-pill loops, bottleneck, task and route recovery, exactly-once claims, immediate repeat taps, 20 disciple switches and guaranteed breakthrough pill protection.');
