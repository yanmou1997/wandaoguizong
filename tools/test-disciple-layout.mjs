import {seedDungeonClears} from './breakthrough-fixture.mjs';
import {build} from 'esbuild';
import assert from 'node:assert/strict';

// Geometry is checked on the shared render model, so this covers both preview
// and Cocos without launching a browser or asserting individual pixel offsets.
const bundle=await build({stdin:{contents:`
export * from './assets/scripts/disciple/PrototypeDisciple';
export * from './assets/scripts/disciple/DiscipleData';
export * from './assets/scripts/disciple/DiscipleView';
export * from './assets/scripts/progression/RealmData';
export * from './assets/scripts/progression/FormalTraining';
export * from './assets/scripts/progression/AdventureView';
export * from './assets/scripts/home/HomeController';
`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const disk=()=>{const values=new Map();return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};};
const get=(items,id)=>{const item=items.find(value=>value.id===id);assert.ok(item,`missing ${id}`);return item;};
const end=item=>item.y+item.h;
const epsilon=.01;
function contained(outer,inner,label=inner.id){
 assert.ok(inner.x>=outer.x-epsilon&&inner.y>=outer.y-epsilon&&inner.x+inner.w<=outer.x+outer.w+epsilon&&end(inner)<=end(outer)+epsilon,`${label} escapes ${outer.id}`);
}
function before(upper,lower){assert.ok(end(upper)<=lower.y+epsilon,`${upper.id} overlaps ${lower.id}`);}
function separate(left,right){
 assert.ok(left.x+left.w<=right.x+epsilon||right.x+right.w<=left.x+epsilon||end(left)<=right.y+epsilon||end(right)<=left.y+epsilon,`${left.id} overlaps ${right.id}`);
}
function geometry(label,items,height,contentBottom=height){
 assert.ok(!items.some(item=>/^(nav-|disciple-nav-)/.test(item.id)),`${label}: bottom navigation returned`);
 const ids=new Set();
 for(const item of items){
  assert.ok(!ids.has(item.id),`${label}: duplicate ${item.id}`);ids.add(item.id);
  for(const key of ['x','y','w','h'])assert.ok(Number.isFinite(item[key])&&item[key]>=0,`${label}: ${item.id}.${key}=${item[key]}`);
  assert.ok(item.x+item.w<=750+epsilon,`${label}: ${item.id} exceeds width`);
  assert.ok(end(item)<=height+epsilon,`${label}: ${item.id} exceeds height`);
  if(item.kind==='text'&&item.text?.includes('\n')){
   const lines=item.text.split('\n').length,needed=(lines-1)*(item.lineHeight??item.size*1.5)+item.size;
   assert.ok(needed<=item.h+epsilon,`${label}: ${item.id} has ${lines} lines in ${item.h}px, needs ${needed}px`);
  }
  if(item.action&&item.action!=='blocked')assert.ok(end(item)<=contentBottom+epsilon,`${label}: ${item.id} enters the bottom safe area`);
 }
 const actions=items.filter(item=>item.action&&item.w>1&&item.h>1);
 for(let i=0;i<actions.length;i++)for(let j=i+1;j<actions.length;j++)separate(actions[i],actions[j]);
}
function rosterSections(items){
 const cards=items.filter(item=>/^roster-card-\d+$/.test(item.id));
 for(let i=0;i<cards.length;i++){
  const card=cards[i];
  for(const item of items.filter(item=>new RegExp(`^roster-(name|motto|portrait|path|realm|status|quality|stat-(label|value|icon|seal))-${i}(?:-|$)`).test(item.id)))contained(card,item);
  before(get(items,'roster-name-'+i),get(items,'roster-power-'+i+'-art'));
  before(get(items,'roster-power-'+i+'-art'),get(items,'roster-stat-label-'+i+'-0'));
  for(let j=0;j<3;j++)separate(get(items,`roster-stat-label-${i}-${j}`),get(items,`roster-stat-value-${i}-${j}`));
  if(i)before(cards[i-1],card);
 }
 if(cards.length)before(cards.at(-1),get(items,'roster-recruit'));
}
function detailSections(items){
 assert.ok(!items.some(e=>/^(detail-art$|detail-menu-|detail-return$|detail-lock$|detail-more$)/.test(e.id)));
 const portrait=get(items,'detail-portrait');assert.equal(portrait.clipShape,'ellipse');assert.ok(portrait.w<200);
 for(let i=0;i<3;i++){assert.equal(get(items,'detail-aptitude-art-'+i).image,'equipmentAtlas');before(get(items,'detail-aptitude-label-'+i),get(items,'detail-aptitude-value-'+i));}
 const paper=get(items,'detail-equipment-paper');
 for(const slot of ['weapon','robe','trousers','shoulders','gloves','boots']){
  const card=get(items,'detail-equipment-'+slot);contained(paper,card);assert.equal(card.action,'equipment:open:'+slot);
  for(const part of ['art','name','bonus','flat'])contained(card,get(items,`detail-equipment-${slot}-${part}`));
 }
 before(get(items,'detail-combat-plaque-0'),paper);before(paper,get(items,'detail-artifact-paper'));
 before(get(items,'detail-artifact-paper'),get(items,'detail-progress-paper'));before(get(items,'detail-progress-paper'),get(items,'detail-cultivate'));
 for(const id of ['detail-cultivate','detail-growth'])assert.ok(get(items,id).h>=70,`${id} touch target too short`);
 separate(get(items,'detail-cultivate'),get(items,'detail-growth'));
 if(items.some(e=>e.id==='detail-artifact-empty-rule'))separate(get(items,'detail-artifact-empty-rule'),get(items,'detail-artifact-change'));
 assert.equal(get(items,'detail-dismiss').action.startsWith('dismiss:'),true);
}
function trainingSections(items){
 const paper=get(items,'training-paper');for(const id of ['training-progress-title','training-progress-value','training-progress-track','training-resource-box'])contained(paper,get(items,id));
 const action=items.find(item=>['train-stone','breakthrough-open','training-view-task','training-change'].includes(item.id));assert.ok(action);before(paper,action);
}
function breakthroughSections(items){
 assert.equal(get(items,'break-hero-art').image,'breakthroughCultivator');
 before(get(items,'break-current'),get(items,'break-requirement'));before(get(items,'break-requirement'),get(items,'break-chance-panel'));before(get(items,'break-chance-panel'),get(items,'break-cost-stones'));
 for(const item of items.filter(item=>/^break-pill-\d+$/.test(item.id)))before(item,get(items,'break-begin'));
}
function successSections(items){
 assert.ok(!items.some(item=>item.id==='success-sect'||item.id==='success-header-plaque'),'success page keeps obsolete left header');
 const paper=get(items,'success-paper');for(const id of ['success-stats-title','break-hp','success-attack'])contained(paper,get(items,id));before(get(items,'success-realm-paper'),paper);before(paper,get(items,'success-continue'));
}

const home=new m.HomeController(1334,56,32,disk());
seedDungeonClears(home);
const disciples=home.disciples.state.disciples,d=disciples[0];
const state={majorRealm:'foundation',stage:'early',cultivationExp:2154,cultivationExpRequired:m.stageRequirement('foundation','early'),cultivationOverflow:0,breakthroughInsightBonus:0};
const stats={...m.realmStats(state,d.talent),hp:826,xp:state.cultivationExp,cultivation:state,status:'空闲'};
let scenarios=0;
const layoutErrors=[];
function checkPage(label,items,height,contentBottom,sections){
 scenarios++;
 try{geometry(label,items,height,contentBottom);sections(items);}catch(error){layoutErrors.push(`${label}: ${error.message}`);}
}
for(const height of [1200,1334,1624])for(const bottomInset of [32,77]){
 const contentBottom=height-bottomInset;
 const roster=m.approvedRoster(disciples,height,1,0,'全部','境界',{[d.id]:state},()=>m.ActivityState.IDLE,contentBottom);
 checkPage(`roster ${height}/${bottomInset}`,roster,height,contentBottom,rosterSections);
 const detail=m.approvedDetail(d,height,stats,contentBottom);
 checkPage(`detail ${height}/${bottomInset}`,detail,height,contentBottom,detailSections);
 const training=m.approvedTraining(d,height,m.realmName(state),2154,state.cultivationExpRequired,30871,2,53,396,false,false,contentBottom);
 checkPage(`training ${height}/${bottomInset}`,training,height,contentBottom,trainingSections);
 const breakthrough=m.approvedBreakthrough(d,height,'元婴后期','化神初期',10500,10500,.67,.08,30580,3200,490,32,2,true,contentBottom,{baseChance:.52,insight:.07,pillStocks:[0,1,0,2],guaranteed:false,forced:false});
 checkPage(`breakthrough ${height}/${bottomInset}`,breakthrough,height,contentBottom,breakthroughSections);
 const success=m.approvedSuccess(height,'元婴后期','化神初期',2420,2904,242,290,d.name,'disciplePortrait1');
 checkPage(`success ${height}`,success,height,undefined,successSections);
 const growth=m.approvedGrowth(d,height,'qi',2154,3300,83,826,{qi:2,body:1,blood:0},'rogue:use:qi',null,bottomInset);
 checkPage(`growth ${height}/${bottomInset}`,growth,height,contentBottom,items=>{
   for(const id of ['qi','body','blood'])before(get(items,'growth-pill-'+id),get(items,'growth-use'));
   assert.equal(get(items,'growth-pill-count-blood').text,'库存 0');
   assert.ok(get(items,'growth-use').y+get(items,'growth-use').h<=contentBottom);
 });
}
assert.deepEqual(layoutErrors,[],'responsive layout regressions:\n'+layoutErrors.join('\n'));

// User-facing values must come from the selected disciple and cultivation state.
const detail=m.approvedDetail(d,1334,stats);
for(const [i,value] of [d.talent,d.alchemy,d.luck].entries())assert.equal(get(detail,'detail-aptitude-value-'+i).text,String(value));
assert.match(get(detail,'detail-progress-value').text,/2154/);
assert.match(get(detail,'detail-progress-value').text,new RegExp(String(state.cultivationExpRequired)));
assert.equal(get(detail,'detail-name').text,d.name);
const training=m.approvedTraining(d,1334,m.realmName(state),2154,state.cultivationExpRequired,30871,2,53,396,false,false);
assert.match(get(training,'training-stones').text,/30871/);
assert.equal(get(training,'training-pills').text,'2');
assert.match(get(training,'train-stone-note').text,/53/);
assert.match(get(training,'train-pill-note').text,/396/);
const empty=m.approvedTraining(d,1334,m.realmName(state),2154,state.cultivationExpRequired,99,0,53,396,false,false);
assert.equal(get(empty,'train-stone').action,'training:stones');
assert.equal(get(empty,'train-pill').action,'training:alchemy');

// Busy and completed disciples keep meaningful next steps at compact heights.
const busy=m.approvedTraining(d,1200,'元婴后期',10500,10500,5000,2,53,396,true,true,1015,{busyLabel:'游历中'});
geometry('busy training',busy,1200,1015);trainingSections(busy);
assert.equal(get(busy,'training-view-task').action,'training:task');
assert.ok(!busy.some(item=>item.action==='breakthrough:open'));
const immortal=m.approvedTraining(d,1200,'飞升成仙',0,0,5000,2,53,396,false,false,1015,{immortal:true});
geometry('immortal training',immortal,1200,1015);trainingSections(immortal);
assert.ok(!immortal.some(item=>item.action==='train:stone'||item.action==='train:pill'));
assert.ok(!immortal.some(item=>item.text?.includes('0 / 0')));

// The adapter must carry real chance components and real inventory into the UI.
const late={majorRealm:'nascent_soul',stage:'late',cultivationExp:10500,cultivationExpRequired:10500,cultivationOverflow:0,breakthroughInsightBonus:.10};
home.adventure.state.training[d.id]=late;
d.talent=60;d.trait='plain';
Object.assign(home.alchemy.state.inventory.break,{凡品:0,良品:1,上品:3,极品:2});
const breakView=pill=>m.breakthroughPage(home.adventure,d.id,0,1302,pill,1334,1149);
const real=breakView('上品');
geometry('live breakthrough',real,1334,1149);breakthroughSections(real);
assert.equal(get(real,'break-chance').text,'82%');
assert.match(get(real,'break-basis').text,/60%/);
assert.match(get(real,'break-source-0').text,/\+10%/);
assert.match(get(real,'break-source-1').text,/\+12%/);
for(const [index,count] of [0,1,3,2].entries())assert.match(get(real,'break-pill-label-'+(index+1)).text,new RegExp(String(count)+'$'));
assert.match(get(real,'break-cost-stones').text,new RegExp(String(home.adventure.breakthroughCost(d.id).stones)));
assert.match(get(real,'break-cost-stones').text,new RegExp(String(home.alchemy.state.stones)));

// Reaching 100% with a selected pill must keep that pill selected and usable.
d.talent=82;
const assisted=breakView('极品');
assert.equal(get(assisted,'break-chance').text,'100%');
assert.ok(!assisted.some(item=>item.id==='break-no-pill'));
assert.match(get(assisted,'break-source-1').text,/\+18%/);

// A depleted selection cannot begin; guaranteed traits never spend pills.
home.alchemy.state.inventory.break.极品=0;
const depleted=breakView('极品');
assert.notEqual(get(depleted,'break-begin').action,'breakthrough:begin');
assert.ok(get(depleted,'break-keep-note').text.includes('库存不足'));
d.trait='tribulationless_body';
const forced=breakView('上品');
assert.equal(get(forced,'break-chance').text,'100%');
assert.ok(get(forced,'break-keep-note').text.includes('无需使用破境丹'));
assert.match(get(forced,'break-source-1').text,/\+0%/);
assert.ok(!forced.some(item=>/^breakthrough:pill:[1-4]$/.test(item.action??'')&&!item.disabled));
assert.match(get(forced,'break-source-2').text,/突破必成/);
d.trait='plain';d.talent=30;home.adventure.state.training[d.id].breakthroughInsightBonus=.25;
const capped=breakView(null);
assert.match(get(capped,'break-keep-note').text,/感悟 \+0%/,'capped insight must not promise a further 5%');
assert.ok(!capped.some(item=>item.text?.includes('境界试炼洞见')),'do not invent a separate unsaved bonus');

home.adventure.state.training[d.id]={...state};d.trait='plain';
Object.assign(home.alchemy.state.inventory.qi,{凡品:0,良品:1,上品:0,极品:0});
const qualityTraining=m.trainingScene(home.adventure,d.id,0,1302,Date.now(),0,null,0,0,1334,1149);
assert.match(get(qualityTraining,'train-pill-note').text,new RegExp(String(home.adventure.cultivationGain(d.id,600))));

const success=m.approvedSuccess(1334,'元婴后期','化神初期',2420,2904,242,290,d.name,'disciplePortrait1');
assert.equal(get(success,'success-hero-art').image,'breakthroughCeremony');
assert.match(get(success,'break-hp').text,/2420\s+→\s+2904/);
assert.match(get(success,'break-hp-delta').text,/\+484/);
assert.match(get(success,'success-attack').text,/242\s+→\s+290/);
assert.match(get(success,'success-attack-delta').text,/\+48/);

console.log(`PASS disciple prototype: ${scenarios} responsive page layouts, safe areas, section containment, separate controls, live stats/resources and accurate breakthrough chance/stock.`);
