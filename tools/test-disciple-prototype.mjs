import {build} from 'esbuild';
import assert from 'node:assert/strict';

const bundled=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController';export * from './assets/scripts/disciple/DiscipleData';export * from './assets/scripts/disciple/DiscipleView';export * from './assets/scripts/progression/RealmData';export * from './assets/scripts/progression/ArtifactData';`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const memory=()=>{const values=new Map();return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};};
const fresh=(height=1334,bottom=32)=>new m.HomeController(height,56,bottom,memory());
const act=(h,action)=>{h.lockUntil=0;h.activate(action);};
const item=(h,id)=>h.layout().find(e=>e.id===id);
const safeContent=h=>{
 const items=h.layout();
 assert.ok(!items.some(e=>/^(nav-|disciple-nav-)/.test(e.id)),'disciple routes must not restore bottom navigation');
 for(const e of items.filter(e=>e.action&&e.action!=='blocked'))assert.ok(e.y+e.h<=h.height-h.bottom+.01,`${e.id} enters the bottom safe area`);
};
const ids=h=>h.visibleRoster().map(d=>d.id);
const late=()=>({majorRealm:'golden_core',stage:'late',cultivationExp:7800,cultivationExpRequired:7800,cultivationOverflow:0,breakthroughInsightBonus:0});

// Profession and status form an intersection, and exploring excludes other jobs.
{
 const h=fresh(),activity={d1:m.ActivityState.EXPLORING,d2:m.ActivityState.ALCHEMY,d3:m.ActivityState.IDLE,d4:m.ActivityState.IDLE};
 h.adventure.activityState=id=>activity[id];
 act(h,'nav:disciple');act(h,'filter:剑修');assert.deepEqual(ids(h),['d1','d4']);
 act(h,'filter:游历中');assert.deepEqual(ids(h),['d1']);
 assert.match(item(h,'roster-count').text,/4\s*\/\s*30/,'roster capacity uses the total membership');
 act(h,'filter:儒修');assert.deepEqual(ids(h),[]);assert.ok(item(h,'roster-empty'));
 act(h,'filter:全部');assert.equal(h.stateFilter,'游历中');assert.deepEqual(ids(h),['d1']);
 act(h,'filter:游历中');assert.equal(h.stateFilter,'全部');assert.equal(ids(h).length,4);
 act(h,'filter:空闲');act(h,'filter:剑修');assert.deepEqual(ids(h),['d4']);
 h.adventure.state.training.d1=late();h.adventure.state.training.d4=late();
 act(h,'filter:可突破');assert.deepEqual(ids(h),['d4'],'busy disciples do not claim to be ready for an action');
 h.filter='全部';assert.equal(h.pathFilter,'全部');assert.equal(h.stateFilter,'全部');
 assert.deepEqual(m.sortedRoster(h.disciples.state.disciples,'游历中','入门',{},id=>activity[id]).map(d=>d.id),['d1']);
}

// Full-screen disciple pages must not leave covered home controls interactive.
for(const [height,bottom] of [[1200,32],[1334,16],[1624,68]]){
 const h=fresh(height,bottom);act(h,'nav:disciple');
 for(const action of ['resource','settings','training:open'])assert.equal(h.layout().some(e=>e.action===action),false,`hidden ${action} on roster`);
 assert.equal(item(h,'disciple-scene-bg').h,height);
 safeContent(h);assert.equal(item(h,'disciple-header-back').action,'nav:home');
 act(h,'detail:d2');safeContent(h);
 act(h,'cultivate:d2');assert.equal(item(h,'disciple-scene-bg').h,height);safeContent(h);
 assert.equal(h.layout().some(e=>e.action==='resource'),false);
 act(h,'training:resources');assert.equal(h.modal.title,'修行资源');assert.ok(h.modal.body.includes(String(h.alchemy.state.stones)));
 act(h,'nav:home');assert.equal(h.training,true,'resource modal blocks navigation behind it');
 act(h,'close');act(h,'training:back');assert.equal(h.selectedId,'d2');
 h.adventure.state.training.d2=late();act(h,'cultivate:d2');act(h,'breakthrough:open');
 assert.equal(item(h,'disciple-scene-bg').h,height);safeContent(h);
 act(h,'breakthrough:back');act(h,'training:back');assert.equal(h.selectedId,'d2');
 act(h,item(h,'disciple-header-back').action);assert.equal(h.selectedId,'');safeContent(h);
 act(h,item(h,'disciple-header-back').action);assert.equal(h.screen,'home');
}

// More exposes choices and keeps existing protection, task, and confirmation guards.
{
 const h=fresh();act(h,'detail:d1');
 assert.equal(item(h,'detail-more').action,'detail:more');
 for(const action of ['detail:portrait','detail:biography'])assert.ok(h.layout().some(e=>e.action===action));
 act(h,'detail:technique');assert.match(h.modal.title,/功法/);assert.match(h.modal.body,/剑修/);act(h,'close');
 act(h,'detail:more');assert.equal(h.modal.kind,'options');
 assert.ok(item(h,'modal-option-lock'));assert.ok(item(h,'modal-option-dismiss'));
 act(h,'dismiss:d1');assert.equal(h.modal.kind,'options');assert.match(h.toast,/保护/);
 act(h,'lock:d1');assert.equal(h.disciples.find('d1').locked,false);assert.equal(h.modal.kind,'options');
 act(h,'dismiss:d1');assert.equal(h.modal.kind,'dismiss');act(h,'close');assert.ok(h.disciples.find('d1'));
 act(h,'detail:portrait');assert.equal(h.modal.kind,'portrait');assert.equal(item(h,'modal-disciple-portrait').image,h.disciples.find('d1').appearanceId);
 act(h,'lock:d1');assert.equal(h.disciples.find('d1').locked,false,'portrait only permits close');
 act(h,'close');act(h,'detail:biography');assert.equal(h.modal.kind,'biography');assert.match(item(h,'modal-record').text,/82/);assert.match(item(h,'modal-trait').text,/剑心通明/);
 act(h,'close');assert.ok(h.adventure.setTeamMember('squad',0,'d1').ok);assert.ok(h.adventure.startExplore(0,Date.now(),0).ok);
 act(h,'detail:more');act(h,'dismiss:d1');assert.equal(h.modal.kind,'options');assert.ok(h.disciples.find('d1'));assert.match(h.toast,/探索|试炼|归队/);
}

// The dossier follows the actual equipped artifact and restores the originating disciple.
{
 const h=fresh();assert.ok(h.adventure.run(()=>{h.adventure.state.artifacts.push({uid:'a1',id:'sword_zhaxian_token',quality:'金',obtainedAt:1000});h.adventure.state.nextArtifactSerial=2;return '法宝入库';}).ok);
 assert.ok(h.adventure.equipArtifact('d1','a1').ok);act(h,'detail:d1');
 assert.equal(item(h,'artifact-slot-label').text,'灵宝 · 斩仙剑令');
 assert.ok(item(h,'artifact-slot-effect').text.includes('对精英及首领伤害 +16%'));
 assert.deepEqual(item(h,'detail-artifact-model').crop,m.artifactArtCrop('sword_zhaxian_token'));
 assert.equal(item(h,'detail-artifact-model').opacity,1);
 act(h,'artifact:open');assert.equal(h.rogue.selected,'d1');assert.equal(h.rogue.menu,'artifacts');
 act(h,'rogue:back');assert.equal(h.selectedId,'d1');assert.equal(h.screen,'disciple');
 assert.ok(h.adventure.equipArtifact('d1',null).ok);assert.equal(item(h,'artifact-slot-label').text,'法宝 · 尚未装备');assert.equal(item(h,'detail-artifact-model').opacity,0);assert.equal(item(h,'detail-artifact-empty').opacity,1);
}

console.log('PASS disciple prototype: independent filters, live total count, safe-area route bounds, covered control removal, resource flow, portrait/biography, artifact details, and protected/task dismissal confirmation.');
