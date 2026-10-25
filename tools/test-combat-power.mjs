import {build} from 'esbuild';
import assert from 'node:assert/strict';

const bundle=await build({stdin:{contents:`
export {HomeController} from './assets/scripts/home/HomeController';
export {combatPower} from './assets/scripts/disciple/DisciplePresentation';
export {cultivationFromLevel} from './assets/scripts/progression/RealmData';
export {formatCombatPower} from './assets/scripts/ui/CombatPowerBadge';
export {powerTextWidth} from './assets/scripts/ui/PowerFontData';
`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const {HomeController,combatPower,cultivationFromLevel,formatCombatPower,powerTextWidth}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const model=new HomeController();
const item=(id)=>{const value=model.layout().find(e=>e.id===id);assert.ok(value,`missing ${id}`);return value;};
const disciples=()=>model.disciples.state.disciples;
const expected=()=>disciples().reduce((sum,d)=>sum+combatPower(model.rogue.store.snapshot(d.id)),0);
assert.equal(combatPower({attack:50,maxHp:500}),60000);
assert.equal(combatPower({attack:60,maxHp:500})-combatPower({attack:50,maxHp:500}),10000);
assert.equal(combatPower({attack:50,maxHp:600})-combatPower({attack:50,maxHp:500}),2000);
assert.equal(item('sect-level').text,'练气宗门');
assert.equal(item('sect-power').text,formatCombatPower(expected()));
assert.equal(item('sect-power-caption').text,'总战力');
for(const [value,label] of [[0,'0'],[72500,'72,500'],[999999,'999,999'],[1000000,'100万'],[99999999,'9999.99万'],[100000000,'1亿'],[123456789,'1.23亿']])assert.equal(formatCombatPower(value),label);
const contained=(outer,inner)=>assert.ok(inner.x>=outer.x-.01&&inner.y>=outer.y-.01&&inner.x+inner.w<=outer.x+outer.w+.01&&inner.y+inner.h<=outer.y+outer.h+.01,`${inner.id} escapes ${outer.id}`);
const separate=(a,b)=>assert.ok(a.x+a.w<=b.x+.01||b.x+b.w<=a.x+.01||a.y+a.h<=b.y+.01||b.y+b.h<=a.y+.01,`${a.id} overlaps ${b.id}`);
const plaque=(id,valueId=id)=>{const face=item(id+'-art'),label=item(valueId),caption=item(id+'-caption');assert.equal(face.image,'powerFlame');contained(face,label);contained(face,caption);separate(label,caption);for(const e of [label,caption]){assert.equal(e.font,'power');assert.ok(powerTextWidth(e.text,e.size)<=e.w+.01,`${e.id} text overflows`);}assert.ok(!model.layout().some(e=>e.id.startsWith(id)&&(e.font==='fire'||e.motion==='flame'||e.kind==='panel')));};
plaque('sect-power');

model.screen='disciple';
for(let i=0;i<4;i++){
 const d=model.visibleRoster()[i];
 assert.equal(item(`roster-power-${i}`).text,formatCombatPower(combatPower(model.rogue.store.snapshot(d.id))));
 plaque(`roster-power-${i}`);
 for(const [j,art] of ['rosterTalent','rosterAlchemy','rosterFortune'].entries())
  assert.equal(item(`roster-stat-icon-${i}-${j}`).image,art);
}
model.selectedId=disciples()[0].id;
assert.equal(item('detail-power-label').text,formatCombatPower(combatPower(model.rogue.store.snapshot(model.selectedId))));
plaque('detail-power','detail-power-label');

model.adventure.state.training[model.selectedId]=cultivationFromLevel(10);
model.screen='home';
assert.equal(item('sect-level').text,'元婴宗门');
assert.equal(item('sect-power').text,formatCombatPower(expected()));

const promoted=model.selectedId;
model.disciples.toggleLock(promoted);
assert.equal(model.disciples.dismiss(promoted).ok,true);
assert.equal(item('sect-level').text,'练气宗门');
assert.equal(item('sect-power').text,formatCombatPower(expected()));
// All three surfaces use the same updated snapshot after equipment growth.
model.selectedId=disciples()[0].id;
const before=combatPower(model.rogue.store.snapshot(model.selectedId));
for(let i=0;i<9;i++)assert.ok(model.rogue.store.upgradeEquipment(model.selectedId,'weapon').ok);
const after=combatPower(model.rogue.store.snapshot(model.selectedId));assert.ok(after>before);
assert.equal(item('sect-power').text,formatCombatPower(expected()));
model.screen='disciple';assert.equal(item('detail-power-label').text,formatCombatPower(after));
model.selectedId='';assert.ok(model.layout().some(e=>/^roster-power-\d+$/.test(e.id)&&e.text===formatCombatPower(after)));

for(const height of [1200,1334,1624])for(const inset of [32,77]){
 model.height=height;model.bottom=inset;model.top=185;model.selectedId='';model.page=0;
 for(let i=0;i<Math.min(4,disciples().length);i++){
  plaque('roster-power-'+i);contained(item('roster-card-'+i),item(`roster-power-${i}-art`));
  for(const other of ['motto','name','path','realm','status','stat-icon','stat-label','stat-value']){
   const targets=model.layout().filter(e=>e.id===`roster-${other}-${i}`||e.id.startsWith(`roster-${other}-${i}-`));
   for(const target of targets)separate(item(`roster-power-${i}-art`),target);
  }
 }
 model.selectedId=disciples()[0].id;plaque('detail-power','detail-power-label');
 for(const id of ['detail-name','detail-realm','detail-trait','detail-dismiss'])separate(item('detail-power-art'),item(id));
}
console.log('PASS combat power: exact/grouped and large values, red-gold displays, responsive geometry, equipment/realm growth, total and dismissal updates.');
