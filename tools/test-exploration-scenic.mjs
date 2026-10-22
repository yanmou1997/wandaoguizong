import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController';export * from './assets/scripts/progression/RealmData';export * from './assets/scripts/progression/AdventureData';export * from './assets/scripts/ui/ExplorationResult';`,resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false});
const {HomeController,cultivationFromLevel,MAPS,exploreResultView}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const originalNow=Date.now;let now=originalNow();Date.now=()=>now;
const fresh=(height=1624,top=185,bottom=65)=>{const data=new Map();return new HomeController(height,top,bottom,{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)});};
const act=(h,action)=>{now+=1300;h.tick(now);h.activate(action);now+=1300;h.tick(now);};
const bounds=h=>{const items=h.layout();assert.equal(new Set(items.map(e=>e.id)).size,items.length);for(const e of items){assert.ok([e.x,e.y,e.w,e.h].every(Number.isFinite),e.id);assert.ok(e.w>=0&&e.h>=0,e.id+' dimensions');if(e.action&&e.action!=='blocked'){const b=e.hit??e;assert.ok(b.x>=0&&b.y>=0&&b.x+b.w<=750.1&&b.y+b.h<=h.height-h.bottom+.1,e.id+' usable bounds');}}return items;};
try{
 for(const dims of [[1200,185,65],[1334,56,32],[1624,185,65],[1800,185,65]]){
  const h=fresh(...dims);h.screen='exploration';h.adventure.state.training.d1=cultivationFromLevel(16);h.adventure.state.squad=['d1'];
  const imageKeys=new Set();
  for(let map=0;map<MAPS.length;map++)for(let route=0;route<3;route++){
   act(h,'map:'+map);act(h,'route:'+route);const items=bounds(h);imageKeys.add(items.find(e=>e.id==='world-map-art').image);
   assert.equal(items.find(e=>e.id==='explore-landscape-title')?.text,MAPS[map].name,'preparation title follows the chosen region');
   assert.equal(items.find(e=>e.id==='explore-landscape-subtitle')?.text,MAPS[map].subtitle,'preparation subtitle follows the chosen region');
   assert.equal(items.filter(e=>e.action?.startsWith('map:')).length,4);assert.equal(items.filter(e=>/^route-[0-2]$/.test(e.id)).length,3);assert.equal(h.scrollExploration(9999),false,'preparation remains on one screen');
   assert.equal(items.filter(e=>/^explore-node-\d+$/.test(e.id)).length,[3,5,7][route]);assert.ok(!items.some(e=>e.id.startsWith('explore-node-number')));
  }
  assert.equal(imageKeys.size,MAPS.length);
  act(h,'explore:routes');assert.equal(h.modal.explorationRoute.route,2);assert.equal(h.layout().find(e=>e.id==='modal-route-risk')?.text,'27%');act(h,'explore:route-close');
  act(h,'map:0');act(h,'route:1');act(h,'explore:start');const job=h.adventure.state.expedition;assert.ok(job);
  let items=bounds(h);assert.ok(!items.some(e=>/^map-|^route-/.test(e.id)));assert.ok(items.some(e=>e.id==='explore-clock-value'));assert.ok(items.some(e=>e.action==='journal:open'));
  assert.ok(!items.some(e=>e.action==='explore:collect'));act(h,'journal:open');assert.equal(h.journalOpen,true);act(h,'journal:close');
  const chosen=h.exploreMap;act(h,'map:3');assert.equal(h.exploreMap,chosen);
  now=job.endsAt+1;h.tick(now);assert.ok(bounds(h).some(e=>e.action==='explore:collect'));
  const before={stones:h.alchemy.state.stones,herbs:h.alchemy.state.herbs,materials:{...h.alchemy.state.materials}};
  act(h,'explore:collect');assert.equal(h.adventure.state.expedition,null);const receipt=h.receipt.exploration;
  assert.equal(receipt.stones,h.alchemy.state.stones-before.stones);assert.equal(receipt.herbs,h.alchemy.state.herbs-before.herbs);
  for(const [key,value]of Object.entries(receipt.materials))assert.equal(value,h.alchemy.state.materials[key]-before.materials[key]);
  const claimed=h.alchemy.state.stones;act(h,'explore:collect');assert.equal(h.alchemy.state.stones,claimed);items=bounds(h);
  assert.equal(items.find(e=>e.id==='explore-result-landscape').image,'explorationQingyun');assert.ok(items.some(e=>e.action==='explore:again'));
  act(h,'explore:again');assert.ok(h.adventure.state.expedition);assert.equal(h.adventure.state.expedition.route,1);assert.equal(h.receipt,null);
 }
 const dense={title:'游 历 归 来',subtitle:'test',detail:'',rewards:[],at:now,exploration:{map:3,area:'天渊禁地',route:'险地路线',minutes:3,nodes:7,discipleName:'云衡',stones:1,herbs:2,cultivation:100,materials:{spirit_fruit:1,spirit_ore:2,beast_core:3,spring_essence:4,breakthrough_jade:5},artifacts:['白','绿','蓝','紫','金','红','白'].map((quality,i)=>({id:i===6?'sword_qingming_sword_box':'sword_zhaxian_token',quality})),notes:['境界阶段：练气初期 → 练气后期','破境机缘：感悟 +5%','瓶颈待吸收 +100','气运之子 · 游历资源收获加倍']}};
 for(const height of [1200,1334,1624,1800]){const layout=exploreResultView(dense,height,'disciplePortrait1',185,65),hero=layout.find(e=>e.id==='explore-result-disciple'),notes=layout.find(e=>e.id==='explore-result-detail');assert.equal(hero.image,'explorePortrait1');assert.equal(hero.h,555,'short screens retain the same character scale');assert.equal(layout.filter(e=>e.id.startsWith('explore-result-loot-value-')).length,13,'all currency, materials and non-featured artifacts remain on the scroll');for(const v of layout.filter(e=>e.id.startsWith('explore-result-loot-value-')))assert.ok(v.y+v.h<notes.y,height+': dense loot remains above notes');const h=fresh(height);h.screen='exploration';h.receipt=dense;h.modal={title:'游历归来',body:''};bounds(h);assert.ok(h.canScrollExploration());h.scrollExploration(9999);const last=bounds(h);assert.ok(last.find(e=>e.id==='explore-result-detail').y>=h.top);assert.ok(last.some(e=>e.action==='explore:again'));}
 const curtailed=fresh();curtailed.screen='exploration';curtailed.adventure.state.squad=['d1'];act(curtailed,'route:2');act(curtailed,'explore:start');const trip=curtailed.adventure.state.expedition;trip.events=trip.events.slice(0,2);trip.events[1].dangerFailure=true;now=trip.events[1].at+1000;curtailed.tick(now);assert.match(curtailed.layout().find(e=>e.id==='explore-event-body').text,/前路已封/);
 console.log('PASS scenic exploration: 8 distinct maps × 3 routes × 4 sizes; single timer; journey locking and journal; real receipt amounts; duplicate claim prevention; same-route restart.');
}finally{Date.now=originalNow;}
