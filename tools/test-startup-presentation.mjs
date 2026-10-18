import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const out='docs/screenshots/startup-scroll-20261017';
const artworkPath='assets/resources/startup/immortal-scroll.jpg';
const sizes=[[375,600],[375,667],[375,844],[750,1334],[1280,720]];
const source=`export {StartupProgress,startupView} from './assets/scripts/ui/StartupView';
export {drawStartupCanvas} from './assets/scripts/ui/StartupCanvas';`;

/** Tests the shared opening and packaged artwork without a server or Cocos build. */
export async function verifyStartupPresentation({recordVideo=false}={}){
  const [moduleBuild,browserBuild]=await Promise.all([
    build({stdin:{contents:source,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'esm',platform:'node',tsconfig:'tsconfig.check.json'}),
    build({stdin:{contents:source,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'iife',globalName:'Boot',tsconfig:'tsconfig.check.json'}),
  ]);
  const {StartupProgress,startupView}=await import('data:text/javascript;base64,'+Buffer.from(moduleBuild.outputFiles[0].text).toString('base64'));

  const progress=new StartupProgress();
  for(let i=0;i<6000;i++)progress.tick(.016,.5,false,false);
  assert.ok(progress.value<1&&!progress.done,'waiting for downloads never completes by elapsed time');
  const stalled=progress.value;
  for(let i=0;i<100;i++)progress.tick(.016,.1,false,true);
  assert.equal(progress.value,stalled,'failed or regressed resource counts do not move progress backwards');
  for(let i=0;i<1000;i++)progress.tick(.016,1,false,false);
  assert.ok(progress.value<1&&!progress.done,'all transfer callbacks still require the ready signal');
  for(let i=0;i<1000;i++)progress.tick(.016,1,true,true);
  assert.ok(progress.value<1&&!progress.done,'a failed request cannot complete even if readiness is set');
  for(let i=0;i<100;i++)progress.tick(.016,1,true,false);
  assert.equal(progress.done,true,'successful readiness completes the opening');
  const abrupt=new StartupProgress();abrupt.tick(60,1,true,false);
  assert.equal(abrupt.done,false,'a long background frame cannot instantly skip the opening');

  const nodeCounts=[];
  for(const [width,height] of sizes){
    const h=750*height/width;
    const baseline=startupView(h,.58,'',false,12);
    const ids=baseline.map(e=>e.id);
    assert.equal(new Set(ids).size,ids.length,'opening nodes have unique ids');
    assert.equal(baseline.find(e=>e.id==='startup-art')?.image,'startupScene','opening uses its packaged scene');
    assert.match(baseline.find(e=>e.id==='startup-status')?.text??'',/正在踏入仙途/,'ordinary loading explains its state');
    for(const e of baseline){
      assert.ok([e.x,e.y,e.w,e.h,e.opacity??1,...(e.points??[])].every(Number.isFinite),e.id+' geometry is finite');
      assert.ok(e.w>=0&&e.h>=0,e.id+' size is nonnegative');
      if(e.points)assert.ok(e.points.length>=6&&e.points.length%2===0,e.id+' polygon has coordinate pairs');
    }
    for(const t of [0,.016,.65,5,40,400]){
      const frame=startupView(h,.58,'',false,t);
      assert.deepEqual(frame.map(e=>e.id),ids,'animation reuses the same node ids and count');
    }
    for(const p of [0,.01,.35,.99,1])assert.deepEqual(startupView(h,p,'',true,12).map(e=>e.id),ids,'progress and slow state preserve the scene');
    const later=startupView(h,.58,'',false,12.65);
    assert.ok(baseline.some((e,i)=>JSON.stringify([e.x,e.y,e.points,e.opacity])!==JSON.stringify([later[i].x,later[i].y,later[i].points,later[i].opacity])),'scene effects move while progress is held');
    const fill=p=>startupView(h,p,'',false,12).find(e=>e.id==='startup-progress-fill');
    const low=fill(.1),high=fill(.9);
    assert.ok(low&&high&&low.w<high.w,'resource completion grows the continuous progress fill');
    assert.ok(fill(.501).w>fill(.5).w,'small resource increments produce a continuous fill');
    assert.equal(startupView(h,.58,'',false,400).find(e=>e.id==='startup-progress-fill').w,fill(.58).w,'elapsed animation time never grows the progress fill');
    assert.deepEqual(fill(-1),fill(0),'negative progress stays at the empty state');
    assert.deepEqual(fill(2),fill(1),'excess progress stays at the complete state');
    const full=fill(1);
    assert.ok(full.x>=0&&full.x+full.w<=750&&full.y>=0&&full.y+full.h<=h,'progress fill stays inside the screen');
    const status=baseline.find(e=>e.id==='startup-status');
    assert.ok(status.x>=0&&status.x+status.w<=750&&status.y>=0&&status.y+status.h<=h,'loading status stays inside the screen');
    const fallback=startupView(h,.58,'',false,12,false);
    assert.ok(fallback.some(e=>e.kind==='text'&&/万道归宗录/.test(e.text??'')),'missing artwork retains the game title');
    assert.ok(fallback.some(e=>e.id==='startup-status'&&e.text),'missing artwork retains readable loading status');

    const failure=startupView(h,.58,'连接超时，请检查网络后重试',true,12);
    const retry=failure.find(e=>e.action==='page:retry'),label=failure.find(e=>e.id==='startup-retry-label'),message=failure.find(e=>e.id==='startup-state');
    assert.ok(retry&&label&&message,'failure has a readable retry action');
    for(const e of [retry,label,message])assert.ok(e.x>=0&&e.y>=0&&e.x+e.w<=750&&e.y+e.h<=h,e.id+' stays inside '+width+'x'+height);
    assert.ok(message.y+message.h<=retry.y,'failure reason and retry remain separate');
    assert.deepEqual([label.x,label.y,label.w,label.h],[retry.x,retry.y,retry.w,retry.h],'retry label matches its hit target');
    const failedIds=failure.map(e=>e.id);
    for(const t of [0,.65,40])assert.deepEqual(startupView(h,.58,'连接超时，请检查网络后重试',true,t).map(e=>e.id),failedIds,'failed animation also keeps stable nodes');
    nodeCounts.push({width,height,normal:baseline.length,failure:failure.length});
  }

  mkdirSync(out,{recursive:true});
  const artworkData='data:image/jpeg;base64,'+readFileSync(artworkPath).toString('base64');
  const chromePath='C:/Program Files/Google/Chrome/Application/chrome.exe';
  const browser=await chromium.launch({headless:true,...(existsSync(chromePath)?{executablePath:chromePath}:{})});
  const errors=[],requests=[],rendered=[];
  try{
    const page=await browser.newPage({viewport:{width:375,height:667},deviceScaleFactor:1});
    page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
    await page.setContent('<style>body{margin:0;background:#142f35}canvas{width:100vw;height:100vh;display:block}</style><canvas></canvas>');
    await page.addScriptTag({content:browserBuild.outputFiles[0].text});
    const decoded=await page.evaluate(async data=>{
      window.startupArtwork=new Image();window.startupArtwork.src=data;await window.startupArtwork.decode();
      return {width:window.startupArtwork.naturalWidth,height:window.startupArtwork.naturalHeight};
    },artworkData);
    assert.ok(decoded.width>=750&&decoded.height>=1000,'packaged scene decodes at usable portrait resolution');
    await page.evaluate(()=>{
      window.frameSeconds=12;Date.now=()=>window.frameSeconds*1000;
      const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
      window.calls={text:0,image:0};
      for(const [method,kind] of [['fillText','text'],['drawImage','image']]){
        const original=ctx[method].bind(ctx);ctx[method]=(...args)=>{window.calls[kind]++;return original(...args);};
      }
      window.drawOpening=(time,error='',retry=true,art=true)=>{
        window.frameSeconds=time;window.calls={text:0,image:0};
        Boot.drawStartupCanvas(canvas,.58,error,false,retry,art?window.startupArtwork:undefined,time);
        return {...window.calls};
      };
    });
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height});
      await page.evaluate(({width,height})=>{const c=document.querySelector('canvas');c.width=750;c.height=Math.round(750*height/width);},{width,height});
      const normal=await page.evaluate(()=>window.drawOpening(12));
      assert.ok(normal.text>=1&&normal.image>=1,'normal Canvas draws decoded artwork and readable loading status');
      const first=await page.locator('canvas').screenshot({path:`${out}/loading-${width}x${height}.png`});
      await page.evaluate(()=>{const c=document.querySelector('canvas');window.framePixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;});
      await page.evaluate(()=>window.drawOpening(12.65));
      const changed=await page.evaluate(()=>{
        const c=document.querySelector('canvas'),pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        let changed=0;for(let i=0;i<pixels.length;i+=4)if(Math.abs(pixels[i]-framePixels[i])+Math.abs(pixels[i+1]-framePixels[i+1])+Math.abs(pixels[i+2]-framePixels[i+2])>8)changed++;
        return changed/(pixels.length/4);
      });
      assert.ok(changed>.001,'held progress produces visible motion at '+width+'x'+height);
      const moved=await page.locator('canvas').screenshot({path:`${out}/loading-motion-${width}x${height}.png`});
      assert.ok(!first.equals(moved),'real Canvas frames change');
      const failure=await page.evaluate(()=>window.drawOpening(12,'连接超时，请检查网络后重试'));
      assert.ok(failure.text>=2&&failure.image>=1,'failure preserves its artwork and shows reason and retry');
      await page.locator('canvas').screenshot({path:`${out}/retry-${width}x${height}.png`});
      const retryHidden=await page.evaluate(()=>window.drawOpening(12,'连接超时，请检查网络后重试',false));
      assert.equal(retryHidden.text,failure.text-1,'a pending retry removes its button label');
      const fallback=await page.evaluate(()=>window.drawOpening(12,'',true,false));
      assert.ok(fallback.text>=2&&fallback.image===0,'undecoded artwork falls back to title and loading status');
      await page.locator('canvas').screenshot({path:`${out}/fallback-${width}x${height}.png`});
      rendered.push({width,height,changedPixelFraction:Number(changed.toFixed(4))});
    }
    assert.ok(requests.every(url=>url.startsWith('data:')),'opening uses bundled artwork without external network requests');
    assert.deepEqual(errors,[],'Canvas renders without browser errors');
    await page.close();
    let recordedFrames=0;
    if(recordVideo){
      const context=await browser.newContext({viewport:{width:375,height:667},recordVideo:{dir:out,size:{width:375,height:667}}});
      const clip=await context.newPage();
      clip.on('pageerror',e=>errors.push(e.message));
      await clip.setContent('<style>body{margin:0}canvas{width:100vw;height:100vh;display:block}</style><canvas width="750" height="1334"></canvas>');
      await clip.addScriptTag({content:browserBuild.outputFiles[0].text});
      await clip.evaluate(async data=>{const canvas=document.querySelector('canvas'),art=new Image();art.src=data;await art.decode();window.animate=true;window.drawCount=0;const draw=()=>{if(!window.animate)return;Boot.drawStartupCanvas(canvas,.58,'',false,true,art);window.drawCount++;requestAnimationFrame(draw);};draw();},artworkData);
      await clip.waitForTimeout(3500);
      recordedFrames=await clip.evaluate(()=>{window.animate=false;return window.drawCount;});
      assert.ok(recordedFrames>=30,'video continuously redraws the held-progress opening');
      const video=clip.video();await context.close();await video.saveAs(`${out}/loading-fixed-progress.webm`);await video.delete();
    }
    assert.deepEqual(errors,[],'animation recording has no browser errors');
    const result={scope:'Shared StartupView, packaged artwork decoding, and real browser Canvas; standalone, no Cocos build required.',artwork:{path:artworkPath,...decoded},nodeCounts,rendered,externalRequests:requests.filter(url=>!url.startsWith('data:')).length,browserErrors:errors.length,video:recordVideo,recordedFrames};
    writeFileSync(`${out}/verification.json`,JSON.stringify(result,null,2)+'\n');
    console.log('PASS startup presentation: decoded packaged artwork; readable fallback; continuous resource fill; stable nodes; held-progress motion; true readiness; portrait and landscape retry bounds.');
    return result;
  }finally{await browser.close();}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)await verifyStartupPresentation({recordVideo:process.argv.includes('--video')});
