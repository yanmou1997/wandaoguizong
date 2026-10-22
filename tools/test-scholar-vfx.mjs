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
for(const id of ['seal-ink-character-','article-domain-','brush-flight-light-'])assert.ok(view.some(e=>e.id.startsWith(id)),`儒修缺少 ${id}`);
const effects=[['ink-pool','ink-sea-'],['scholar-chain','brush-thunder-'],['scholar-lotus','gold-lotus-'],['scholar-control','control-word-'],['scholar-echo','verse-']];
for(const [kind,prefix] of effects){const f=scholar.effects.take();Object.assign(f,{kind,x:scholar.x+75,y:scholar.y,radius:85,ttl:.5,total:.5,owner:0,tx:scholar.x+120,ty:scholar.y});assert.ok(combatWorld(scholar,1334).some(e=>e.id.startsWith(prefix)),`${kind} 缺少 ${prefix}`);f.active=false;}
const scholarCards=['scholar-range','scholar-multicast','scholar-chain','scholar-ink','scholar-control','scholar-echo'];
for(const routeId of scholarCards){scholar.choices=[{routeId,path:'儒修',routeName:routeId,level:1,color:'gold',stageName:'',previous:'',description:''}];assert.ok(combatHud(scholar,1334,0).some(e=>e.id.startsWith('upgrade-icon-0-')&&(e.kind==='panel'||e.kind==='image')));}
console.log('PASS 儒修六条路线的法印、墨池、雷击、金莲、控制与回响表现及升级图标。');
