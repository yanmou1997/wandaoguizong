import {build} from 'esbuild';
import assert from 'node:assert/strict';

const compiled=await build({stdin:{contents:`
 export * from './assets/scripts/home/HomeController';
 export * from './assets/scripts/disciple/DiscipleData';
 export * from './assets/scripts/disciple/DiscipleStore';
 export * from './assets/scripts/disciple/DiscipleTheme';
 export * from './assets/scripts/disciple/TraitData';
 export * from './assets/scripts/progression/ArtifactData';
 export * from './assets/scripts/progression/EquipmentData';
 export * from './assets/scripts/progression/RealmData';
 export * from './assets/scripts/progression/WorldStorage';
 export * from './assets/scripts/progression/AdventureStore';
 export * from './assets/scripts/alchemy/AlchemyStore';
 export * from './assets/scripts/alchemy/MaterialData';
`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const m=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const ROGUE_KEY='qingyun.rogue.v1';
const copy=value=>JSON.parse(JSON.stringify(value));
function memory(){
 const data=new Map();
 return {data,fail:false,getItem:key=>data.get(key)??null,setItem(key,value){if(this.fail)throw Error('storage full');data.set(key,value);}};
}
const home=disk=>new m.HomeController(1334,56,32,disk);
function healthy(game){
 assert.equal(game.disciples.notice,'');assert.equal(game.alchemy.notice,'');
 assert.equal(game.adventure.notice,'');assert.equal(game.rogue.store.notice,'');
}
function legacyFixture(root){
 const baseline=memory();home(baseline);
 const envelope=JSON.parse(baseline.getItem(m.WORLD_KEY)),values=envelope.values;
 const sect=JSON.parse(values[m.SAVE_KEY]),adventure=JSON.parse(values[m.ADVENTURE_KEY]);
 const disciple=sect.disciples.find(d=>d.id==='d3');
 Object.assign(disciple,{path:'御兽',trait:'beast_affinity',artifactId:'a1',appearanceId:'disciplePortrait17'});
 adventure.training.d3=m.cultivationFromLevel(8);
 adventure.artifacts=[
  {uid:'a1',id:'beast_wanshou_bell',quality:'紫',obtainedAt:1000},
  {uid:'a2',id:'beast_shanhai_codex',quality:'红',obtainedAt:1001},
  {uid:'a3',id:'scholar_shanhe_scroll',quality:'紫',obtainedAt:1002},
 ];
 adventure.nextArtifactSerial=4;
 adventure.expedition={map:0,route:0,ids:['d2'],startedAt:100000,endsAt:160000,
  events:[
   {node:1,at:120000,type:'path',title:'灵兽巢穴',detail:'旧见闻',stones:1,herbs:1,xp:1,materials:{}},
   {node:2,at:160000,type:'artifact',title:'山海异兽录 · 法宝奇遇',detail:'旧法宝奇遇',stones:1,herbs:1,xp:1,materials:{},artifact:{id:'beast_shanhai_codex',quality:'金'}},
  ],reward:{stones:2,herbs:2,xp:2,materials:m.emptyMaterials()},event:'游历中'};
 const equipment=m.createEquipmentLoadout();equipment.weapon={quality:'金',level:8};equipment.robe={quality:'紫',level:6};
 const growth={bonusAttack:73,bonusHp:661,uses:{'0:body':4,'0:blood':3}};
 const staleSnapshot={discipleId:'d3',path:'御兽',traitId:'beast_affinity',artifactId:'beast_wanshou_bell'};
 const rogue={version:3,profiles:{d3:{growth,equipment}},clears:7,clearedDungeons:{qi_refining:7},serial:9,
  pending:{id:8,discipleId:'d3',carry:[{id:'heal',quality:'良品',count:2}],dungeonId:'qi_refining',snapshot:staleSnapshot},
  snapshot:staleSnapshot,combatSnapshot:staleSnapshot,run:{snapshot:staleSnapshot}};
 values[m.SAVE_KEY]=JSON.stringify(sect);values[m.ADVENTURE_KEY]=JSON.stringify(adventure);values[ROGUE_KEY]=JSON.stringify(rogue);
 const disk=memory();
 if(root)disk.setItem(m.WORLD_KEY,JSON.stringify(envelope));
 else for(const [key,value] of Object.entries(values))disk.setItem(key,value);
 return {disk,sect,adventure,equipment,growth,rogue};
}

// Every new offer and loot roll uses only the two remaining professions.
assert.deepEqual(m.PATHS,['剑修','儒修']);assert.deepEqual(m.PATH_CODES,{剑修:'sword',儒修:'scholar'});
assert.equal(m.ARTIFACTS.length,4);assert.equal(m.TRAIT_IDS.length,7);
assert.equal(m.artifactDefinition('beast_wanshou_bell'),undefined);
assert.equal(m.TRAITS.beast_affinity,undefined);
let seed=17531;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
for(let i=0;i<5000;i++){
 const d=m.generateDisciple(i+5,random);assert.ok(m.PATHS.includes(d.path));
 assert.equal(m.pathIcon(d),d.path==='剑修'?'sword':'book');
 assert.ok(!m.rollArtifact(d.path,3,2,100,random).id.startsWith('beast_'));
 assert.ok(['青锋剑','问道灵笔'].includes(m.equipmentDefinition('weapon',d.path).name));
}

// Root-envelope saves and old separate-key saves preserve all owned progress.
for(const root of [true,false]){
 const fixture=legacyFixture(root),{disk}=fixture,game=home(disk);healthy(game);
 const d=game.disciples.find('d3'),original=fixture.sect.disciples.find(d=>d.id==='d3');
 assert.deepEqual(d,{...original,path:'儒修',trait:'scholar_heart'});
 assert.deepEqual(game.adventure.cultivation('d3'),fixture.adventure.training.d3);
 assert.deepEqual(game.rogue.store.profile('d3').growth,fixture.growth);
 assert.deepEqual(game.rogue.store.equipment('d3'),fixture.equipment);
 assert.deepEqual(game.adventure.state.artifacts,fixture.adventure.artifacts.map(a=>({...a,id:a.uid==='a1'?'scholar_shanhe_scroll':a.uid==='a2'?'scholar_heavenly_book':a.id})));
 assert.equal(new Set(game.adventure.state.artifacts.map(a=>a.uid)).size,3);
 assert.equal(game.adventure.state.artifacts.filter(a=>a.id==='scholar_shanhe_scroll').length,2,'distinct owned items must not be discarded');
 assert.equal(game.adventure.state.expedition.events[0].title,'上古石碑');
 assert.deepEqual(game.adventure.state.expedition.events[1].artifact,{id:'scholar_heavenly_book',quality:'金'});
 assert.equal(game.adventure.state.expedition.events[1].title,'天书玉册 · 法宝奇遇');
 assert.equal(game.rogue.store.snapshot('d3').path,'儒修');
 assert.equal(game.rogue.store.snapshot('d3').artifactId,'scholar_shanhe_scroll');
 assert.equal(game.rogue.store.state.snapshot,undefined);assert.equal(game.rogue.store.state.run,undefined);
 assert.equal(game.rogue.store.state.pending.snapshot,undefined);
 assert.deepEqual(game.rogue.store.state.pending.carry,fixture.rogue.pending.carry);
 assert.equal(game.rogue.store.state.clears,7);
 const written=JSON.parse(disk.getItem(m.WORLD_KEY)).values;
 assert.equal(JSON.parse(written[m.SAVE_KEY]).disciples[2].path,'儒修');
 assert.equal(JSON.parse(written[m.SAVE_KEY]).disciples[2].trait,'scholar_heart');
 assert.ok(JSON.parse(written[m.ADVENTURE_KEY]).artifacts.every(a=>!a.id.startsWith('beast_')));
 const writtenRogue=JSON.parse(written[ROGUE_KEY]);
 assert.equal(writtenRogue.snapshot,undefined);assert.equal(writtenRogue.combatSnapshot,undefined);assert.equal(writtenRogue.run,undefined);
 assert.equal(writtenRogue.pending.snapshot,undefined);
 const migratedBytes=disk.getItem(m.WORLD_KEY),again=home(disk);healthy(again);
 assert.equal(disk.getItem(m.WORLD_KEY),migratedBytes,'loading again must not grant items or change records');
 assert.deepEqual(again.rogue.store.state,game.rogue.store.state);
 const beforePills=again.alchemy.state.inventory.heal.良品;
 assert.equal(again.rogue.store.recover().ok,true);
 assert.equal(again.alchemy.state.inventory.heal.良品,beforePills+2);
 assert.equal(again.rogue.store.recover().ok,false);
 assert.equal(home(disk).alchemy.state.inventory.heal.良品,beforePills+2);
 // In-flight old rewards are also converted once and retain their rarity.
 assert.equal(again.adventure.collectExplore(160000).ok,true);
 assert.deepEqual(again.adventure.state.artifacts.at(-1),{uid:'a4',id:'scholar_heavenly_book',quality:'金',obtainedAt:160000});
 assert.equal(again.adventure.collectExplore(160000).ok,false);
 again.screen='disciple';const roster=again.layout();
 assert.ok(roster.some(e=>e.action==='filter:剑修'));assert.ok(roster.some(e=>e.action==='filter:儒修'));
 assert.equal(roster.some(e=>e.action==='filter:御兽'),false);
}

// All historical profession spellings and named traits migrate deterministically.
for(const version of [1,2,3])for(const path of ['御兽','驯兽','beast']){
 const disk=memory(),sect=m.initialSect();sect.version=version;
 Object.assign(sect.disciples[2],{path,trait:'万兽亲和',appearanceId:'disciplePortrait17'});
 disk.setItem(m.SAVE_KEY,JSON.stringify(sect));
 const store=new m.DiscipleStore(disk);assert.equal(store.notice,'');
 assert.equal(store.find('d3').path,'儒修');assert.equal(store.find('d3').trait,'scholar_heart');
 assert.equal(store.find('d3').appearanceId,'disciplePortrait17');
 assert.equal(store.find('d3').name,sect.disciples[2].name);
 assert.equal(store.find('d3').talent,sect.disciples[2].talent);
 assert.equal(store.toggleLock('d3').ok,true);
 assert.deepEqual(new m.DiscipleStore(disk).state,store.state);
}

// A failed durable write retains every original byte and cannot issue a refund.
for(const root of [true,false]){
 const {disk}=legacyFixture(root),before=copy([...disk.data]);disk.fail=true;
 const game=home(disk);healthy(game);
 assert.deepEqual([...disk.data],before);
 const pills=game.alchemy.state.inventory.heal.良品;
 assert.equal(game.rogue.store.recover().ok,false);
 assert.equal(game.alchemy.state.inventory.heal.良品,pills);
 assert.ok(game.rogue.store.state.pending);
 assert.deepEqual([...disk.data],before);
 disk.fail=false;const retried=home(disk);healthy(retried);
 assert.equal(retried.rogue.store.recover().ok,true);
 assert.equal(retried.alchemy.state.inventory.heal.良品,pills+2);
}

// Unknown current records remain protected instead of being silently reset.
const corrupted=legacyFixture(true),payload=JSON.parse(corrupted.disk.getItem(m.WORLD_KEY));
const badSect=JSON.parse(payload.values[m.SAVE_KEY]);badSect.disciples[0].path='unknown';
payload.values[m.SAVE_KEY]=JSON.stringify(badSect);corrupted.disk.setItem(m.WORLD_KEY,JSON.stringify(payload));
const originalBytes=corrupted.disk.getItem(m.WORLD_KEY),blocked=home(corrupted.disk);
assert.ok(blocked.disciples.notice);assert.equal(corrupted.disk.getItem(m.WORLD_KEY),originalBytes);

// Unrelated active runs keep their receipt, equipment and pill counts unchanged.
const unaffected=memory();home(unaffected);
const ordinaryEnvelope=JSON.parse(unaffected.getItem(m.WORLD_KEY));
const ordinaryRun={version:3,profiles:{d1:{growth:{bonusAttack:12,bonusHp:34,uses:{'0:body':2}},equipment:m.createEquipmentLoadout()}},clears:2,clearedDungeons:{qi_refining:2},serial:6,pending:{id:5,discipleId:'d1',carry:[{id:'heal',quality:'上品',count:1}],dungeonId:'qi_refining'}};
ordinaryEnvelope.values[ROGUE_KEY]=JSON.stringify(ordinaryRun);unaffected.setItem(m.WORLD_KEY,JSON.stringify(ordinaryEnvelope));
const ordinaryGame=home(unaffected);healthy(ordinaryGame);
assert.deepEqual(ordinaryGame.rogue.store.state,ordinaryRun);
assert.equal(ordinaryGame.rogue.store.migrated,false);
assert.equal(JSON.parse(unaffected.getItem(m.WORLD_KEY)).values[ROGUE_KEY],JSON.stringify(ordinaryRun));
assert.equal(ordinaryGame.alchemy.state.inventory.heal.上品,0,'loading must not silently settle an unrelated run');

// Invalid non-retired inventory and growth are retained for manual recovery.
const invalidArtifact=legacyFixture(true),invalidEnvelope=JSON.parse(invalidArtifact.disk.getItem(m.WORLD_KEY));
const invalidAdventure=JSON.parse(invalidEnvelope.values[m.ADVENTURE_KEY]);invalidAdventure.artifacts[1].id='unknown_artifact';
invalidEnvelope.values[m.ADVENTURE_KEY]=JSON.stringify(invalidAdventure);invalidArtifact.disk.setItem(m.WORLD_KEY,JSON.stringify(invalidEnvelope));
const invalidArtifactBytes=invalidArtifact.disk.getItem(m.WORLD_KEY),invalidArtifactGame=home(invalidArtifact.disk);
assert.ok(invalidArtifactGame.adventure.notice);assert.equal(invalidArtifact.disk.getItem(m.WORLD_KEY),invalidArtifactBytes);
const invalidRogue=memory();home(invalidRogue);const invalidRogueEnvelope=JSON.parse(invalidRogue.getItem(m.WORLD_KEY));
const badRun=copy(ordinaryRun);badRun.profiles.d1.growth.bonusAttack=-1;
invalidRogueEnvelope.values[ROGUE_KEY]=JSON.stringify(badRun);invalidRogue.setItem(m.WORLD_KEY,JSON.stringify(invalidRogueEnvelope));
const invalidRogueBytes=invalidRogue.getItem(m.WORLD_KEY),invalidRogueGame=home(invalidRogue);
assert.ok(invalidRogueGame.rogue.store.notice);assert.equal(invalidRogue.getItem(m.WORLD_KEY),invalidRogueBytes);
assert.equal(invalidRogueGame.rogue.store.recover().ok,false);
assert.equal(invalidRogue.getItem(m.WORLD_KEY),invalidRogueBytes);
console.log('PASS removed profession: two-path generation/loot, all legacy aliases, progress and item preservation, idempotent root/separate-key migration, expedition conversion, recoverable pills, stale snapshot cleanup, failed-write rollback.');
