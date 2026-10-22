import {build} from 'esbuild';
import assert from 'node:assert/strict';

const output=await build({stdin:{contents:"export * from './assets/scripts/home/HomeController'; export * from './assets/scripts/rogue/PathRun'; export * from './assets/scripts/rogue/PathCombatView'; export * from './assets/scripts/rogue/SwordVfx';",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const {HomeController,PathRun,combatWorld,combatHud,SWORD_VFX,swordElements,swordTrail,routeIcon}=await import('data:text/javascript;base64,'+Buffer.from(output.outputFiles[0].text).toString('base64'));
const memory=new Map(),home=new HomeController(1334,56,32,{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)});
const snapshot=home.rogue.store.snapshot(home.disciples.state.disciples[0].id);
const make=levels=>{const run=new PathRun(snapshot,[],9,()=>.51);run.routeLevels={...levels};run.invulnerable=1000;const target=run.spawn('bear',0);target.x=run.x+190;target.y=run.y;target.hp=target.maxHp=100000;run.update(.02);return run;};
const has=(elements,prefix)=>elements.some(e=>e.id.startsWith(prefix));
for(const levels of [{},{'sword-count':6},{'sword-pierce':6},{'sword-direction':6},{'sword-split':6},{'sword-orbit':6},{'sword-count':3,'sword-direction':4},{'sword-count':3,'sword-pierce':4},{'sword-direction':4,'sword-split':4},{'sword-count':6,'sword-pierce':6,'sword-direction':6,'sword-split':6,'sword-orbit':6}]){
 const run=make(levels);if(levels['sword-direction'])assert.ok(has(combatWorld(run,1334),'eight-path-'));
 for(let i=0;i<4;i++)run.update(.05);
 const elements=combatWorld(run,1334);
 assert.ok(has(elements,'flying-sword-')&&elements.some(e=>e.id.endsWith('-blade')));
 assert.ok(has(elements,'array-sword-'),'悬剑阵应伴随每次御剑');
 if(levels['sword-orbit'])assert.ok(has(elements,'orbit-0-0-blade')&&has(elements,'orbit-1-0-blade'));
 assert.equal(run.bullets.items.length,240);
 assert.ok(run.bullets.items.filter(b=>b.active).length<=240);
}
const body=swordElements('sample',0,0,90),trail=swordTrail('sample',0,0,90);
assert.ok(body.some(e=>e.id.endsWith('-blade')&&e.points));
assert.ok(trail.length===1&&trail[0].w<SWORD_VFX.bodyLength,'拖尾应短于剑身且只保留一层');
const impact=make({});impact.fx('sword-hit',impact.x+100,impact.y,26,.11,0,0,1);
assert.equal(combatWorld(impact,1334).find(e=>e.id.startsWith('sword-hit-mark-')).rotation,90,'命中痕迹应沿飞剑方向');
assert.notDeepEqual(routeIcon('a','sword-count',0,0,73,'#fff').map(e=>e.id),routeIcon('b','sword-direction',0,0,73,'#fff').map(e=>e.id));
for(const route of ['power','health','regen','speed','pickup','cooldown'])assert.ok(routeIcon('common',route,0,0,73,'#fff').some(e=>e.kind==='text'));
const cards=make({});cards.choices=[{routeId:'sword-count',path:'剑修',routeName:'万剑诀',level:1,color:'white',stageName:'一剑化二',description:'飞剑 +1',previous:'尚未获得'},{routeId:'power',path:'通用',routeName:'攻击',level:1,color:'white',stageName:'攻',description:'攻击',previous:'尚未获得'}];
const hud=combatHud(cards,1334,56);
assert.ok(has(hud,'upgrade-icon-0-fan')&&has(hud,'upgrade-icon-1-general'));
for(const [x,y] of [[30,30],[2170,30],[30,2170],[2170,2170]]){const edge=make({});edge.x=x;edge.y=y;const arena=combatWorld(edge,1334).find(e=>e.id==='arena');assert.ok(arena.x<=0&&arena.y<=0&&arena.x+arena.w>=750&&arena.y+arena.h>=1334,'相机边界露出地图外');}
const pressure=make({'sword-orbit':6});for(const bullet of pressure.bullets.items.slice(0,64))Object.assign(bullet,{active:true,kind:'sword',x:pressure.x+(bullet.id%8-4)*28,y:pressure.y+(Math.floor(bullet.id/8)-4)*28,vx:480,vy:0,age:.2,auxiliary:false,visualCount:1});
const pressureView=combatWorld(pressure,1334),premium=pressureView.filter(e=>e.id.startsWith('flying-sword-')&&e.id.endsWith('-pommel')).length,lite=pressureView.filter(e=>e.id.startsWith('flying-sword-')&&e.id.endsWith('-blade')).length-premium;
assert.ok(premium<=SWORD_VFX.highFidelityCap&&lite>=40,'高保真上限与轻量剑降级未生效');
console.log('PASS sword VFX: base blade, trails, five retained routes, route combinations, dual orbit, icon distinction and fixed combat pools.');
