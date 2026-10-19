import assert from 'node:assert/strict';
import fs from 'node:fs';

/** Exercise the same touch gestures in Canvas preview and the actual Cocos build. */
export async function reviewExploration(page,{folder,cocos=false,boot}){
 fs.mkdirSync(folder,{recursive:true});
 const cdp=await page.context().newCDPSession(page);
 const snapshot=()=>page.evaluate(()=>{const h=window.reviewHome;return {map:h.exploreMap,route:h.adventure.state.expedition?.route??h.adventure.exploreRoute,scroll:h.explorationScroll,bounds:h.explorationScrollBounds,e:h.layout(),height:h.height,bottom:h.bottom};});
 const shot=name=>page.screenshot({path:`${folder}/${name}.png`});
 const point=async(x,y)=>page.evaluate(({x,y})=>{const r=document.querySelector('canvas').getBoundingClientRect();return {x:r.x+x/750*r.width,y:r.y+y/window.reviewHome.height*r.height};},{x,y});
 const drag=async(x,y,dy)=>{
  const from=await point(x,y),to=await point(x,y+dy);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...from,id:0,radiusX:2,radiusY:2}]});
  for(let i=1;i<=8;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:from.x+(to.x-from.x)*i/8,y:from.y+(to.y-from.y)*i/8,id:0,radiusX:2,radiusY:2}]});await page.waitForTimeout(22);}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(350);
 };
 const scrollTo=async(end)=>{
  for(let i=0;i<14;i++){const s=await snapshot(),b=s.bounds,target=end?b.max:0;if(Math.abs(s.scroll-target)<2)return;const span=Math.min(450,(b.bottom-b.top)*.6),start=end?b.bottom-45:b.top+45;await drag(375,start,end?-span:span);}
  const s=await snapshot();assert.ok(Math.abs(s.scroll-(end?s.bounds.max:0))<2,'touch reaches scroll boundary');
 };
 const touchAction=async(action,wait=500)=>{
  let item;
  for(let pass=0;pass<3&&!item;pass++){
   for(let step=0;step<12;step++){
    const s=await snapshot();item=s.e.find(e=>e.action===action&&!e.disabled&&(!e.clipArea||(e.hit??e).h>=35));
    if(item)break;
    if(!s.bounds?.max)break;
    const old=s.scroll,b=s.bounds,span=Math.min(450,(b.bottom-b.top)*.6);
    await drag(375,pass===1?b.top+45:b.bottom-45,pass===1?span:-span);
    if((await snapshot()).scroll===old)break;
   }
  }
  assert.ok(item,`visible touch action ${action}`);const hit=item.hit??item,p=await point(hit.x+hit.w/2,hit.y+hit.h/2);
  await page.touchscreen.tap(p.x,p.y);await page.waitForTimeout(wait);
 };
 const checkHits=async()=>{
  const s=await snapshot();for(const e of s.e.filter(e=>e.action&&e.clipArea)){const r=e.hit??e,c=e.clipArea;assert.ok(r.x>=c.x-.01&&r.y>=c.y-.01&&r.x+r.w<=c.x+c.w+.01&&r.y+r.h<=c.y+c.h+.01,`clipped hit ${e.id}`);}
  if(cocos)assert.equal(await page.evaluate(()=>{const visit=n=>n?.children.flatMap(child=>[child,...visit(child)])??[];return visit(reviewApp.content).filter(n=>n.name.startsWith('ExploreClipArea-')).length;}),s.e.some(e=>e.clipArea)?1:0,'scrollable content shares one body mask');
 };
 const checkPreparation=async()=>{
  const s=await snapshot(),item=id=>s.e.find(e=>e.id===id),selected=item('route-art-'+s.route);
  assert.equal(s.bounds.max,0,'preparation stays on one screen');
  assert.ok(item('module-resources')?.fill,'resource labels have a contrasting landscape backing');
  for(const [key,label]of [['stone','灵石'],['herb','灵草'],['crystal','淬灵晶']]){
   assert.equal(item(`module-${key}-label`)?.text,label);
   assert.equal(item('module-'+key)?.color,'#FFF3D6','resource value remains light on the jade bar');
  }
  assert.ok(item('explore-landscape-title')?.text&&item('explore-landscape-subtitle')?.text,'regional heading and subtitle are visible');
  assert.ok(!item('route-selected-paper'),'jade selection is not hidden by paper');
  for(let route=0;route<3;route++){
   assert.equal(item('route-time-'+route)?.text,`${route+1}分 · ${[3,5,7][route]}处`,'all route durations and encounter counts are visible');
   const art=item('route-art-'+route),name=item('route-name-'+route);
   if(route===s.route)assert.equal(name.color,'#FFF0BD','selected route has pale gold lettering');
   else{
    assert.notDeepEqual(art.crop,selected.crop,'unselected route keeps its ivory face');
    assert.ok(selected.w>art.w&&selected.h>art.h&&selected.y<art.y,'selected route is larger and raised');
    assert.notEqual(name.color,item('route-name-'+s.route).color,'each unselected option is distinct from the selection');
   }
  }
 };
 const resize=async(width,height)=>{await page.setViewportSize({width,height});await page.waitForTimeout(350);if(cocos)await page.evaluate(()=>{reviewHome.top=185;reviewHome.bottom=65;reviewHome.onChange();});await page.waitForTimeout(250);};
 await boot();
 await page.evaluate(()=>{const a=reviewHome.adventure;a.random=()=>.99;a.run(()=>{a.state.training.d1={majorRealm:'spirit_transformation',stage:'late',cultivationExp:13200,cultivationExpRequired:13200,cultivationOverflow:0,breakthroughInsightBonus:0};a.state.squad=[];return 'runtime-review';});reviewHome.onChange();});
 await page.waitForTimeout(600);
 for(let map=0;map<4;map++){
  await scrollTo(false);await touchAction('map:'+map,850);const s=await snapshot();assert.equal(s.map,map);assert.equal(s.e.find(e=>e.id==='world-map-art')?.image,['explorationQingyun','explorationForest','explorationRuins','explorationAbyss'][map]);await shot('region-'+map);await checkHits();
 }
 await scrollTo(false);await touchAction('map:0');
 for(let route=0;route<3;route++){if((await snapshot()).route!==route)await touchAction('route:'+route);const s=await snapshot();assert.equal(s.e.filter(e=>/^explore-node-\d+$/.test(e.id)).length,[3,5,7][route]);await checkPreparation();await shot('route-'+route);}
 await touchAction('squad:0');await touchAction('pick:d1');await scrollTo(false);await shot('before');
 await touchAction('explore:route-detail');assert.equal(await page.evaluate(()=>reviewHome.modal.explorationRoute.route),2);await shot('before-details');await touchAction('explore:route-confirm');
 await resize(375,600);await scrollTo(false);await shot('before-short');await checkHits();
 const short=await snapshot();assert.equal(short.bounds.max,0,'short-screen preparation fits without scrolling');
 await checkPreparation();
 for(const id of ['route-0','route-1','route-2','route-time-0','route-time-1','route-time-2','explore-selected-name','explore-selected-risk','explore-selected-reward','explore-selected-rare','explore-traveler-portrait','explore-traveler-name','explore-traveler-stats','explore-traveler-choose','explore-main']){
  const e=short.e.find(item=>item.id===id);assert.ok(e&&e.y>=0&&e.y+e.h<=short.height-short.bottom+.1,`short first-screen content ${id}`);
  if(e.clipArea)assert.ok(e.y>=e.clipArea.y-.1&&e.y+e.h<=e.clipArea.y+e.clipArea.h+.1,`short content is not clipped ${id}`);
 }
 const selectedMap=short.map,tab=short.e.find(e=>e.action==='map:1'),r=tab.hit??tab;await drag(r.x+r.w/2,r.y+r.h/2,-130);
 assert.equal((await snapshot()).map,selectedMap,'drag over tab cannot select another map');
 assert.equal((await snapshot()).scroll,0,'preparation remains fixed after a drag');
 const routeControls=e=>e.filter(item=>/^route-[0-2]$/.test(item.id)).map(({id,x,y,w,h})=>({id,x,y,w,h}));
 assert.deepEqual(routeControls((await snapshot()).e),routeControls(short.e),'drag cannot move selected or unselected route controls');
 await touchAction('explore:route-detail');await shot('before-short-details');
 assert.equal(await page.evaluate(()=>reviewHome.modal.explorationRoute.route),2);await touchAction('explore:route-close');
 await touchAction('squad:0');assert.ok(await page.evaluate(()=>reviewHome.picker));await touchAction('picker:close');
 assert.equal(await page.evaluate(()=>reviewHome.adventure.state.expedition),null,'viewing details and changing disciple never starts a journey');
 await checkHits();
 await resize(390,844);await touchAction('explore:start',1000);
 assert.ok(await page.evaluate(()=>reviewHome.adventure.state.expedition));assert.ok(!(await snapshot()).e.some(e=>e.action?.startsWith('map:')||e.action?.startsWith('route:')),'running expedition locks map and route');
 await page.evaluate(()=>{const h=reviewHome,a=h.adventure;a.run(()=>{const j=a.state.expedition,shift=65000-(Date.now()-j.startedAt);j.startedAt-=shift;j.endsAt-=shift;for(const e of j.events)e.at-=shift;return 'runtime-review';});h.tick(Date.now());h.onChange();});await page.waitForTimeout(350);await scrollTo(false);await shot('active');await scrollTo(true);await shot('active-letter');
 assert.ok(!(await snapshot()).e.some(e=>e.id.startsWith('explore-disciple-')&&(e.motion||e.journey)),'disciple marker remains static');
 if(cocos)assert.ok(await page.evaluate(()=>!reviewApp.animated.some(a=>a.item.id==='explore-disciple-marker')),'static traveller is not registered for animation');
 const mapScroll=(await snapshot()).scroll;
 await touchAction('journal:open');assert.equal(await page.evaluate(()=>reviewHome.journalOpen),true);await shot('journal-active');await scrollTo(true);await shot('journal-active-end');
 if(!cocos){const end=await snapshot();if(end.bounds.max){await page.mouse.move(185,320);await page.mouse.wheel(0,-280);await page.waitForTimeout(250);assert.ok((await snapshot()).scroll<end.bounds.max,'mouse wheel scrolls the journal');}}
 await touchAction('journal:close');
 assert.equal((await snapshot()).scroll,mapScroll,'closing the journal restores the map scroll');
 const saved=await page.evaluate(()=>reviewHome.adventure.state.expedition.startedAt);await page.reload();await boot(true);assert.equal(await page.evaluate(()=>reviewHome.adventure.state.expedition.startedAt),saved,'persisted expedition survives reload');
 const finish=async()=>{await page.evaluate(()=>{const h=reviewHome,a=h.adventure;a.run(()=>{const j=a.state.expedition,shift=j.endsAt-Date.now()+1000;j.startedAt-=shift;j.endsAt-=shift;for(const e of j.events)e.at-=shift;j.events[0].artifact={id:'sword_zhaxian_token',quality:'紫'};return 'runtime-review';});h.tick(Date.now());h.onChange();});await page.waitForTimeout(350);};
 await finish();await scrollTo(false);await shot('ready');
 await touchAction('journal:open');await shot('journal-complete');await resize(375,600);await scrollTo(true);await shot('journal-complete-short-end');await checkHits();await touchAction('journal:close');await resize(390,844);
 await touchAction('explore:collect',650);assert.ok(await page.evaluate(()=>reviewHome.receipt?.exploration));await shot('result');await scrollTo(true);await shot('result-rewards');await checkHits();
 const balance=await page.evaluate(()=>reviewHome.alchemy.state.stones);await page.evaluate(()=>reviewHome.activate('explore:collect'));assert.equal(await page.evaluate(()=>reviewHome.alchemy.state.stones),balance,'reward cannot be claimed twice');
 await resize(375,600);await scrollTo(false);await shot('result-short');await scrollTo(true);await shot('result-short-rewards');await checkHits();
 await touchAction('explore:again',1000);assert.equal(await page.evaluate(()=>reviewHome.adventure.state.expedition.route),2);assert.equal(await page.evaluate(()=>reviewHome.adventure.state.expedition.map),0,'repeat preserves selected journey');
 await finish();await touchAction('explore:collect');await touchAction('explore:adjust');assert.equal(await page.evaluate(()=>reviewHome.adventure.state.expedition),null);assert.equal(await page.evaluate(()=>reviewHome.receipt),null);assert.ok((await snapshot()).e.some(e=>e.action?.startsWith('map:')),'adjust returns to planning');
 return 'four backgrounds; three routes; one-screen planning and route detail on tall/short phones; safe touch targets; scrollable journal and rewards; journey, persistence, single claim, repeat and adjust';
}
