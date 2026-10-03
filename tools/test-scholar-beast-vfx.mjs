import {build} from 'esbuild';
import assert from 'node:assert/strict';
const out=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController';export * from './assets/scripts/rogue/PathRun';export * from './assets/scripts/rogue/PathCombatView';`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const {HomeController,PathRun,combatWorld,combatHud}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
const home=new HomeController(1334,56,32,storage);
const snapshot=path=>home.rogue.store.snapshot(home.disciples.state.disciples.find(d=>d.path===path).id);
const scholar=new PathRun(snapshot('儒修'),[],101,()=>.51);
for(const id of ['scholar-range','scholar-multicast','scholar-chain','scholar-ink','scholar-control','scholar-echo'])scholar.routeLevels[id]=6;
const boss=scholar.spawn('boss',0);boss.x=scholar.x+160;boss.y=scholar.y;
scholar.update(.05);
let view=combatWorld(scholar,1334);
for(const id of ['seal-ink-character-','article-domain-','ink-start-'])assert.ok(view.some(e=>e.id.startsWith(id)),`儒修缺少 ${id}`);
const effects=[['ink-pool','ink-sea-'],['scholar-chain','brush-thunder-'],['scholar-lotus','gold-lotus-'],['scholar-control','control-word-'],['scholar-echo','verse-']];
for(const [kind,prefix] of effects){const f=scholar.effects.take();Object.assign(f,{kind,x:scholar.x+75,y:scholar.y,radius:85,ttl:.5,total:.5,owner:0,tx:scholar.x+120,ty:scholar.y});assert.ok(combatWorld(scholar,1334).some(e=>e.id.startsWith(prefix)),`${kind} 缺少 ${prefix}`);f.active=false;}
const scholarCards=['scholar-range','scholar-multicast','scholar-chain','scholar-ink','scholar-control','scholar-echo'];
for(const routeId of scholarCards){scholar.choices=[{routeId,path:'儒修',routeName:routeId,level:1,color:'gold',stageName:'',previous:'',description:''}];assert.ok(combatHud(scholar,1334,0).some(e=>e.id.startsWith('upgrade-icon-0-')&&(e.kind==='panel'||e.kind==='image')));}
const beast=new PathRun(snapshot('御兽'),[],102,()=>.51);
for(const id of ['beast-count','beast-blood','beast-codex','beast-fury','beast-guard','beast-breed'])beast.routeLevels[id]=6;
beast.update(.05);
const kinds=['wolf','eagle','fox','turtle','deer'];
view=combatWorld(beast,1334);
for(const kind of kinds){const pet=beast.summons.items.find(s=>s.active&&s.kind===kind);assert.ok(pet,`缺少 ${kind}`);assert.ok(view.some(e=>e.id==='pet-'+pet.id&&e.kind==='image'),`${kind} 缺少原画兽体`);assert.ok(view.some(e=>e.id==='beast-ancestor-horn-'+pet.id+'-0'),`${kind} 缺少返祖外形`);}
for(let i=0;i<160;i++)beast.update(.05);
const permanent=beast.summons.items.filter(s=>s.active&&!s.temp);
assert.ok(permanent.every(s=>Math.hypot(s.x-beast.x,s.y-beast.y)>47),'永久灵兽压到弟子身上');
let close=0;for(let i=0;i<permanent.length;i++)for(let j=i+1;j<permanent.length;j++)if(Math.hypot(permanent[i].x-permanent[j].x,permanent[i].y-permanent[j].y)<35)close++;
assert.ok(close<3,'灵兽队形拥挤');
const beastCards=['beast-count','beast-blood','beast-codex','beast-fury','beast-guard','beast-breed'];
for(const routeId of beastCards){beast.choices=[{routeId,path:'御兽',routeName:routeId,level:1,color:'gold',stageName:'',previous:'',description:''}];assert.ok(combatHud(beast,1334,0).some(e=>e.id.startsWith('upgrade-icon-0-')&&(e.kind==='panel'||e.kind==='image')));}
for(let i=0;i<30;i++){const m=beast.spawn('wolf',i*Math.PI*2/30);if(m){m.x=beast.x+(i%6-3)*60;m.y=beast.y+(Math.floor(i/6)-2)*60;}}
view=combatWorld(beast,1334);
assert.ok(view.length<1500,`御兽满路线战场元素过多：${view.length}`);
console.log(`PASS 儒修六路线 VFX、御兽五类兽体与六路线图标、队形分离；御兽满路线 30 怪元素 ${view.length}`);

