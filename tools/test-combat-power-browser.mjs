import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';

await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',sourcemap:true,tsconfig:'tsconfig.check.json'});
const metrics=await build({stdin:{contents:"export {powerTextWidth} from './assets/scripts/ui/PowerFontData';",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false});
const {powerTextWidth}=await import('data:text/javascript;base64,'+Buffer.from(metrics.outputFiles[0].text).toString('base64'));
const output='temp/power-b-review';fs.mkdirSync(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}),errors=[];
try{
 for(const [width,height,name] of [[375,600,'short'],[375,667,'standard'],[390,844,'long'],[414,896,'wide']]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:4173/?full=1&capsule=1');await page.waitForSelector('html[data-ready="true"]');
  const settled=()=>page.waitForFunction(()=>Date.now()>=home.lockUntil);
  const click=async id=>{await settled();await page.locator(`button[data-id="${id}"]`).click();await settled();};
  if(await page.locator('button[data-id="modal-help-close"]').count())await click('modal-help-close');
  const shot=async screen=>{
   await page.waitForTimeout(300);
   const failures=await page.evaluate(()=>{
    const errors=[],items=home.layout(),ctx=document.createElement('canvas').getContext('2d');
    for(const e of items.filter(e=>/^(sect-power|roster-power-\d+|detail-power)/.test(e.id))){
     if(e.x<0||e.y<0||e.x+e.w>750.01||e.y+e.h>home.height-home.bottom+.01)errors.push(e.id+' outside safe area');
     if(e.kind!=='text')continue;
     if(e.font==='power')continue;
     ctx.font=e.font==='serif'?`${e.bold?'bold ':''}${e.size}px Georgia,serif`:`${e.size}px QingyunRosterText,serif`;
     if(ctx.measureText(e.text).width>e.w+.5)errors.push(`${e.id} text needs ${ctx.measureText(e.text).width}, has ${e.w}`);
     if(e.size>e.h+.5)errors.push(e.id+' clipped vertically');
    }
    return errors;
   });
   assert.deepEqual(failures,[],`${name} ${screen}`);
   for(const e of await page.evaluate(()=>home.layout().filter(e=>e.font==='power'))){assert.ok(powerTextWidth(e.text,e.size)<=e.w+.5,`${name} ${screen} ${e.id} overflows`);assert.ok(e.size<=e.h+.5,`${e.id} clipped vertically`);}
   await page.screenshot({path:`${output}/${screen}-${name}.png`});
  };
  await shot('home');await click('hotspot-disciple');await shot('roster');
  assert.match(await page.evaluate(()=>home.layout().find(e=>e.id==='roster-count').text),/4\s*\/\s*8/);
  await click('roster-open-0');await shot('detail');
  if(name==='long'){
   // A legal eight-character name and endgame values exercise the widest labels.
   await page.evaluate(()=>{home.disciples.find('d1').name='青云山海问道真人';const original=home.rogue.store.snapshot.bind(home.rogue.store);home.rogue.store.snapshot=id=>({...original(id),attack:123456,maxHp:987654});home.onChange();});
   await shot('detail-large');await click('disciple-header-back');await shot('roster-large');await click('disciple-header-back');await shot('home-large');
   await page.evaluate(()=>{home.disciples.state.tokens=20;while(home.disciples.state.disciples.length<8){const r=home.disciples.recruit(0);if(!r.ok)throw Error(r.message);}home.onChange();});
   assert.equal(await page.evaluate(()=>home.layout().find(e=>e.id==='recruit-label').text),'管理弟子');
   const before=await page.evaluate(()=>JSON.stringify(home.disciples.state));
   assert.equal(await page.evaluate(()=>home.disciples.recruit(1).ok),false);
   assert.equal(await page.evaluate(()=>JSON.stringify(home.disciples.state)),before);
   await click('recruit');assert.equal(await page.evaluate(()=>home.screen),'disciple');await click('roster-next');
   assert.equal(await page.evaluate(()=>home.layout().find(e=>e.id==='roster-page').text),'2 / 2');await shot('roster-full');
   await page.reload();await page.waitForSelector('html[data-ready="true"]');assert.equal(await page.evaluate(()=>home.disciples.state.disciples.length),8);
  }
  await page.close();
 }
 assert.deepEqual(errors,[]);console.log('PASS power browser: 16 screenshots, four phone sizes, real navigation, large values/long name, 8-member cap, pagination, no resource loss and reload.');
}finally{await browser.close();}
