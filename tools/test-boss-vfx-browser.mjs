import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';

await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',sourcemap:true,tsconfig:'tsconfig.check.json'});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const folder='docs/screenshots/boss-vfx-20261022';await mkdir(folder,{recursive:true});
try{
 for(const [dungeon,realm,kinds,images,required] of [
  ['foundation','foundation',['tiger-pounce-impact','tiger-roar-impact'],['vfxTigerClaw','vfxTigerRoar'],3300],
  ['golden_core','golden_core',['dragon-lane-impact','dragon-impact'],['vfxDragonFlame','vfxDragonOrb'],6000],
  ['spirit_transformation','spirit_transformation',['bone-spike-impact'],['vfxBoneSpikes'],11400],
  ['integration','integration',['ancient-pillar-impact'],['vfxAncientLightning'],14100],
  ['tribulation','tribulation',['tribulation-thunder-impact'],['vfxThunderStrike'],16800],
  ['mahayana','mahayana',['final-strike-warning'],['vfxCelestialSword'],19500],
 ]){
  const page=await browser.newPage({viewport:{width:390,height:694},deviceScaleFactor:1}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&response.url().includes('/vfx-'))errors.push(`${response.status()} ${response.url()}`);});
  await page.goto('http://127.0.0.1:4173/?full&view=dungeon');await page.waitForSelector('html[data-ready="true"]');
  await page.evaluate(({dungeon,realm,required})=>{const old=home.adventure.cultivation('d1');home.adventure.state.training.d1={...old,majorRealm:realm,stage:'early',cultivationExp:0,cultivationExpRequired:required};home.rogue.action('rogue:dungeon:'+dungeon);home.onChange();home.rogue.layout(56,home.height-32,home.height);},{dungeon,realm,required});
  await page.waitForTimeout(450);
  const state=await page.evaluate(({dungeon,kinds,images})=>{
   home.rogue.action('rogue:start');const run=home.rogue.run;
   if(!run)return {error:'failed to start dungeon',message:home.rogue.message};
   run.time=run.dungeon.bossAt+1;run.bossSpawned=true;run.bossIntro=0;run.attackClock=Infinity;run.invulnerable=Infinity;
   for(const actor of run.enemies.items)actor.active=false;
   const boss=run.spawn('boss',0);boss.x=run.x+195;boss.y=run.y+45;boss.bornAt=0;
   for(const effect of run.effects.items)effect.active=false;
   if(dungeon==='mahayana')run.finalCast=null;
   for(const [index,kind] of kinds.entries()){
    const px=run.x+(index?85:-65),py=run.y+(index?135:-95);
    const effect=run.fx(kind,px,py,dungeon==='mahayana'?115:85,.65,0,px+140,py);effect.ttl=(dungeon==='foundation'||dungeon==='golden_core')?.52:.35;
   }
   run.update=()=>{};run.revision++;home.onChange();const items=home.rogue.world(home.height);
   return {painted:images.every(image=>items.some(item=>item.kind==='image'&&item.image===image)),duplicates:items.length-new Set(items.map(item=>item.id)).size};
  },{dungeon,kinds,images});
  assert.deepEqual(state,{painted:true,duplicates:0},`${dungeon} should display painted skill art`);
  await page.waitForTimeout(400);await page.screenshot({path:`${folder}/${dungeon}.png`});assert.deepEqual(errors,[],`${dungeon} image load errors`);await page.close();
 }
 console.log('PASS BOSS VFX browser: all six dungeons render painted attacks without missing textures.');
}finally{await browser.close();}
