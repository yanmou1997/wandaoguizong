import {seedDungeonClears} from './breakthrough-fixture.mjs';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';

await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',tsconfig:'tsconfig.check.json'});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const dir='temp/breakthrough-ceremony-review';fs.mkdirSync(dir,{recursive:true});
try{
 for(const [width,height] of [[512,1108],[375,600]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:4173/?full=1&capsule=1&view=disciple');
  await page.waitForSelector('html[data-ready="true"]');
  await page.evaluate(seedDungeonClears);
  await page.evaluate(()=>{
   const h=home,d=h.disciples.find('d1');
   h.adventure.state.training.d1={majorRealm:'foundation',stage:'late',cultivationExp:5100,cultivationExpRequired:5100,cultivationOverflow:0,breakthroughInsightBonus:0};
   d.trait='tribulationless_body';h.alchemy.state.stones=50000;h.alchemy.state.herbs=1000;
   h.lockUntil=0;h.activate('detail:d1');h.lockUntil=0;h.activate('cultivate:d1');h.lockUntil=0;h.activate('breakthrough:open');h.lockUntil=0;h.activate('breakthrough:begin');
  });
  assert.equal(await page.evaluate(()=>home.breakthroughResult?.success),true);
  const sample=async(index,label)=>{
   const data=await page.evaluate(()=>{const e=home.layout(),get=id=>e.find(v=>v.id===id);return {title:get('break-ritual-title')?.text,progress:get('break-ritual-progress')?.w,active:[0,1,2,3].find(i=>get('break-ritual-stage-'+i)?.fill==='#F9D684'),scene:get('break-scene-art')?.image,hasResult:e.some(v=>v.id==='success-paper'),capsuleSafe:get('break-ceremony-header')?.x+get('break-ceremony-header')?.w<=540};});
   assert.equal(data.scene,'breakthroughCeremony');assert.equal(data.active,index);assert.equal(data.hasResult,false);assert.ok(data.capsuleSafe);assert.ok(data.title.includes(label));
   await page.screenshot({path:`${dir}/${width}x${height}-stage-${index+1}.png`});return data;
  };
  const progress=[];progress.push((await sample(0,'引灵')).progress);
  for(const [index,label] of [[1,'淬脉'],[2,'冲关'],[3,'问道']]){
   await page.waitForFunction(index=>Math.floor((Date.now()-home.breakthroughAt)/1000)===index,index,{timeout:3000});
   await page.waitForTimeout(390);progress.push((await sample(index,label)).progress);
  }
  assert.ok(progress.every((value,i)=>i===0||value>progress[i-1]),'progress did not advance by stage');
  await page.waitForFunction(()=>Date.now()-home.breakthroughAt>=4350,null,{timeout:3000});
  const result=await page.evaluate(()=>{const e=home.layout(),get=id=>e.find(v=>v.id===id);return {scene:get('success-hero-art')?.image,title:get('success-title')?.text,hp:get('break-hp')?.text,attack:get('success-attack')?.text,button:get('success-continue')?.action};});
  assert.equal(result.scene,'breakthroughCeremony');assert.equal(result.title,'破境功成');assert.match(result.hp,/→/);assert.match(result.attack,/→/);assert.equal(result.button,'breakthrough:close-result');
  await page.screenshot({path:`${dir}/${width}x${height}-success.png`});
  await page.locator('[data-action="breakthrough:close-result"]').click();
  assert.equal(await page.evaluate(()=>home.breakthroughResult),null);
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS breakthrough ceremony: two phone sizes, real 1s × 4 stages, moving progress, shared image, result values, manual return.');
}finally{await browser.close();}
