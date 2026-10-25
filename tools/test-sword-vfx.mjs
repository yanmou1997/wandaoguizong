import {build} from 'esbuild';
import assert from 'node:assert/strict';

const output=await build({stdin:{contents:"export * from './assets/scripts/home/HomeController'; export * from './assets/scripts/rogue/PathRun'; export * from './assets/scripts/rogue/PathCombatView'; export * from './assets/scripts/rogue/SwordVfx';",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const {HomeController,PathRun,combatWorld,combatHud,SWORD_VFX,swordElements,swordTrail,swordOrbitTrail,routeIcon}=await import('data:text/javascript;base64,'+Buffer.from(output.outputFiles[0].text).toString('base64'));
const memory=new Map(),home=new HomeController(1334,56,32,{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)});
const snapshot=home.rogue.store.snapshot(home.disciples.state.disciples[0].id);
const make=levels=>{const run=new PathRun(snapshot,[],9,()=>.51);run.routeLevels={...levels};run.invulnerable=1000;const target=run.spawn('bear',0);target.x=run.x+190;target.y=run.y;target.hp=target.maxHp=100000;run.update(.02);return run;};
const has=(elements,prefix)=>elements.some(e=>e.id.startsWith(prefix));
for(const levels of [{},{'sword-count':6},{'sword-pierce':6},{'sword-direction':6},{'sword-split':6},{'sword-orbit':6},{'sword-count':3,'sword-direction':4},{'sword-count':3,'sword-pierce':4},{'sword-direction':4,'sword-split':4},{'sword-count':6,'sword-pierce':6,'sword-direction':6,'sword-split':6,'sword-orbit':6}]){
 const run=make(levels);if(levels['sword-direction'])assert.ok(has(combatWorld(run,1334),'eight-path-'));
 assert.ok(has(combatWorld(run,1334),'array-sword-'),'起手阶段应在肩侧显出实体剑');
 for(let i=0;i<4;i++)run.update(.05);
 const elements=combatWorld(run,1334);
 assert.ok(has(elements,'flying-sword-')&&elements.some(e=>e.id.endsWith('-blade')));
 assert.ok(!has(elements,'array-sword-'),'发射后不能留下静止悬剑冒充飞行');
 if(levels['sword-orbit'])assert.ok(has(elements,'orbit-0-0-blade')&&has(elements,'orbit-1-0-blade'));
 assert.equal(run.bullets.items.length,240);
 assert.ok(run.bullets.items.filter(b=>b.active).length<=240);
}
const body=swordElements('sample',0,0,90),trail=swordTrail('sample',0,0,90);
assert.ok(body.some(e=>e.id.endsWith('-blade')&&e.points));
assert.ok(trail.length<=3&&trail[0].w>=SWORD_VFX.bodyLength*1.5&&trail[0].w<=SWORD_VFX.bodyLength*2.3,'彗尾应清楚可见且保持有限长度');
assert.equal(swordTrail('fresh',0,0,0,1,false,false,1,0).length,0,'未移动时不凭空出现长尾');
assert.equal(swordTrail('short',0,0,0,1,false,false,1,24)[0].w,24,'彗尾按实际飞行距离展开');
const limited=swordTrail('limited',0,0,0,1,true,false,1,10000);
assert.equal(limited.length,1,'压力下保留一层尾迹');assert.ok(limited[0].x+limited[0].w<0,'尾迹在剑柄后方');
for(const angle of [0,45,90,180,270]){
 const rad=angle*Math.PI/180,parts=swordElements('direction',0,0,angle),blade=parts.find(e=>e.id.endsWith('-blade')),hilt=parts.find(e=>e.id.endsWith('-hilt'));
 const forward=e=>(e.x+e.w/2)*Math.cos(rad)+(e.y+e.h/2)*Math.sin(rad);
 assert.ok(forward(blade)>forward(hilt),'剑尖与运动方向一致，剑柄在后');
}
const impact=make({});impact.fx('sword-hit',impact.x+100,impact.y,26,.11,0,0,1);
assert.equal(combatWorld(impact,1334).find(e=>e.id.startsWith('sword-hit-mark-')).rotation,90,'命中痕迹应沿飞剑方向');
const flash=combatWorld(impact,1334).find(e=>e.id.startsWith('sword-hit-flash-'));
assert.equal(flash.opacity,1,'命中当帧就亮，不等待出生渐显');
assert.ok(combatWorld(impact,1334).filter(e=>e.id.startsWith('sword-hit-')).every(e=>e.w<90&&e.h<20),'局部命中不能盖住怪物');
assert.ok(swordOrbitTrail('arc',0,0,Math.PI/2,115).every(e=>e.points&&!e.stroke),'护身剑只画短弧尾迹');
assert.notDeepEqual(routeIcon('a','sword-count',0,0,73,'#fff').map(e=>e.id),routeIcon('b','sword-direction',0,0,73,'#fff').map(e=>e.id));
for(const size of [36,73])for(const route of ['sword-count','sword-pierce','sword-direction','sword-split','sword-orbit']){
 for(const part of routeIcon('bounds',route,0,0,size,'#fff'))if(part.points){
  const a=(part.rotation??0)*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a);
  for(let i=0;i<part.points.length;i+=2){const dx=(part.points[i]-.5)*part.w,dy=(part.points[i+1]-.5)*part.h,x=part.x+part.w/2+dx*cs-dy*sn,y=part.y+part.h/2+dx*sn+dy*cs;assert.ok(x>=0&&x<=size&&y>=0&&y<=size,`${route}: sword icon exceeds ${size}px container`);}
 }
}
for(const route of ['power','health','regen','speed','pickup','cooldown'])assert.ok(routeIcon('common',route,0,0,73,'#fff').some(e=>e.kind==='text'));
const cards=make({});cards.choices=[{routeId:'sword-count',path:'剑修',routeName:'万剑诀',level:1,color:'white',stageName:'一剑化二',description:'飞剑 +1',previous:'尚未获得'},{routeId:'power',path:'通用',routeName:'攻击',level:1,color:'white',stageName:'攻',description:'攻击',previous:'尚未获得'}];
const hud=combatHud(cards,1334,56);
assert.ok(has(hud,'upgrade-icon-0-fan')&&has(hud,'upgrade-icon-1-general'));
for(const [x,y] of [[30,30],[2170,30],[30,2170],[2170,2170]]){const edge=make({});edge.x=x;edge.y=y;const arena=combatWorld(edge,1334).find(e=>e.id==='arena');assert.ok(arena.x<=0&&arena.y<=0&&arena.x+arena.w>=750&&arena.y+arena.h>=1334,'相机边界露出地图外');}
const pressure=make({'sword-orbit':6});for(const bullet of pressure.bullets.items.slice(0,64))Object.assign(bullet,{active:true,kind:'sword',x:pressure.x+(bullet.id%8-4)*28,y:pressure.y+(Math.floor(bullet.id/8)-4)*28,vx:480,vy:0,age:.2,ttl:2,distance:96,auxiliary:false,visualCount:1});
const pressureView=combatWorld(pressure,1334),premium=pressureView.filter(e=>e.id.startsWith('flying-sword-')&&e.id.endsWith('-pommel')).length,lite=pressureView.filter(e=>e.id.startsWith('flying-sword-')&&e.id.endsWith('-blade')).length-premium;
assert.ok(premium<=SWORD_VFX.highFidelityCap&&lite>=40,'高保真上限与轻量剑降级未生效');
assert.ok(pressureView.filter(e=>e.id.startsWith('flying-sword-')&&e.id.endsWith('-blade')).every(e=>e.opacity===1),'压力降级不能把剑身变透明');
// The reported failure: secondary blades next to the player became almost invisible.
const launch=make({'sword-count':2});for(let i=0;i<20&&!launch.bullets.items.some(b=>b.active);i++)launch.update(.01);
const first=launch.bullets.items.filter(b=>b.active),atLaunch=combatWorld(launch,1334),player=atLaunch.find(e=>e.id==='rogue-player');
assert.ok(first.length>=3);assert.ok(first.some(b=>b.auxiliary));
for(const bullet of first){const blade=atLaunch.find(e=>e.id===`flying-sword-${bullet.id}-0-blade`);assert.ok(blade?.opacity>=.95,'三柄剑离手时均应清晰');assert.ok(blade.y+blade.h/2<player.y+player.h-30,'出剑高度应在角色肩手附近');}
const before=JSON.stringify(launch);combatWorld(launch,1334);assert.equal(JSON.stringify(launch),before,'渲染不能更改位置、伤害或攻击时序');
for(let i=0;i<4;i++)launch.update(.05);
for(const bullet of launch.bullets.items.filter(b=>b.active)){
 const wake=combatWorld(launch,1334).find(e=>e.id===`flying-sword-${bullet.id}-0-afterimage`);
 assert.ok(!wake||wake.w<bullet.distance*.5,'拖尾不能贯穿已经飞过的整段距离，形成牵引光线');
}
console.log('PASS sword A: opaque launch/secondary blades, directional metal silhouette, bounded distance-grown comet wakes, immediate local impact, five routes, dual orbit and fixed pools.');
