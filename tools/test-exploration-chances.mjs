import assert from 'node:assert/strict';
import {build} from 'esbuild';

const bundle=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController';export * from './assets/scripts/progression/ExplorationChances';export * from './assets/scripts/app/ExplorationShare';`,resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false,tsconfig:'tsconfig.check.json'});
const {HomeController,MAX_EXPLORATION_CHANCES:cap,EXPLORATION_RECOVERY_MS:interval,requestExplorationShare}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const originalNow=Date.now,originalWx=globalThis.wx;
const base=1_800_000_000_000;
let now=base;
Date.now=()=>now;
const disk=()=>{const data=new Map();return {data,fail:false,writes:0,getItem:k=>data.get(k)??null,setItem(k,v){if(this.fail)throw Error('storage full');this.writes++;data.set(k,v);}};};
const fresh=(storage=disk())=>{const h=new HomeController(1334,185,65,storage);h.screen='exploration';assert.ok(h.adventure.setTeamMember('squad',0,'d1').ok);return {h,a:h.adventure,storage};};
const finish=a=>{now=a.state.expedition.endsAt;assert.ok(a.collectExplore(now).ok);};
const core=h=>JSON.stringify([h.adventure.state,h.disciples.state,h.alchemy.state]);
const settle=()=>new Promise(resolve=>setImmediate(resolve));
const platform=()=>{
 const hide=new Set(),show=new Set();
 return {calls:0,fail:false,hide,show,shareAppMessage(options){this.calls++;assert.ok(options.title.includes('万道归宗录'));if(this.fail)throw Error('unavailable');},onHide:fn=>hide.add(fn),offHide:fn=>hide.delete(fn),onShow:fn=>show.add(fn),offShow:fn=>show.delete(fn),leave(){for(const fn of [...hide])fn();},resume(){for(const fn of [...show])fn();}};
};

try{
 assert.equal(cap,5);
 // Both departure entrances consume one chance. A rejected departure consumes nothing.
 {
  now=base;const {h,a,storage}=fresh();
  assert.deepEqual(a.explorationChances(),{count:5,nextRecoveryAt:0});
  assert.equal(a.startExplore(7,now,0).ok,false);assert.equal(a.explorationChances().count,5);
  h.activate('explore:start');assert.ok(a.state.expedition);assert.deepEqual(a.explorationChances(),{count:4,nextRecoveryAt:base+interval});
  const before=core(h);assert.equal(a.startExplore(0,now,0).ok,false);assert.equal(core(h),before);
  for(let remaining=3;remaining>=0;remaining--){
   finish(a);h.lockUntil=0;h.activate('explore:again');assert.ok(a.state.expedition);assert.deepEqual(a.explorationChances(),{count:remaining,nextRecoveryAt:base+interval});
   h.clockNow=now;assert.equal(h.layout().find(e=>e.id==='explore-share-label').text,'转发 +1 次','sharing stays available below the five-chance cap');
  }
  finish(a);h.lockUntil=0;h.activate('explore:again');assert.equal(a.state.expedition,null);assert.match(h.toast,/探索机会不足/);
  h.clockNow=now;let items=h.layout();assert.equal(items.find(e=>e.id==='explore-chances-count').text,'探索机会 0/5');assert.equal(items.find(e=>e.id==='explore-main').action,'explore:chance-empty');
  const writes=storage.writes;for(let i=0;i<20;i++)a.explorationChances(now+i);assert.equal(storage.writes,writes,'countdown reads do not write saves');
  now=base+interval-1;assert.equal(a.explorationChances().count,0);
  now++;assert.deepEqual(a.explorationChances(),{count:1,nextRecoveryAt:base+2*interval});
  h.tick(now);items=h.layout();assert.equal(items.find(e=>e.id==='explore-chances-count').text,'探索机会 1/5');assert.equal(items.find(e=>e.id==='explore-main').action,'explore:start');
  const resumed=new HomeController(1334,185,65,storage);assert.deepEqual(resumed.adventure.explorationChances(),{count:1,nextRecoveryAt:base+2*interval});
  now=base+2*interval;assert.deepEqual(resumed.adventure.explorationChances(),{count:2,nextRecoveryAt:base+3*interval});
  now=base+5*interval;assert.deepEqual(resumed.adventure.explorationChances(),{count:5,nextRecoveryAt:0});
  now+=10*interval;assert.equal(new HomeController(1334,185,65,storage).adventure.explorationChances().count,5,'offline recovery never exceeds the cap');
 }
 // Sharing preserves a partial recovery timer, stops at capacity and is idempotent.
 {
  now=base;const {a}=fresh();for(let i=0;i<5;i++){assert.ok(a.startExplore(0,now,0).ok);finish(a);}
  const deadline=a.state.explorationChances.nextRecoveryAt;
  assert.ok(a.grantExplorationChance(now,'share:1').ok);assert.deepEqual(a.explorationChances(),{count:1,nextRecoveryAt:deadline});
  assert.equal(a.grantExplorationChance(now,'share:1').ok,false);assert.equal(a.explorationChances().count,1);
  for(let i=2;i<=5;i++){assert.ok(a.grantExplorationChance(now,'share:'+i).ok);assert.deepEqual(a.explorationChances(),{count:i,nextRecoveryAt:i===5?0:deadline});}
  const full=a.grantExplorationChance(now,'share:6');assert.equal(full.ok,false);assert.match(full.message,/最多存储 5 次/);
  now+=100;assert.ok(a.startExplore(0,now,0).ok);assert.equal(a.state.explorationChances.nextRecoveryAt,now+interval,'full capacity discards banked recovery time');
  const before=JSON.stringify(a.state);assert.equal(a.startExplore(0,now-interval,0).ok,false);assert.equal(JSON.stringify(a.state),before);
 }
 // Save failures roll back chance changes and action reservations, allowing a safe retry.
 {
  now=base;const {h,a,storage}=fresh(),before=core(h);storage.fail=true;
  assert.equal(a.startExplore(0,now,0,'failed:departure').ok,false);assert.equal(core(h),before);
  storage.fail=false;assert.ok(a.startExplore(0,now,0,'failed:departure').ok);finish(a);
  const afterTrip=core(h);storage.fail=true;assert.equal(a.grantExplorationChance(now,'failed:share').ok,false);assert.equal(core(h),afterTrip);
  storage.fail=false;assert.ok(a.grantExplorationChance(now,'failed:share').ok);assert.equal(a.explorationChances().count,5);
  const stale=new HomeController(1334,185,65,storage);assert.ok(a.startExplore(0,now,0).ok);
  const staleBefore=core(stale);assert.equal(stale.adventure.startExplore(0,now,0).ok,false);assert.equal(core(stale),staleBefore);
 }
 // Saves without chance records receive five once; existing trips survive the migration.
 {
  now=base;const {a,storage}=fresh();assert.ok(a.startExplore(0,now,0).ok);
  const world=JSON.parse(storage.getItem('qingyun.world.v1')),saved=JSON.parse(world.values['qingyun.adventure.v1']),job=saved.expedition;
  delete saved.explorationChances;world.values['qingyun.adventure.v1']=JSON.stringify(saved);storage.setItem('qingyun.world.v1',JSON.stringify(world));
  const migrated=new HomeController(1334,185,65,storage);assert.equal(migrated.adventure.notice,'');assert.equal(migrated.adventure.explorationChances().count,5);assert.deepEqual(migrated.adventure.state.expedition,job);
  finish(migrated.adventure);assert.ok(migrated.adventure.startExplore(0,now,0).ok);assert.equal(new HomeController(1334,185,65,storage).adventure.explorationChances().count,4,'reload does not reissue migration chances');
  for(const invalid of [null,{count:6,nextRecoveryAt:0},{count:3,nextRecoveryAt:0},{count:-1,nextRecoveryAt:1},{count:1,nextRecoveryAt:0},{count:5,nextRecoveryAt:10},{count:1.5,nextRecoveryAt:10}]){
   const bad=disk(),snapshot=JSON.parse(storage.getItem('qingyun.world.v1')),save=JSON.parse(snapshot.values['qingyun.adventure.v1']);save.explorationChances=invalid;snapshot.values['qingyun.adventure.v1']=JSON.stringify(save);const raw=JSON.stringify(snapshot);bad.setItem('qingyun.world.v1',raw);
   assert.ok(new HomeController(1334,185,65,bad).adventure.notice);assert.equal(bad.getItem('qingyun.world.v1'),raw);
  }
 }
 // Formerly full 2/2 saves keep their balance and gain a recovery timer exactly once.
 {
  now=base;const {a,storage}=fresh();assert.ok(a.startExplore(0,now,0).ok);
  const snapshot=JSON.parse(storage.getItem('qingyun.world.v1')),save=JSON.parse(snapshot.values['qingyun.adventure.v1']),job=save.expedition;
  save.explorationChances={count:2,nextRecoveryAt:0};snapshot.values['qingyun.adventure.v1']=JSON.stringify(save);storage.setItem('qingyun.world.v1',JSON.stringify(snapshot));
  const upgraded=new HomeController(1334,185,65,storage);upgraded.screen='exploration';assert.equal(upgraded.adventure.notice,'');assert.deepEqual(upgraded.adventure.state.expedition,job);
  assert.deepEqual(upgraded.adventure.explorationChances(),{count:2,nextRecoveryAt:base+interval});
  assert.equal(upgraded.layout().find(e=>e.id==='explore-share-label').text,'转发 +1 次');
  now=base+interval/2;assert.deepEqual(new HomeController(1334,185,65,storage).adventure.explorationChances(),{count:2,nextRecoveryAt:base+interval},'reload does not restart the migrated timer');
  now=base+interval;assert.deepEqual(new HomeController(1334,185,65,storage).adventure.explorationChances(),{count:3,nextRecoveryAt:base+2*interval});
  now=base+3*interval;assert.deepEqual(new HomeController(1334,185,65,storage).adventure.explorationChances(),{count:5,nextRecoveryAt:0});
  save.explorationChances={count:1,nextRecoveryAt:base+interval};snapshot.values['qingyun.adventure.v1']=JSON.stringify(save);const partial=disk();partial.setItem('qingyun.world.v1',JSON.stringify(snapshot));
  now=base+interval/2;assert.deepEqual(new HomeController(1334,185,65,partial).adventure.explorationChances(),{count:1,nextRecoveryAt:base+interval},'partial legacy balances preserve the existing deadline');
  now=base+2*interval;assert.deepEqual(new HomeController(1334,185,65,partial).adventure.explorationChances(),{count:3,nextRecoveryAt:base+3*interval},'offline recovery continues past the former cap');
 }
 // Real platform bridge: a repeated show or double tap cannot grant additional rewards.
 {
  now=base;const {h,a,storage}=fresh(),wx=platform();globalThis.wx=wx;
  for(let i=0;i<3;i++){assert.ok(a.startExplore(0,now,0).ok);finish(a);}
  h.activate('explore:share');h.activate('explore:share');assert.equal(wx.calls,1);assert.equal(h.explorationSharing,true);
  wx.resume();await settle();assert.equal(a.explorationChances().count,2,'ordinary foreground event is not a completed share attempt');
  wx.leave();wx.resume();wx.resume();await settle();assert.equal(a.explorationChances().count,3);assert.equal(h.explorationSharing,false);assert.equal(wx.show.size,0);assert.equal(wx.hide.size,0);
  assert.ok(a.grantExplorationChance(now,'fill:4').ok);assert.ok(a.grantExplorationChance(now,'fill:5').ok);
  h.activate('explore:share');assert.equal(wx.calls,1,'full capacity does not open sharing');
  assert.ok(a.startExplore(0,now,0).ok);finish(a);
  h.activate('explore:share');wx.leave();storage.fail=true;wx.resume();await settle();assert.equal(a.explorationChances().count,4);assert.match(h.toast,/重试领取/);
  storage.fail=false;h.activate('explore:share');await settle();assert.equal(wx.calls,2,'saving a pending reward can retry without another share');assert.equal(a.explorationChances().count,5);
  assert.ok(a.startExplore(0,now,0).ok);finish(a);wx.fail=true;h.activate('explore:share');await settle();assert.equal(a.explorationChances().count,4);assert.equal(h.explorationSharing,false);assert.equal(wx.show.size,0);assert.equal(wx.hide.size,0);
  delete globalThis.wx;h.activate('explore:share');await settle();assert.equal(a.explorationChances().count,4);assert.match(h.toast,/微信小游戏/);
  assert.equal(await requestExplorationShare({}), 'unavailable');
 }
 console.log('PASS exploration chances: 5-use cap, both departure paths, exact 30-minute recovery, legacy 2/2 migration, offline/reload, timer preservation, save rollback, duplicate/stale writes and WeChat return flow.');
}finally{Date.now=originalNow;if(originalWx===undefined)delete globalThis.wx;else globalThis.wx=originalWx;}
