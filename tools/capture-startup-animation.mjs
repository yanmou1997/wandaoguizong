import {build} from 'esbuild';
import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
const script=(await build({entryPoints:['assets/scripts/ui/StartupCanvas.ts'],bundle:true,write:false,format:'iife',globalName:'Boot'})).outputFiles[0].text;
const out='docs/screenshots/startup-animation-20261010';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage({viewport:{width:375,height:667}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setContent('<style>body{margin:0;background:#142f35}canvas{width:100vw;height:100vh}</style><canvas width="750" height="1334"></canvas>');
 await page.addScriptTag({content:script});
 await page.evaluate(()=>{window.draw=()=>Boot.drawStartupCanvas(document.querySelector('canvas'),.58);window.draw();});
 const a=await page.screenshot();
 await page.waitForTimeout(350);
 await page.evaluate(()=>window.draw());
 const b=await page.screenshot({path:out+'/loading.png'});
 if(a.equals(b))throw new Error('Animation did not move at fixed progress');
 for(const height of [600,844]){
  await page.setViewportSize({width:375,height});
  await page.evaluate(h=>{const c=document.querySelector('canvas');c.height=h*2;Boot.drawStartupCanvas(c,.58,'连接超时，请检查网络后重试');},height);
  await page.screenshot({path:out+'/retry-'+height+'.png'});
 }
 if(errors.length)throw new Error(errors.join('\n'));
 console.log('PASS: animated at fixed progress; portrait and short-screen retry rendered.');
}finally{await browser.close();}
