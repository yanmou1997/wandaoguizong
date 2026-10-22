import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const result=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController';export * from './assets/scripts/progression/RealmData';export * from './assets/scripts/rogue/DungeonConfig';`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const {HomeController,cultivationFromLevel,realmName,DUNGEONS,DUNGEON_IDS}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const realNow=Date.now;let now=realNow();
const fresh=(height=1624,top=185,bottom=65,storage)=>new HomeController(height,top,bottom,storage??(()=>{const data=new Map();return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};})());
const act=(game,action)=>{now+=1500;game.tick(now);game.activate(action);now+=1500;game.tick(now);};
const get=(game,id)=>{const item=game.layout().find(e=>e.id===id);assert.ok(item,`missing ${id}`);return item;};
const use=(game,id)=>{const item=get(game,id);assert.ok(item.action&&item.action!=='blocked',`${id} must remain interactive`);act(game,item.action);};
const end=e=>e.y+e.h;
const contains=(outer,inner)=>inner.x>=outer.x-.1&&inner.y>=outer.y-.1&&inner.x+inner.w<=outer.x+outer.w+.1&&end(inner)<=end(outer)+.1;
const overlaps=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(end(a),end(b))-Math.max(a.y,b.y));
const caption=(game,id)=>get(game,id).text.replace(/\s/g,'');
const brushGlyphs=new Set([...readFileSync('assets/gameplay-art/home/fonts/qingyun-brush.fnt','utf8').matchAll(/^char id=(\d+) /gm)].map(match=>Number(match[1])));
const readableBrush=game=>{for(const item of game.layout().filter(e=>e.kind==='text'&&e.font==='brush'))for(const character of item.text)if(!/\s/.test(character))assert.ok(brushGlyphs.has(character.codePointAt(0)),`${item.id}: bitmap font is missing ${character}`);};
function selectedText(game,id){
 const config=DUNGEONS[id];
 const duration=config.duration%60?`${Math.floor(config.duration/60)}分${config.duration%60}秒`:`${config.duration/60}分钟`;
 assert.equal(game.rogue.selectedDungeon,id);
 assert.equal(get(game,'rogue-title').text,id==='golden_core'?'落霞洞天·赤霄玄龙':id==='foundation'?'黑风山谷·断云风寨':config.name);
 assert.equal(caption(game,'rogue-subtitle'),`${duration}挑战·单弟子出战`);
 assert.equal(caption(game,'rogue-enter-label'),`进入${config.name}`);
 assert.equal(caption(game,'dungeon-duration-'+id),`${duration}·已选中`);
 assert.equal(game.layout().filter(e=>/^dungeon-duration-/.test(e.id)&&e.text?.includes('已选中')).length,1,'only one realm is selected');
 readableBrush(game);
}
function liveDisciple(game,id){
 const disciple=game.disciples.find(id),snapshot=game.rogue.store.snapshot(id);
 assert.equal(game.rogue.selected,id);
 assert.equal(get(game,'rogue-name').text,disciple.name);
 assert.equal(caption(game,'rogue-realm-label'),`${realmName(game.adventure.cultivation(id))}·${disciple.path}`);
 assert.equal(get(game,'rogue-prep-portrait').image,disciple.appearanceId);
 assert.equal(get(game,'rogue-stat-value-health').text,String(snapshot.maxHp));
 assert.equal(get(game,'rogue-stat-value-attack').text,String(snapshot.attack));
}

try{
 Date.now=()=>now;
 // The short phone is tested with the same substantial safe areas as taller devices.
 for(const height of [1200,1334,1624,1800]){
  const game=fresh(height);act(game,'nav:dungeon');
  game.adventure.state.training.d2=cultivationFromLevel(4);use(game,'rogue-select');act(game,'rogue:select:d2');
  const elements=game.layout(),viewport={x:0,y:0,w:750,h:height-game.bottom};
  assert.equal(new Set(elements.map(e=>e.id)).size,elements.length,`${height}: duplicate draw ids`);
  const scene=get(game,'module-scene-bg');
  assert.deepEqual({kind:scene.kind,image:scene.image,x:scene.x,y:scene.y,w:scene.w,h:scene.h},{kind:'image',image:'trialScene',x:0,y:0,w:750,h:height});
  assert.ok(!elements.some(e=>/^module-(resources|stone|herb)/.test(e.id)),`${height}: unwanted resource header`);
  assert.ok(!elements.some(e=>/^(nav-|compact-top|rogue-portrait-frame|rogue-dungeons$)/.test(e.id)),`${height}: obsolete navigation or card panel`);
  const portrait=get(game,'rogue-prep-portrait');
  assert.equal(portrait.clip,true);assert.equal(portrait.clipShape,'ellipse');
  assert.ok(portrait.w<=150&&portrait.h<=150&&portrait.w>0&&portrait.h>0,`${height}: portrait must remain compact`);
  assert.ok(Math.abs(portrait.w-portrait.h)<1,`${height}: portrait must not stretch with viewport height`);
  const plaque=get(game,'rogue-disciple-plaque');
  for(const id of ['rogue-prep-portrait','rogue-name','rogue-realm-label','rogue-stat-value-health','rogue-stat-value-attack','rogue-select','artifact-slot'])assert.ok(contains(plaque,get(game,id)),`${height}: ${id} must remain part of the disciple plaque`);
  for(const id of ['rogue-title','rogue-subtitle','rogue-prep-portrait','rogue-name','rogue-realm-label','rogue-stat-value-health','rogue-stat-value-attack','rogue-select','artifact-slot','rogue-enter'])assert.ok(contains(viewport,get(game,id)),`${height}: ${id} leaves usable viewport`);
  assert.ok(end(get(game,'rogue-title'))<=get(game,'rogue-subtitle').y+1,`${height}: title overlaps challenge subtitle`);
  const cards=DUNGEON_IDS.slice(0,4).map(id=>get(game,'dungeon-card-'+id));
  for(const [index,id] of DUNGEON_IDS.slice(0,4).entries()){
   assert.ok(contains(viewport,cards[index]),`${height}: ${id} card clipped`);
   assert.ok(contains(viewport,get(game,'dungeon-name-'+id)),`${height}: ${id} name clipped`);
   assert.ok(contains(viewport,get(game,'dungeon-duration-'+id)),`${height}: ${id} status clipped`);
  }
  for(let i=0;i<cards.length;i++)for(let j=i+1;j<cards.length;j++)assert.equal(overlaps(cards[i],cards[j]),0,`${height}: cards overlap`);
  assert.ok(get(game,'rogue-enter').y>=Math.max(...cards.map(end)),`${height}: enter button covers realm cards`);
  const actions=elements.filter(e=>e.action&&e.action!=='blocked');
  for(const action of actions)assert.ok(contains(viewport,action.hit??action),`${height}: ${action.id} touch area clipped`);
  for(let i=0;i<actions.length;i++)for(let j=i+1;j<actions.length;j++)assert.equal(overlaps(actions[i].hit??actions[i],actions[j].hit??actions[j]),0,`${height}: ${actions[i].id}/${actions[j].id} touch areas overlap`);
  for(let start=1;start<=DUNGEON_IDS.length-4;start++){
   act(game,'rogue:scroll:1');
   assert.deepEqual(game.layout().filter(e=>e.id.startsWith('dungeon-card-')).map(e=>e.id),DUNGEON_IDS.slice(start,start+4).map(id=>'dungeon-card-'+id),`${height}: carousel window ${start}`);
  }
  for(let start=DUNGEON_IDS.length-4;start>0;start--)act(game,'rogue:scroll:-1');
  selectedText(game,'qi_refining');liveDisciple(game,'d2');
  use(game,'dungeon-card-foundation');selectedText(game,'foundation');
  assert.equal(caption(game,'dungeon-duration-qi_refining'),'3分钟·可挑战');
  use(game,'module-back');assert.equal(game.screen,'home');act(game,'nav:dungeon');selectedText(game,'foundation');
 }

 const game=fresh();act(game,'nav:dungeon');selectedText(game,'qi_refining');liveDisciple(game,'d1');
 for(const id of ['foundation','golden_core','nascent_soul']){
  assert.equal(get(game,'dungeon-card-'+id).action,undefined,'locked realm has no click target');
  act(game,'rogue:dungeon:'+id);selectedText(game,'qi_refining');
 }
 assert.equal(get(game,'dungeon-duration-golden_core').text,'需金丹境界');
 assert.equal(game.rogue.store.start('d1',[],'golden_core').result.ok,false,'direct start must retain the realm gate');
 assert.equal(game.rogue.store.state.pending,null);

 const moon=fresh();act(moon,'nav:dungeon');
 assert.equal(get(moon,'dungeon-duration-nascent_soul').text,'需元婴境界');
 assert.equal(moon.rogue.store.start('d1',[],'nascent_soul').result.ok,false);
 moon.adventure.state.training.d1=cultivationFromLevel(10);
 use(moon,'dungeon-card-nascent_soul');selectedText(moon,'nascent_soul');
 assert.equal(get(moon,'dungeon-scene-nascent_soul').image,'moonForest');
 use(moon,'rogue-enter');assert.equal(moon.rogue.run.dungeonId,'nascent_soul');
 const crystals=moon.alchemy.state.materials.spirit_crystal;
 const settled=moon.rogue.store.settle(true,30,[],moon.rogue.run.id);
 assert.equal(settled.ok,true);assert.equal(moon.alchemy.state.materials.spirit_crystal,crystals+12);
 assert.equal(moon.rogue.store.state.clearedDungeons.nascent_soul,1);
 assert.equal(moon.rogue.store.settle(true,30,[],moon.rogue.run.id).ok,false);
 const reloaded=fresh(1624,185,65,moon.adventure.world);
 assert.equal(reloaded.rogue.store.state.clearedDungeons.nascent_soul,1);
 assert.equal(reloaded.alchemy.state.materials.spirit_crystal,crystals+12);

 game.adventure.state.training.d2=cultivationFromLevel(7);
 use(game,'rogue-select');assert.equal(game.rogue.menu,'disciples');assert.equal(get(game,'module-back').action,'rogue:back');
 use(game,'solo-d2');assert.equal(game.rogue.menu,'setup');liveDisciple(game,'d2');
 use(game,'dungeon-card-golden_core');selectedText(game,'golden_core');
 use(game,'rogue-select');use(game,'solo-d1');liveDisciple(game,'d1');selectedText(game,'qi_refining');
 assert.equal(get(game,'dungeon-card-golden_core').action,undefined,'changing disciple recalculates locked state');
 const originalBusy=game.adventure.busy;
 game.adventure.busy=id=>id==='d2'||originalBusy.call(game.adventure,id);
 use(game,'rogue-select');use(game,'solo-d2');assert.equal(game.rogue.selected,'d1');assert.equal(game.rogue.menu,'disciples','busy disciple stays in picker');
 game.adventure.busy=originalBusy;use(game,'module-back');assert.equal(game.rogue.menu,'setup');
 use(game,'artifact-slot');assert.equal(game.rogue.menu,'artifacts');use(game,'module-back');assert.equal(game.rogue.menu,'setup');

 use(game,'rogue-select');use(game,'solo-d2');use(game,'dungeon-card-foundation');
 game.alchemy.state.inventory.heal.凡品=2;game.rogue.carry=[{id:'heal',quality:'凡品',count:2}];
 use(game,'rogue-enter');
 assert.equal(game.rogue.run.dungeonId,'foundation');assert.equal(game.rogue.run.snapshot.discipleId,'d2');
 assert.equal(game.rogue.store.state.pending.dungeonId,'foundation');assert.equal(game.alchemy.state.inventory.heal.凡品,0);
 assert.ok(!game.layout().some(e=>e.id==='module-scene-bg'),'combat owns its scene after entering');
 const resumed=fresh(1624,185,65,game.adventure.world);act(resumed,'nav:dungeon');
 assert.equal(resumed.rogue.run,null);assert.equal(get(resumed,'rogue-enter').action,'rogue:recover');
 assert.equal(get(resumed,'rogue-enter-label').text,'处理未结算秘境');
 readableBrush(resumed);
 use(resumed,'rogue-enter');assert.ok(resumed.rogue.store.state.pending,'first recovery click only confirms');
 use(resumed,'rogue-enter');assert.equal(resumed.rogue.store.state.pending,null);assert.equal(resumed.alchemy.state.inventory.heal.凡品,2,'unused pills returned once');
 assert.equal(get(resumed,'rogue-enter').action,'rogue:start');
 const afterRecovery=fresh(1624,185,65,resumed.adventure.world);assert.equal(afterRecovery.rogue.store.state.pending,null,'recovery persists');assert.equal(afterRecovery.alchemy.state.inventory.heal.凡品,2);
 console.log('PASS scenic trial: four safe-area layouts, compact portrait and separate touch targets, live stats, realm/CTA sync, locked realm guards, disciple reset/busy guard, artifact/back navigation, real combat entry and persisted recovery.');
}finally{Date.now=realNow;}
