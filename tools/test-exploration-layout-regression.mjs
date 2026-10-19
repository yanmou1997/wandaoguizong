import assert from 'node:assert/strict';
import {build} from 'esbuild';

const bundle=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController'; export * from './assets/scripts/progression/RealmData'; export * from './assets/scripts/progression/ExplorationData';`,resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false,tsconfig:'tsconfig.check.json'});
const {HomeController,cultivationFromLevel,EXPLORATION_ROUTES}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const originalNow=Date.now;
let now=1_800_000_000_000;
Date.now=()=>now;

function fresh(height,top=185,bottom=65){
 const data=new Map(),h=new HomeController(height,top,bottom,{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)});
 h.screen='exploration';h.adventure.state.training.d1=cultivationFromLevel(16);h.adventure.state.squad=['d1'];h.adventure.random=()=>.99;
 return h;
}
function act(h,action){now+=1300;h.tick(now);h.activate(action);now+=1300;h.tick(now);return layout(h);}
const rect=item=>item.hit??item;
const fullyVisible=item=>!!item&&(!item.clipArea||(item.y>=item.clipArea.y-.01&&item.y+item.h<=item.clipArea.y+item.clipArea.h+.01));
const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
function layout(h){
 const items=h.layout();
 assert.equal(new Set(items.map(e=>e.id)).size,items.length,'element ids remain unique');
 const fixed=items.filter(e=>e.action&&e.action!=='blocked'&&!e.scrollContent);
 for(const item of items){
  assert.ok([item.x,item.y,item.w,item.h].every(Number.isFinite),item.id+' has finite geometry');
  if(!item.action||item.action==='blocked')continue;
  const hit=rect(item);
  assert.ok(hit.x>=0&&hit.y>=0&&hit.w>0&&hit.h>0&&hit.x+hit.w<=750.01&&hit.y+hit.h<=h.height-h.bottom+.01,item.id+' has a usable touch target');
  if(item.clipArea){
   const clip=item.clipArea;
   assert.ok(hit.y>=clip.y-.01&&hit.y+hit.h<=clip.y+clip.h+.01,item.id+' touch target is clipped to the scroll viewport');
   for(const button of fixed)assert.ok(!overlap(hit,rect(button)),item.id+' cannot intercept '+button.id);
  }
 }
 return items;
}
function scroll(h,delta){h.scrollExploration(delta);return layout(h);}
function assertReachable(h,id){
 let items=layout(h),item=items.find(e=>e.id===id);assert.ok(item,id+' exists');
 const bounds=h.explorationScrollBounds;
 scroll(h,item.y-bounds.top-(bounds.bottom-bounds.top-item.h)/2);
 item=layout(h).find(e=>e.id===id);assert.ok(fullyVisible(item),`${h.height}: ${id} can be read completely`);
}
function assertLimits(h){
 scroll(h,1e7);assert.equal(h.explorationScroll,h.explorationScrollBounds.max,'positive scrolling stops at the last content');
 assert.equal(h.scrollExploration(100),false,'cannot scroll past the end');
 scroll(h,-1e7);assert.equal(h.explorationScroll,0,'negative scrolling stops at the beginning');
 assert.equal(h.scrollExploration(-100),false,'cannot scroll before the beginning');
 for(const invalid of [NaN,Infinity,-Infinity]){assert.equal(h.scrollExploration(invalid),false);assert.equal(h.explorationScroll,0);}
}

try{
 for(const height of [1200,1334,1624,1800]){
  const h=fresh(height);
  h.alchemy.state.stones=30335+height;h.alchemy.state.herbs=843;h.alchemy.state.materials.spirit_crystal=15;
  for(let selected=0;selected<3;selected++){
   act(h,'route:'+selected);let items=scroll(h,-1e7);
   const fixedButton=items.find(e=>e.id==='explore-main');
   const expected=EXPLORATION_ROUTES[selected];
   const value=id=>items.find(e=>e.id===id)?.text;
   assert.equal(value('module-stone'),String(h.alchemy.state.stones));
   assert.equal(value('module-herb'),String(h.alchemy.state.herbs));
   assert.equal(value('module-crystal'),String(h.alchemy.state.materials.spirit_crystal));
   assert.ok(!items.some(e=>e.id==='module-resources'),'resources no longer have a shared colored backing');
   assert.equal(h.explorationScrollBounds.max,0,height+': preparation fits on the first screen');
   assert.equal(value('explore-selected-name'),expected.name.replace('路线',''),'summary follows the selected route');
   assert.equal(value('explore-selected-time'),expected.minutes+'分 · '+expected.nodes+'处');
   assert.equal(value('explore-selected-risk'),'风险 '+Math.round(expected.risk*100)+'%');
   assert.equal(value('explore-selected-reward'),'收获 ×'+expected.rewardMultiplier.toFixed(2));
   assert.equal(value('explore-selected-rare'),'稀有 ×'+expected.rareMultiplier.toFixed(2));
   for(const pattern of [/^风险 \d+%$/,/^收获 ×\d+\.\d+$/,/^稀有 ×\d+\.\d+$/])assert.equal(items.filter(e=>pattern.test(e.text??'')).length,1,'route statistics appear only in the selected summary');
   assert.equal(h.canScrollExploration(rect(fixedButton).y+rect(fixedButton).h/2),false,'fixed departure button never starts a scroll gesture');
   for(let route=0;route<3;route++){
    assert.equal(value('route-name-'+route),EXPLORATION_ROUTES[route].name.replace('路线',''));
    for(const kind of ['name','scene'])assert.ok(fullyVisible(items.find(e=>e.id===`route-${kind}-${route}`)),height+': every route card is visible before scrolling');
    for(const kind of ['time','risk','reward','rare'])assert.ok(!items.some(e=>e.id===`route-${kind}-${route}`),'route cards omit route statistics');
    const card=items.find(e=>e.id==='route-'+route);
    assert.equal(card.action,route===selected?'explore:route-detail':'route:'+route);
   }
   for(const id of ['explore-selected-name','explore-selected-time','explore-selected-risk','explore-selected-reward','explore-selected-rare','explore-traveler-portrait','explore-traveler-name','explore-traveler-stats','explore-traveler-choose','explore-main']){
    const item=items.find(e=>e.id===id);
    assert.ok(fullyVisible(item)&&item.y>=0&&item.y+item.h<=h.height-h.bottom+.01,height+': '+id+' is fully visible without scrolling');
   }
   const portrait=items.find(e=>e.id==='explore-traveler-portrait');
   assert.ok(!portrait.image.startsWith('explorePortrait'),'preparation shows the disciple portrait instead of a full-body model');
   const actions=items.filter(e=>e.action&&e.action!=='blocked');
   for(let i=0;i<actions.length;i++)for(let j=i+1;j<actions.length;j++)assert.ok(!overlap(rect(actions[i]),rect(actions[j])),actions[i].id+' and '+actions[j].id+' have separate hit targets');
   items=scroll(h,1e7);
   assert.deepEqual(rect(items.find(e=>e.id==='explore-main')),rect(fixedButton),'departure touch target stays fixed');
   assert.equal(items.filter(e=>e.action?.startsWith('map:')).length,4,'all regions remain available in the preparation view');
   assertLimits(h);

   // Either entry point opens only the currently selected route; modal controls cannot trigger the map below.
   const open=items.find(e=>e.id===`route-${selected}`).action;
   items=act(h,open);assert.equal(h.modal.explorationRoute.route,selected);
   assert.equal(items.find(e=>e.id==='modal-route-risk')?.text,Math.round(expected.risk*100)+'%');
   assert.equal(items.find(e=>e.id==='modal-route-time')?.text,expected.minutes+'分');
   assert.equal(items.find(e=>e.id==='modal-route-nodes')?.text,expected.nodes+'处');
   assert.equal(items.find(e=>e.id==='modal-route-reward')?.text,'×'+expected.rewardMultiplier.toFixed(2));
   assert.equal(items.find(e=>e.id==='modal-route-rare')?.text,'×'+expected.rareMultiplier.toFixed(2));
   assert.equal(h.canScrollExploration(),false,'route detail blocks gestures on the map below');
   const before={map:h.exploreMap,route:h.adventure.exploreRoute};
   for(const action of ['map:3','route:'+((selected+1)%3),'explore:start','squad:0'])act(h,action);
   assert.equal(h.exploreMap,before.map);assert.equal(h.adventure.exploreRoute,before.route);assert.equal(h.adventure.state.expedition,null);assert.equal(h.picker,null);
   act(h,'explore:route-confirm');assert.equal(h.modal,null);assert.equal(h.adventure.exploreRoute,selected);
   act(h,'explore:route-detail');act(h,'explore:route-close');assert.equal(h.modal,null);assert.equal(h.adventure.exploreRoute,selected);
  }

  act(h,'route:2');act(h,'explore:start');const job=h.adventure.state.expedition;
  assert.ok(job);assert.equal(job.events.length,7);
  job.events.forEach((event,i)=>{event.title=`独有见闻第${i+1}程`;event.detail=`弟子行至此地，记下第${i+1}程的山河风物。沿石阶向上，远处云海开阔，山风拂衣而过。`;});
  now=job.events[0].at+10;h.tick(now);layout(h);
  scroll(h,1e7);const originalScroll=h.explorationScroll;
  let items=act(h,'journal:open');
  assert.equal(h.journalOpen,true);assert.equal(h.explorationScroll,0,'journal opens at its own beginning');
  assert.ok(!items.some(e=>e.action==='explore:collect'),'unfinished journal does not offer reward collection');
  assert.ok(items.some(e=>e.action==='journal:close'),'unfinished journal offers return');
  assert.ok(items.find(e=>e.id==='journal-name-0')?.text.includes(job.events[0].title),'encountered event is recorded');
  const text=items.map(e=>e.text??'').join('\n');
  for(const event of job.events.slice(1))assert.ok(!text.includes(event.title)&&!text.includes(event.detail),'future event is not disclosed');
  assertReachable(h,'journal-pending-title');assertLimits(h);
  const map=h.exploreMap;act(h,'map:3');assert.equal(h.exploreMap,map,'journal blocks interaction with the underlying map');
  act(h,'journal:close');assert.equal(h.explorationScroll,originalScroll,'return restores the map scroll');

  // Finish while the journal is open, so its content and fixed controls must update in place.
  act(h,'journal:open');now=job.endsAt+1;h.tick(now);items=layout(h);
  assert.equal(items.filter(e=>/^journal-name-\d+$/.test(e.id)).length,7,'all completed encounters are recorded');
  assert.ok(items.some(e=>e.action==='journal:close')&&items.some(e=>e.action==='explore:collect'),'completed journal offers return and collection separately');
  assert.ok(h.canScrollExploration(),'seven encounters have independent journal scrolling');
  for(const kind of ['name','detail'])assertReachable(h,'journal-'+kind+'-6');
  items=scroll(h,1e7);assert.ok(fullyVisible(items.find(e=>e.id==='journal-finished')),'last journal line is readable above the fixed footer');
  for(const action of ['journal:close','explore:collect']){
   const button=items.find(e=>e.action===action);
   assert.ok(fullyVisible(button));assert.equal(h.canScrollExploration(rect(button).y+rect(button).h/2),false,action+' remains outside the scroll gesture area');
  }
  act(h,'journal:close');assert.equal(h.explorationScroll,originalScroll,'completed journal also restores map scroll');
  act(h,'journal:open');scroll(h,1e7);
  const balance=h.alchemy.state.stones;
  act(h,'explore:collect');assert.equal(h.journalOpen,false);assert.equal(h.adventure.state.expedition,null);
  assert.ok(h.receipt?.exploration,'journal collection reaches the return receipt');
  assert.equal(h.alchemy.state.stones-balance,h.receipt.exploration.stones,'receipt matches the credited reward');
  const claimed=h.alchemy.state.stones;act(h,'explore:collect');assert.equal(h.alchemy.state.stones,claimed,'collection cannot be repeated');
 }
 // A failed durable write must leave the journey claimable and explain the failure on the journal itself.
 const saved=new Map(),writeError='存档空间不足，请稍后重试';let failWrite=false;
 const failure=new HomeController(1624,185,65,{getItem:k=>saved.get(k)??null,setItem:(k,v)=>{if(failWrite)throw Error(writeError);saved.set(k,v);}});
 failure.screen='exploration';failure.adventure.state.squad=['d1'];
 act(failure,'explore:start');now=failure.adventure.state.expedition.endsAt+1;failure.tick(now);layout(failure);
 scroll(failure,1e7);const beforeJournalScroll=failure.explorationScroll;
 act(failure,'journal:open');scroll(failure,1e7);
 const beforeFailure=structuredClone({job:failure.adventure.state.expedition,alchemy:failure.alchemy.state,training:failure.adventure.state.training,artifacts:failure.adventure.state.artifacts});
 failWrite=true;
 const failedItems=act(failure,'explore:collect');
 assert.equal(failure.journalOpen,true,'failed collection leaves the journal open');
 assert.deepEqual(failure.adventure.state.expedition,beforeFailure.job,'failed collection preserves the completed expedition');
 assert.deepEqual(failure.alchemy.state,beforeFailure.alchemy,'failed collection leaves all resource balances unchanged');
 assert.deepEqual(failure.adventure.state.training,beforeFailure.training,'failed collection leaves cultivation unchanged');
 assert.deepEqual(failure.adventure.state.artifacts,beforeFailure.artifacts,'failed collection leaves artifact rewards unclaimed');
 assert.equal(failure.receipt,null,'failed collection does not create a success receipt');
 assert.ok(failedItems.some(e=>e.id==='toast-panel'),'journal renders the failure toast panel');
 assert.equal(failedItems.find(e=>e.id==='toast-text')?.text,writeError,'journal renders the storage failure message');
 assert.ok(failedItems.some(e=>e.action==='journal:close'),'return remains available after a failed claim');
 act(failure,'journal:close');assert.equal(failure.journalOpen,false);assert.equal(failure.explorationScroll,beforeJournalScroll,'failed claim does not disrupt return to the map');
 console.log('PASS exploration layout regression: 1200/1334/1624/1800; first-screen route cards, selected summary, compact disciple and departure; single-route detail and modal isolation; safe hits; journal privacy, final entry, return position, single collection and visible storage-failure feedback with atomic rollback.');
}finally{Date.now=originalNow;}
