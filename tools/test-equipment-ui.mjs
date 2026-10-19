import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const bundle=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController';export * from './assets/scripts/progression/EquipmentData';export * from './assets/scripts/progression/ArtifactData';`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const storage=()=>{const values=new Map();return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};};
const fresh=()=>new m.HomeController(1334,192,68,storage());
const act=(h,a)=>{h.lockUntil=0;h.activate(a);};
const get=(h,id)=>h.layout().find(e=>e.id===id);
const equip=(h,slot,quality,level,id='d1')=>{h.rogue.store.state.profiles[id]??={growth:{bonusHp:0,bonusAttack:0,uses:{}},equipment:m.createEquipmentLoadout()};h.rogue.store.state.profiles[id].equipment[slot]={quality,level};};
function totals(h,id='d1'){
 const info=h.detailInfo(),snapshot=h.rogue.store.snapshot(id),base=h.rogue.store.equipmentBaseStats(id),bonus=m.equipmentStats(h.rogue.store.equipment(id),base);
 assert.equal(info.maxHp,snapshot.maxHp);assert.equal(info.attack,snapshot.attack);assert.deepEqual(info.equipmentBonuses,bonus);
 assert.equal(get(h,'detail-combat-value-0').text,'生命 '+snapshot.maxHp);assert.equal(get(h,'detail-combat-value-1').text,'攻击 '+snapshot.attack);
 assert.equal(get(h,'detail-combat-bonus-0').text,'装备 +'+bonus.bonusHp);assert.equal(get(h,'detail-combat-bonus-1').text,'装备 +'+bonus.bonusAttack);
}

// Actual controller mutations: each operation must agree with the live snapshot and preview.
{
 const h=fresh();act(h,'detail:d1');const loadout=h.rogue.store.equipment('d1');
 assert.deepEqual(loadout,m.createEquipmentLoadout());assert.equal(h.layout().filter(e=>e.action?.startsWith('equipment:open:')).length,6);
 assert.ok(!h.layout().some(e=>/^(detail-art$|detail-return$|detail-lock$|detail-more$|detail-menu-)/.test(e.id)));
 assert.equal(get(h,'detail-portrait').clipShape,'ellipse');totals(h);
 for(const slot of m.EQUIPMENT_SLOTS){assert.equal(get(h,'detail-equipment-'+slot+'-bonus').text,(slot==='weapon'?'攻击':'生命')+' +10%');act(h,'equipment:open:'+slot);assert.equal(h.equipmentSlot,slot);assert.equal(get(h,'equipment-current-bonus').text,(slot==='weapon'?'攻击':'生命')+' +10%');act(h,'equipment:close');assert.equal(h.selectedId,'d1');}
 h.alchemy.state.stones=10000;act(h,'equipment:open:weapon');const cost=m.equipmentUpgradeCost(loadout.weapon,'weapon'),before=h.rogue.store.snapshot('d1');
 const preview=get(h,'equipment-result').text;act(h,'equipment:upgrade');assert.equal(h.rogue.store.equipment('d1').weapon.level,2);assert.equal(h.alchemy.state.stones,10000-cost);
 assert.equal(preview,'弟子总攻击 '+before.attack+' → '+h.rogue.store.snapshot('d1').attack);act(h,'equipment:close');totals(h);
 equip(h,'weapon','白',10);h.alchemy.state.materials.spirit_crystal=5;act(h,'equipment:open:weapon');assert.equal(get(h,'equipment-next-bonus').text,'攻击 +29%');
 const oldStones=h.alchemy.state.stones;act(h,'equipment:breakthrough');assert.deepEqual(h.rogue.store.equipment('d1').weapon,{quality:'绿',level:1});assert.equal(h.alchemy.state.materials.spirit_crystal,0);assert.equal(h.alchemy.state.stones,oldStones);assert.equal(get(h,'equipment-confirm').action,'equipment:upgrade');
 h.tick(h.lockUntil);act(h,'equipment:close');totals(h);equip(h,'boots','红',10);act(h,'equipment:open:boots');assert.equal(get(h,'equipment-current-bonus').text,'生命 +114%');assert.equal(get(h,'equipment-confirm').disabled,true);
 const capped=JSON.stringify(h.rogue.store.state);act(h,'equipment:upgrade');act(h,'equipment:breakthrough');assert.equal(JSON.stringify(h.rogue.store.state),capped);
}
{
 const h=fresh();h.alchemy.state.stones=0;act(h,'detail:d2');act(h,'equipment:open:robe');assert.equal(get(h,'equipment-confirm').disabled,true);const before=JSON.stringify(h.rogue.store.state);act(h,'equipment:upgrade');assert.equal(JSON.stringify(h.rogue.store.state),before);
 act(h,'equipment:close');assert.equal(h.selectedId,'d2');equip(h,'robe','白',10,'d2');h.alchemy.state.materials.spirit_crystal=2;act(h,'equipment:open:robe');assert.equal(get(h,'equipment-confirm').disabled,true);assert.match(get(h,'equipment-cost').text,/淬灵晶 5.*持有 2/);
 for(const [action,screen] of [['equipment:explore','exploration'],['equipment:dungeon','dungeon']]){
  act(h,action);assert.equal(h.screen,screen);assert.deepEqual(h.equipmentReturn,{discipleId:'d2',slot:'robe'});assert.equal(get(h,'module-back').action,'equipment:return');
  act(h,'equipment:return');assert.equal(h.screen,'disciple');assert.equal(h.selectedId,'d2');assert.equal(h.equipmentSlot,'robe');assert.equal(h.equipmentReturn,null);
 }
 act(h,'equipment:close');assert.ok(h.adventure.setTeamMember('squad',0,'d2').ok);assert.ok(h.adventure.startExplore(0,Date.now(),0).ok);
 h.alchemy.state.stones=10000;act(h,'equipment:open:gloves');assert.equal(get(h,'equipment-confirm').disabled,true);assert.match(get(h,'equipment-confirm-label').text,/任务中/);const busy=JSON.stringify(h.rogue.store.state);act(h,'equipment:upgrade');assert.equal(JSON.stringify(h.rogue.store.state),busy);
 act(h,'equipment:close');act(h,'dismiss:d2');assert.equal(h.modal,null);assert.ok(h.disciples.find('d2'));assert.match(h.toast,/探索|试炼|归队/);
}
{
 const h=fresh();assert.ok(h.adventure.run(()=>{h.adventure.state.artifacts.push({uid:'a1',id:'sword_qingming_sword_box',quality:'紫',obtainedAt:1});h.adventure.state.nextArtifactSerial=2;return '法宝';}).ok);assert.ok(h.adventure.equipArtifact('d1','a1').ok);act(h,'detail:d1');
 assert.equal(get(h,'detail-artifact-no-upgrade-label').text,'不可强化');assert.match(get(h,'detail-artifact-active').text,/万剑出匣/);assert.match(get(h,'detail-artifact-cooldown').text,/手动施放.*47/);assert.match(get(h,'detail-artifact-passive').text,/16%/);
 assert.ok(!h.layout().some(e=>e.action?.startsWith('equipment:')&&e.id.startsWith('detail-artifact')));act(h,'equipment:open:artifact');assert.equal(h.equipmentSlot,null);
 act(h,'artifact:open');assert.equal(h.rogue.menu,'artifacts');act(h,'rogue:back');assert.equal(h.selectedId,'d1');totals(h);
 act(h,'dismiss:d1');assert.equal(get(h,'modal-confirm').action,'dismiss-unlock');act(h,'dismiss-unlock');assert.ok(h.disciples.find('d1'));assert.equal(h.disciples.find('d1').locked,false);assert.equal(get(h,'modal-confirm').action,'confirm-dismiss');
 act(h,'confirm-dismiss');assert.equal(h.disciples.find('d1'),undefined);assert.equal(h.adventure.state.artifacts.some(a=>a.uid==='a1'),true,'artifact survives dismissal');
 const solo=fresh();solo.disciples.state.disciples=[{...solo.disciples.find('d1'),locked:false}];act(solo,'detail:d1');act(solo,'dismiss:d1');assert.equal(solo.modal,null);assert.ok(solo.disciples.find('d1'));assert.match(solo.toast,/至少.*一名/);
}

// Real browser controls and live art, including both return paths and protected dismissal.
await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',tsconfig:'tsconfig.check.json'});
const folder=process.env.QINGYUN_TEST_SHOTS??'docs/screenshots/equipment-20261019/browser';fs.mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const errors=[];
try{
 for(const [width,height,name] of [[375,600,'short'],[375,667,'standard'],[375,812,'long'],[375,900,'tall']]){
  const page=await browser.newPage({viewport:{width,height}});page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:4173/?full=1&capsule=1&view=disciple');await page.waitForSelector('html[data-ready="true"]');
  const click=async action=>{await page.waitForFunction(()=>!home.equipmentBreakthrough);await page.evaluate(()=>{home.lockUntil=0;home.onChange();});await page.locator(`[data-action="${action}"]`).first().click();await page.waitForTimeout(200);};
  const shot=async label=>{await page.waitForTimeout(220);await page.screenshot({path:`${folder}/${name}-${label}.png`});};
  const geometry=async()=>{const result=await page.evaluate(()=>{const errors=[],items=home.layout(),bottom=home.height-home.bottom;for(const e of items.filter(e=>e.action&&e.action!=='blocked'))if(e.y+e.h>bottom+.01||e.x<-.01||e.x+e.w>750.01)errors.push(e.id);if(items.some(e=>/^(nav-|disciple-nav-)/.test(e.id)))errors.push('old bottom navigation');return errors;});assert.deepEqual(result,[],name+' safe areas');};
  await click('detail:d1');await geometry();assert.equal(await page.locator('[data-action^="equipment:open:"]').count(),6);await shot('detail-default');
  for(const slot of m.EQUIPMENT_SLOTS){await click('equipment:open:'+slot);assert.equal(await page.evaluate(()=>home.equipmentSlot),slot);await geometry();await click('equipment:close');assert.equal(await page.evaluate(()=>home.selectedId),'d1');}
  await page.evaluate(()=>{home.alchemy.state.stones=10000;home.onChange();});await click('equipment:open:weapon');await shot('upgrade');await click('equipment:upgrade');assert.equal(await page.evaluate(()=>home.rogue.store.equipment('d1').weapon.level),2);await click('equipment:close');
  await page.evaluate(()=>{home.rogue.store.state.profiles.d1.equipment.weapon={quality:'白',level:10};home.alchemy.state.materials.spirit_crystal=2;home.onChange();});await click('equipment:open:weapon');await geometry();await shot('breakthrough-shortage');
  assert.equal(await page.locator('[data-id="equipment-confirm"]').isDisabled(),true);
  for(const source of ['explore','dungeon']){await click('equipment:'+source);assert.equal(await page.locator('[data-id="module-back"]').getAttribute('data-action'),'equipment:return');await page.locator('[data-id="module-back"]').click();await page.waitForTimeout(240);assert.equal(await page.evaluate(()=>home.equipmentSlot),'weapon');assert.equal(await page.evaluate(()=>home.selectedId),'d1');}
  await page.evaluate(()=>{home.alchemy.state.materials.spirit_crystal=5;home.onChange();});await click('equipment:breakthrough');assert.deepEqual(await page.evaluate(()=>home.rogue.store.equipment('d1').weapon),{quality:'绿',level:1});await shot('breakthrough-success');await click('equipment:close');
  await click('dismiss:d1');assert.equal(await page.locator('[data-id="modal-confirm"]').getAttribute('data-action'),'dismiss-unlock');await shot('dismiss-protected');await click('dismiss-unlock');assert.ok(await page.evaluate(()=>home.disciples.find('d1')));await shot('dismiss-confirm');await click('close');
  await click('roster');await click('detail:d2');await click('equipment:open:weapon');assert.equal(await page.evaluate(()=>home.layout().find(e=>e.id==='equipment-name').text),'问道灵笔');await shot('scholar-weapon');await click('equipment:close');await click('roster');await click('detail:d3');await click('equipment:open:weapon');assert.equal(await page.evaluate(()=>home.layout().find(e=>e.id==='equipment-name').text),'问道灵笔');await shot('converted-scholar-weapon');await click('equipment:close');await click('roster');await click('detail:d1');
  await page.evaluate(()=>{home.rogue.store.state.profiles.d1.equipment=Object.fromEntries(['weapon','robe','trousers','shoulders','gloves','boots'].map((slot,i)=>[slot,{quality:['白','绿','蓝','紫','金','红'][i],level:[10,4,7,2,5,10][i]}]));home.adventure.state.artifacts=[{uid:'a1',id:'sword_qingming_sword_box',quality:'紫',obtainedAt:1}];home.adventure.state.nextArtifactSerial=2;home.disciples.find('d1').artifactId='a1';home.onChange();});
  assert.deepEqual(await page.evaluate(()=>['weapon','robe','trousers','shoulders','gloves','boots'].map(slot=>home.layout().find(e=>e.id==='detail-equipment-'+slot+'-rarity-label').text)),['凡品','良品','上品','极品','灵宝','至宝']);await geometry();await shot('six-rarities-artifact');
  await page.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
console.log('PASS equipment UI: six default slots, exact live stats, upgrades, rarity breakthrough, cap, resource/busy guards, source return paths, immutable artifacts, two-step dismissal, and four real-browser viewport reviews.');
