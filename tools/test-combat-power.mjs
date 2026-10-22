import {build} from 'esbuild';
import assert from 'node:assert/strict';

const bundle=await build({stdin:{contents:`
export {HomeController} from './assets/scripts/home/HomeController';
export {combatPower} from './assets/scripts/disciple/DisciplePresentation';
export {cultivationFromLevel} from './assets/scripts/progression/RealmData';
`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const {HomeController,combatPower,cultivationFromLevel}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const model=new HomeController();
const item=(id)=>{const value=model.layout().find(e=>e.id===id);assert.ok(value,`missing ${id}`);return value;};
const disciples=()=>model.disciples.state.disciples;
const expected=()=>disciples().reduce((sum,d)=>sum+combatPower(model.rogue.store.snapshot(d.id)),0);
assert.equal(combatPower({attack:50,maxHp:500}),60000);
assert.equal(combatPower({attack:60,maxHp:500})-combatPower({attack:50,maxHp:500}),10000);
assert.equal(combatPower({attack:50,maxHp:600})-combatPower({attack:50,maxHp:500}),2000);
assert.equal(item('sect-level').text,'练气宗门');
assert.equal(item('sect-power').text,`总战力 ${expected()}`);
assert.equal(item('sect-level').x+item('sect-level').w/2,273);
assert.equal(item('sect-level').y+item('sect-level').h/2,item('home-header-art').y+82);

model.screen='disciple';
for(let i=0;i<4;i++){
 const d=model.visibleRoster()[i];
 assert.equal(item(`roster-power-${i}`).text,`战力${combatPower(model.rogue.store.snapshot(d.id))}`);
 assert.equal(item(`roster-power-${i}`).font,'fire');
 assert.ok(!model.layout().some(e=>e.id===`roster-power-plaque-${i}`));
 for(let j=0;j<3;j++){
  const flame=item(`roster-power-${i}-flame-${j}`);
  assert.equal(flame.motion,'flame');
  assert.ok(flame.x>=item(`roster-power-${i}`).x&&flame.x+flame.w<=item(`roster-power-${i}`).x+item(`roster-power-${i}`).w,'flame must rise beneath the power lettering');
 }
 for(const [j,art] of ['rosterTalent','rosterAlchemy','rosterFortune'].entries())
  assert.equal(item(`roster-stat-icon-${i}-${j}`).image,art);
}
model.selectedId=disciples()[0].id;
assert.equal(item('detail-power-label').text,`战力${combatPower(model.rogue.store.snapshot(model.selectedId))}`);
assert.equal(item('detail-power-label').font,'fire');

model.adventure.state.training[model.selectedId]=cultivationFromLevel(10);
model.screen='home';
assert.equal(item('sect-level').text,'元婴宗门');
assert.equal(item('sect-power').text,`总战力 ${expected()}`);

const promoted=model.selectedId;
model.disciples.toggleLock(promoted);
assert.equal(model.disciples.dismiss(promoted).ok,true);
assert.equal(item('sect-level').text,'练气宗门');
assert.equal(item('sect-power').text,`总战力 ${expected()}`);
console.log('PASS combat power: attack weighting, disciple display, total, highest realm, and dismissal updates.');
