import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {prepareStartup} from './prepare-startup.mjs';

const output=process.argv[2]??'build/wechatgame';
const scriptPath=path.join(output,'first-screen.js');
const out='docs/screenshots/startup-scroll-20261017';
fs.mkdirSync(out,{recursive:true});
prepareStartup(output);
const source=fs.readFileSync(scriptPath,'utf8');
prepareStartup(output);
assert.equal(fs.readFileSync(scriptPath,'utf8'),source,'preparation is idempotent');
assert.match(source,/^\/\/ Qingyun startup v3\b/,'build uses the artwork-capable first screen');
const artworkName=JSON.parse(source.match(/let bgName = ("[^\n]+?");/)[1]);
const artworkPath=path.resolve(output,artworkName);
assert.ok(artworkPath.startsWith(path.resolve(output)+path.sep),'first-screen artwork resolves inside the game package');
assert.ok(!artworkName.startsWith('subpackages/'),'artwork is available before subpackages mount');
const artworkData='data:image/jpeg;base64,'+fs.readFileSync(artworkPath).toString('base64');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
try{
 const errors=[],results=[];
 for(const failArtwork of [false,true]){
  const page=await browser.newPage({viewport:{width:390,height:844}});
  page.on('pageerror',e=>errors.push(e.message));
  await page.setContent('<style>body{margin:0}canvas{width:100vw;height:100vh;display:block}</style><canvas width="750" height="1623"></canvas>');
  await page.evaluate(({artworkName,artworkData,failArtwork})=>{
   window.canvas=document.querySelector('canvas');window.imageRequests=[];window.imageDraws=0;window.drawCount=0;window.decodedSize=null;window.mainContextTypes=[];
   const mainGetContext=canvas.getContext.bind(canvas);
   canvas.getContext=(type,...args)=>{mainContextTypes.push(type);return mainGetContext(type,...args);};
   window.wx={
    createCanvas:()=>{
     const offscreen=document.createElement('canvas'),getContext=offscreen.getContext.bind(offscreen);
     offscreen.getContext=(type,...args)=>{
      const ctx=getContext(type,...args);
      if(type==='2d'&&!ctx.startupInstrumented){
       ctx.startupInstrumented=true;const drawImage=ctx.drawImage.bind(ctx),save=ctx.save.bind(ctx),restore=ctx.restore.bind(ctx);let depth=0;
       ctx.save=()=>{if(depth++===0)drawCount++;return save();};ctx.restore=()=>{depth--;return restore();};
       ctx.drawImage=(image,...rest)=>{imageDraws++;decodedSize={width:image.naturalWidth,height:image.naturalHeight};return drawImage(image,...rest);};
      }
      return ctx;
     };
     return offscreen;
    },
    createImage:()=>{
     const image=new Image(),setSrc=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src').set;
     Object.defineProperty(image,'src',{set(value){
      imageRequests.push(value);
      if(value!==artworkName)throw new Error('Unexpected first-screen image path: '+value);
      if(failArtwork){queueMicrotask(()=>image.onerror?.(new Event('error')));return;}
      setSrc.call(image,artworkData);
     }});
     return image;
    },
   };
   window.module={exports:{}};
  },{artworkName,artworkData,failArtwork});
  await page.addScriptTag({content:source});
  await page.evaluate(async()=>{await module.exports.start('default','default','false');await module.exports.setProgress(.6);});
  await page.waitForTimeout(1100); // Measure ongoing effects after the opening light has faded.
  const before=await page.evaluate(()=>({progress,drawCount,imageDraws,imageRequests,decodedSize,mainContextTypes}));
  const still=await page.screenshot();
  await page.waitForTimeout(400);
  const moved=await page.screenshot({path:`${out}/wechat-first-screen${failArtwork?'-fallback':''}.png`});
  const after=await page.evaluate(()=>({progress,drawCount,imageDraws}));
  assert.ok(!still.equals(moved),'first-screen animation continues without progress callbacks');
  assert.ok(after.drawCount>before.drawCount,'WebGL background texture is refreshed during idle loading');
  assert.equal(after.progress,before.progress,'animation does not fabricate resource progress');
  assert.ok(before.progress>0&&before.progress<=.35,'pre-engine progress remains in its allotted stage');
  assert.deepEqual(before.imageRequests,[artworkName],'wx.createImage loads the actual packaged image path once');
  assert.ok(!before.mainContextTypes.includes('2d'),'engine main canvas remains WebGL-only');
  if(failArtwork)assert.equal(before.imageDraws,0,'failed decorative art uses the readable procedural fallback');
  else assert.ok(before.imageDraws>0&&before.decodedSize.width>=750&&before.decodedSize.height>=1000,'actual packaged JPEG is decoded and painted into the WebGL texture');
  await page.evaluate(async()=>{await module.exports.setProgress(.1);});
  assert.equal(await page.evaluate(()=>progress),before.progress,'late resource callbacks never move first-screen progress backwards');
  await page.evaluate(async()=>{await module.exports.end();});
  const ended=await page.evaluate(()=>({drawCount,bgReleased:bg===null}));
  await page.waitForTimeout(150);
  assert.equal(await page.evaluate(()=>drawCount),ended.drawCount,'teardown stops the animation loop');
  assert.equal(ended.bgReleased,true,'teardown releases the artwork canvas');
  results.push({failArtwork,...before,animatedFrames:after.drawCount-before.drawCount});
  await page.close();
 }
 assert.deepEqual(errors,[]);
 fs.writeFileSync(`${out}/wechat-verification.json`,JSON.stringify({artworkName,results,browserErrors:errors.length},null,2)+'\n');
 console.log('PASS WeChat first-screen: real packaged JPEG decoding, WebGL texture upload, held-progress motion, missing-art fallback, teardown, idempotent build patch.');
}finally{await browser.close();}
