import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:"export {HomeController} from './assets/scripts/home/HomeController';export {UPGRADE_ROUTES} from './assets/scripts/rogue/UpgradeRoutes';",resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false});
const {HomeController,UPGRADE_ROUTES}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
for(let path=0;path<3;path++){
 const saved=new Map(),home=new HomeController(1334,56,32,{getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)});
 home.screen='dungeon';home.rogue.selected=home.disciples.state.disciples[path].id;home.rogue.action('rogue:start');
 const r=home.rogue.run;r.invulnerable=9999;
 for(const route of UPGRADE_ROUTES.filter(v=>v.path===r.snapshot.path||v.path==='通用'))for(let level=1;level<=6;level++){
  r.choices=[{routeId:route.id,level}];home.rogue.tick(Date.now(),true);
  let changes=0;home.onChange=()=>changes++;
  home.rogue.action('rogue:upgrade:0');
  assert.equal(r.choices.length,0,'selection must apply synchronously');
  assert.equal(r.routeLevels[route.id],level);
  assert.equal(changes,1,'only one HUD change per selection');
  home.rogue.action('rogue:upgrade:0');assert.equal(changes,1,'duplicate release cannot select twice');
  r.setMove(1,0);const x=r.x;home.rogue.tick(Date.now()+16,true);assert.ok(r.x>x,'movement resumes on first simulation tick');
 }
}
console.log('PASS all upgrade levels: immediate selection, duplicate protection, first-tick movement.');
