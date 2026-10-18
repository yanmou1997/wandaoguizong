import {chromium} from 'playwright';
import {build} from 'esbuild';
import assert from 'node:assert/strict';
import fs from 'node:fs';

await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',tsconfig:'tsconfig.check.json'});
fs.mkdirSync('temp',{recursive:true});const dir=fs.mkdtempSync('temp/disciple-phone-review-');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const errors=[];
try{
 for(const [width,height,name] of [[375,600,'short'],[375,667,'standard'],[390,844,'long'],[414,896,'wide']]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4173/?full=1&capsule=1&view=disciple');await page.waitForSelector('html[data-ready="true"]');await page.waitForTimeout(250);
  const act=async action=>{await page.evaluate(action=>{home.lockUntil=0;home.activate(action);},action);await page.waitForTimeout(150);};
  const check=async screen=>{
   const problems=await page.evaluate(()=>{
    const items=home.layout(),contentBottom=home.height-home.bottom,errors=[];
    if(items.some(e=>/^(nav-|disciple-nav-)/.test(e.id)))errors.push('bottom navigation returned');
    const controls=items.filter(e=>e.action&&e.action!=='blocked');
    for(const e of controls){if(e.y+e.h>contentBottom+.01)errors.push(e.id+' enters bottom safe area');if(e.x<0||e.x+e.w>750.01)errors.push(e.id+' outside width');}
    for(const e of items.filter(e=>e.action&&e.action!=='blocked')){
     const hit=e.hit??e;
     if(hit.w<=0||hit.h<=0||hit.x>e.x+.01||hit.y>e.y+.01||hit.x+hit.w<e.x+e.w-.01||hit.y+hit.h<e.y+e.h-.01)errors.push(e.id+' touch area excludes visible control');
     if(!/^(modal-|picker-)/.test(e.id)&&hit.y+hit.h>contentBottom+.01)errors.push(e.id+' touch area enters bottom safe area');
    }
    const ring=items.find(e=>e.id==='training-realm-ring-0'||e.id==='break-chance-ring');
    if(ring&&Math.abs(ring.w-ring.h)>.01)errors.push('stretched circular badge');
    for(let i=0;i<4;i++){
     const card=items.find(e=>e.id==='roster-card-'+i);if(!card)continue;
     for(const e of items.filter(e=>new RegExp(`^roster-(name|motto|stat-(label|value|icon))-${i}(?:-|$)`).test(e.id)))if(e.y+e.h>card.y+card.h-3)errors.push(e.id+' clipped by card frame');
    }
    for(const e of items.filter(e=>e.kind==='text'&&e.text?.includes('\n'))){if((e.text.split('\n').length-1)*(e.lineHeight??e.size*1.5)+e.size>e.h+.01)errors.push(e.id+' clipped multiline');}
    return errors;
   });
   assert.deepEqual(problems,[],name+' '+screen);
   await page.screenshot({path:`${dir}/${screen}-phone-${name}.png`});
  };
  await check('roster');await act('detail:d1');await check('detail-male');
  assert.equal(await page.evaluate(()=>home.layout().some(e=>e.id==='detail-artifact-model')),false);
  assert.equal(await page.evaluate(()=>home.layout().find(e=>e.id==='detail-artifact-empty-title').text),'法宝 · 尚未装备');
  assert.equal(await page.evaluate(()=>home.layout().filter(e=>e.action?.startsWith('equipment:open:')).length),6);
  await act('cultivate:d1');await check('training-male');
  await act('nav:disciple');assert.equal(await page.evaluate(()=>home.training),false);
  await act('detail:d2');await check('detail-female');await act('cultivate:d2');await check('training-female');
  await page.evaluate(()=>{home.adventure.state.training.d2={majorRealm:'nascent_soul',stage:'late',cultivationExp:10500,cultivationExpRequired:10500,cultivationOverflow:0,breakthroughInsightBonus:.05};home.alchemy.state.stones=36053;home.alchemy.state.herbs=644;home.alchemy.state.inventory.break.良品=1;home.onChange();});
  await act('breakthrough:open');await check('breakthrough-female');
  await act('breakthrough:pill:2');assert.equal(await page.evaluate(()=>home.layout().find(e=>e.id==='break-pill-label-0').color),'#183C3B');
  await act('breakthrough:back');await act('training:back');await act('nav:disciple');
  await page.locator('button[data-id="disciple-header-back"]').click();
  assert.equal(await page.evaluate(()=>home.screen),'home','roster header returns home without a bottom navigation');
  await page.close();
 }
 assert.deepEqual(errors,[]);
 console.log('PASS 24 phone screenshots: four viewport sizes, WeChat top/bottom insets, footer-free male/female pages, circular badges, multiline labels, empty artifact, pill selection and visible home return.');
}finally{await browser.close();}
