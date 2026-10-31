import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import fs from 'node:fs';

// Default-suite coverage: shared startup logic and browser preview, with no Cocos build dependency.
const bundle=await build({entryPoints:['assets/scripts/ui/StartupView.ts'],bundle:true,platform:'node',format:'esm',write:false,tsconfig:'tsconfig.check.json'});
const {StartupProgress,startupView}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const progress=new StartupProgress();
for(let i=0;i<1000;i++)progress.tick(.016,.5,false,false);
assert.ok(progress.value<.68&&!progress.done,'slow requests never fake completion');
const previous=progress.value;progress.tick(.1,0,false,true);assert.equal(progress.value,previous);
for(let i=0;i<1000;i++)progress.tick(.016,1,false,false);
assert.ok(progress.value<1&&!progress.done,'finished requests still require a ready signal');
for(let i=0;i<50;i++)progress.tick(.016,1,true,false);
assert.equal(progress.done,true);
for(const height of [1125,1334,1623]){
 const items=startupView(height,.6,'画卷未能载入，请重新连接');
 const retry=items.find(e=>e.id==='startup-retry'),message=items.find(e=>e.id==='startup-state');
 assert.ok(retry&&message,'failed loading exposes its cause and recovery action');
 assert.ok(message.y+message.h<=retry.y,'failure message does not overlap retry');
 assert.ok(retry.x>=0&&retry.x+retry.w<=750&&retry.y>=0&&retry.y+retry.h<=height,'retry remains inside the screen');
}

await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',sourcemap:true,tsconfig:'tsconfig.check.json'});
const out='temp/startup-preview-review',url=process.env.PREVIEW_REVIEW_URL??'http://127.0.0.1:4173/';
fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const errors=[];
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 page.on('pageerror',error=>errors.push(error.message));
 let fail=true,requests=0;
 await page.route('**/assets/gameplay-art/home/backgrounds/sect-home-v2.jpg',async route=>{
  requests++;
  await new Promise(resolve=>setTimeout(resolve,250));
  await (fail?route.abort():route.continue());
 });
 await page.goto(url);
 await page.locator('#opening-retry').waitFor({state:'visible'});
 assert.ok(requests>0,'a required home artwork request was actually interrupted');
 assert.equal(await page.locator('#controls').evaluate(element=>element.inert),true);
 assert.equal(await page.locator('html').getAttribute('data-ready'),null);
 const beforeRetry=requests;
 await page.screenshot({path:`${out}/preview-retry.png`});
 fail=false;await page.locator('#opening-retry').click();
 await page.waitForSelector('html[data-ready="true"]');
 assert.ok(requests>beforeRetry,'retry requests the failed artwork again');
 assert.equal(await page.locator('#controls').evaluate(element=>element.inert),false);
 await page.waitForTimeout(400);
 await page.screenshot({path:`${out}/preview-home.png`});
 assert.deepEqual(errors,[]);
 console.log('PASS startup preview: real progress/readiness, responsive retry layout, blocked input, failed required artwork request and successful network retry.');
}finally{await browser.close();}
