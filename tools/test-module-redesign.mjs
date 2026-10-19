import assert from 'node:assert/strict';
import {build} from 'esbuild';

const result=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController';export * from './assets/scripts/progression/RealmData';`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const {HomeController,cultivationFromLevel}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const realNow=Date.now;let now=realNow();
const fresh=(height=1623,top=185,bottom=65)=>{
 const memory=new Map(),storage={getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,value)};
 return new HomeController(height,top,bottom,storage);
};
const act=(game,action)=>{now+=1200;game.tick(now);game.activate(action);now+=1200;game.tick(now);};
const item=(game,id)=>{const element=game.layout().find(e=>e.id===id);assert.ok(element,`missing ${id}`);return element;};
const use=(game,id)=>{let element=item(game,id);if(element.scrollContent&&!element.action){game.scrollExploration(element.y-element.clipArea.y-80);element=item(game,id);}assert.ok(element.action&&element.action!=='blocked',`${id} must be usable`);act(game,element.action);};
const contains=(outer,inner)=>inner.x>=outer.x-.1&&inner.y>=outer.y-.1&&inner.x+inner.w<=outer.x+outer.w+.1&&inner.y+inner.h<=outer.y+outer.h+.1;
const shell=(game,expectedBack='nav:home')=>{
 const elements=game.layout();
 const scenicTrial=game.screen==='dungeon'&&game.rogue.menu==='setup'&&!game.rogue.run;
 assert.equal(new Set(elements.map(e=>e.id)).size,elements.length,'page must not duplicate element ids');
 assert.ok(!elements.some(e=>/^(nav-|disciple-nav-|compact-top)/.test(e.id)),'old navigation/header must stay removed');
 const backdrop=item(game,game.screen==='exploration'?'world-map-art':'module-scene-bg');
 if(game.screen==='exploration'){
  assert.equal(backdrop.image,['explorationQingyun','explorationForest','explorationRuins','explorationAbyss'][game.adventure.state.expedition?.map??game.exploreMap]);
  if(game.adventure.state.expedition)assert.equal(backdrop.w/backdrop.h,853/1844,'running journey terrain retains its natural aspect ratio');
  else for(const node of elements.filter(e=>/^explore-node-\d+$/.test(e.id)))assert.ok(contains(backdrop,node),'preparation keeps route nodes inside the adapted terrain');
  assert.ok(backdrop.x<=0&&backdrop.x+backdrop.w>=750,'terrain painting covers the width');
 }else assert.deepEqual({kind:backdrop.kind,image:backdrop.image,x:backdrop.x,y:backdrop.y,w:backdrop.w,h:backdrop.h},{kind:'image',image:scenicTrial?'trialScene':'discipleLandscape',x:0,y:0,w:750,h:game.height},'the landscape must reach every screen edge');
 assert.equal(item(game,'module-back').action,expectedBack);
 if(scenicTrial)assert.ok(!elements.some(e=>/^module-(resources|stone|herb)/.test(e.id)),'trial preparation keeps resources out of the scenic header');
 else{
  assert.equal(item(game,'module-stone').text,(game.screen==='exploration'?'':'灵石 ')+game.alchemy.state.stones);
  assert.equal(item(game,'module-herb').text,(game.screen==='exploration'?'':'灵草 ')+game.alchemy.state.herbs);
 }
 for(const e of elements.filter(e=>e.action&&e.action!=='blocked')){
  const hit=e.hit??e;assert.ok(hit.w>0&&hit.h>0&&hit.x>=0&&hit.x+hit.w<=750.1&&hit.y>=0&&hit.y+hit.h<=game.height-game.bottom+.1,`${game.screen}: ${e.id} leaves the usable viewport`);
 }
 return elements;
};
try{
 Date.now=()=>now;
 // The same page shell and user-requested arrangement survive short and tall phones.
 for(const dimensions of [[1334,56,32],[1623,185,65],[1262,211,0],[1778,185,65]]){
  const game=fresh(...dimensions);
  for(const module of ['alchemy','exploration','dungeon']){
   act(game,'module:'+module);assert.equal(game.screen,module);
   const elements=shell(game);
   if(module==='alchemy'){
    const workbench=item(game,'alchemy-paper');
    const choices=elements.filter(e=>/^alchemy:quantity:|^recipe:|^recipes:/.test(e.action??'')||e.id==='alchemist-choose'||e.id==='alchemy-disciple-paper');
    assert.ok(choices.some(e=>e.action==='alchemy:quantity:plus'));
    assert.ok(choices.some(e=>e.action==='recipe:qi'));
    assert.ok(choices.some(e=>e.action==='alchemist:choose'));
    for(const choice of choices)assert.ok(contains(workbench,choice),`alchemy choice ${choice.id} must stay in the shared workbench`);
   }
   if(module==='dungeon'){
    const stats=game.rogue.store.snapshot(game.rogue.selected);
    assert.deepEqual(elements.filter(e=>e.id.startsWith('rogue-stat-label-')).map(e=>e.text).sort(),['攻击','生命']);
    assert.equal(item(game,'rogue-stat-value-health').text,String(stats.maxHp));
    assert.equal(item(game,'rogue-stat-value-attack').text,String(stats.attack));
    assert.ok(!elements.some(e=>/防御|移速/.test(e.text??'')),'preparation shows only the requested combat attributes');
    assert.ok(!elements.some(e=>/rogue-(bag|growth)/.test(e.id)||['rogue:menu:pills','rogue:menu:grow'].includes(e.action)),'removed pill choices must not leave invisible targets');
   }
   use(game,'module-back');assert.equal(game.screen,'home');
  }
 }

 // Workbench controls still change the real recipe, batch and responsible disciple.
 const alchemy=fresh();act(alchemy,'nav:alchemy');use(alchemy,'alchemy-quantity-plus');assert.equal(alchemy.alchemyQuantity,2);
 use(alchemy,'recipe-break');assert.equal(alchemy.recipeId,'break');use(alchemy,'recipe-qi');assert.equal(alchemy.recipeId,'qi');use(alchemy,'alchemy-quantity-plus');
 use(alchemy,'alchemist-choose');assert.equal(alchemy.picker.kind,'alchemist');act(alchemy,'pick:d2');assert.equal(alchemy.alchemistId,'d2');
 use(alchemy,'alchemy-main');assert.ok(alchemy.modal?.alchemyConfirm);act(alchemy,'alchemy-confirm');
 assert.equal(alchemy.alchemy.state.job.quantity,2);assert.equal(alchemy.alchemy.state.job.discipleId,'d2');
 assert.equal(item(alchemy,'alchemy-quantity-plus').action,'blocked');assert.equal(item(alchemy,'alchemist-choose').action,'blocked');
 shell(alchemy);use(alchemy,'module-back');assert.equal(alchemy.screen,'home');

 // A cultivation detour turns the single primary button into two independent actions.
 // Its shine, inset, caption and jewels must shrink with the left return button.
 for(const dimensions of [[1262,211,0],[1623,185,65]])for(const source of ['TRAINING','GROWTH']){
  const returning=fresh(...dimensions);
  for(const quality of Object.keys(returning.alchemy.state.inventory.qi))returning.alchemy.state.inventory.qi[quality]=0;
  if(source==='TRAINING'){
   act(returning,'cultivate:d2');assert.equal(item(returning,'train-pill').action,'training:alchemy');use(returning,'train-pill');
  }else{
   act(returning,'nav:disciple');act(returning,'detail:d2');use(returning,'detail-growth');assert.equal(item(returning,'growth-use').action,'growth:alchemy');use(returning,'growth-use');
  }
  assert.equal(returning.screen,'alchemy');assert.equal(returning.returnContext.discipleId,'d2');assert.equal(returning.returnContext.page,source);
  assert.equal(item(returning,'alchemy-main').action,'alchemy-start','empty inventory keeps the original crafting action');
  returning.alchemy.state.inventory.qi.凡品=1;
  const left=item(returning,'alchemy-main'),right=item(returning,'alchemy-continue');
  assert.equal(left.action,'alchemy:return');assert.equal(right.action,'alchemy-start');
  assert.ok(left.x+left.w<right.x,'return and continue controls must be visually separate');
  const leftHit=left.hit??left,rightHit=right.hit??right;
  assert.ok(leftHit.x+leftHit.w<=rightHit.x+.1,'return and continue touch regions must not overlap');
  const decorations=returning.layout().filter(e=>e.id.startsWith('alchemy-main-'));
  assert.ok(decorations.length>=4,'the complete decorated button must be exercised');
  for(const decoration of decorations)assert.ok(contains(left,decoration),`${source}: ${decoration.id} must fit inside the left return button`);
  assert.ok(item(returning,'alchemy-main-label').text.includes(returning.disciples.find('d2').name));
  use(returning,'alchemy-continue');assert.ok(returning.modal?.alchemyConfirm,'continue must open a new crafting confirmation');
  assert.equal(returning.returnContext.discipleId,'d2');act(returning,'close');use(returning,'alchemy-main');
  assert.equal(returning.screen,'disciple');assert.equal(returning.returnContext,null);
  if(source==='TRAINING'){assert.equal(returning.training,true);assert.equal(returning.trainingId,'d2');}
  else {assert.equal(returning.rogue.menu,'grow');assert.equal(returning.rogue.selected,'d2');}
 }

 const exploration=fresh();act(exploration,'nav:exploration');use(exploration,'explore-traveler-choose');assert.equal(exploration.picker.kind,'squad');
 act(exploration,'pick:d2');use(exploration,'route-2');use(exploration,'explore-main');
 assert.deepEqual(exploration.adventure.state.expedition.ids,['d2']);assert.equal(exploration.adventure.state.expedition.route,2);
 shell(exploration);use(exploration,'module-back');assert.equal(exploration.screen,'home');assert.ok(exploration.adventure.state.expedition,'leaving the page must preserve the journey');

 const dungeon=fresh();act(dungeon,'nav:dungeon');use(dungeon,'rogue-select');shell(dungeon,'rogue:back');
 act(dungeon,'rogue:select:d2');assert.equal(dungeon.rogue.selected,'d2');shell(dungeon);
 use(dungeon,'artifact-slot');shell(dungeon,'rogue:back');use(dungeon,'module-back');assert.equal(dungeon.rogue.menu,'setup');
 assert.equal(item(dungeon,'dungeon-card-golden_core').action,undefined,'unqualified disciple must not enter a locked realm');
 dungeon.adventure.state.training.d2=cultivationFromLevel(7);use(dungeon,'dungeon-card-golden_core');assert.equal(dungeon.rogue.selectedDungeon,'golden_core');
 use(dungeon,'rogue-enter');assert.equal(dungeon.rogue.run.dungeonId,'golden_core');assert.ok(dungeon.rogue.store.state.pending);
 dungeon.rogue.run=null;assert.equal(item(dungeon,'rogue-enter').action,'rogue:recover','interrupted challenges must still expose recovery');
 console.log('PASS module redesign: shared full-screen shell across four sizes; grouped alchemy choices and real batch; cultivation detour return/continue button bounds and actions; exploration start; health/attack only, no pill targets, disciple/artifact navigation, realm gates and recovery.');
}finally{Date.now=realNow;}
