import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {reviewExploration} from './exploration-runtime-review.mjs';
await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',sourcemap:true,tsconfig:'tsconfig.check.json'});
const folder='temp/exploration-final-review';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true}),errors=[],missing=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))missing.push(r.url());});
 const boot=async(reload=false)=>{if(!reload)await page.goto('http://127.0.0.1:4173/?full&capsule&view=exploration');await page.waitForSelector('html[data-ready="true"]',{timeout:60000});await page.evaluate(()=>window.reviewHome=window.home);};
 const tested=await reviewExploration(page,{folder,boot});
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log('PASS exploration Canvas: '+tested+'. Screenshots: '+folder);
}finally{await browser.close();}
