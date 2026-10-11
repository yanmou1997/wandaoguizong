import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';

await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',sourcemap:true,tsconfig:'tsconfig.check.json'});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage({viewport:{width:750,height:1334}}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('response',response=>{if(response.status()>=400)errors.push(`${response.status()} ${response.url()}`);});
 page.on('console',message=>{if(message.type()==='error'&&!message.text().startsWith('Failed to load resource:'))errors.push(message.text());});
 const paths=[...Array.from({length:36},(_,i)=>`home/disciple/portraits/p${String(i+1).padStart(2,'0')}.jpg`),'home/backgrounds/sect.jpg','home/character/guide.png','home/artifacts/artifact-atlas.png','sprites/beast-motion-atlas.png','sprites/combat-ink-atlas.png','sprites/battle-calligraphy.png'];
 paths.push(...['talent','alchemy','fortune','card-frame','header','recruit','jade-control','paper-control'].map(name=>`home/ui/roster/${name}.png`));
 paths.push('home/ui/cultivation/ornaments.jpg');
 for(const view of ['','?view=disciple','?disciple=d1','?view=training']){
  await page.goto('http://127.0.0.1:4173/'+view,{waitUntil:'networkidle'});
  await page.waitForSelector('html[data-ready="true"]');
  const loaded=await page.evaluate(async paths=>Promise.all(paths.map(path=>new Promise(resolve=>{const image=new Image();image.onload=()=>resolve({path,width:image.naturalWidth,height:image.naturalHeight});image.onerror=()=>resolve({path,width:0,height:0});image.src='/assets/gameplay-art/'+path;}))),paths);
  assert.ok(loaded.every(image=>image.width>0&&image.height>0),JSON.stringify(loaded));
  assert.ok(await page.evaluate(()=>home.layout().some(item=>item.kind==='image'&&(['sect','guide'].includes(item.image)||/^disciplePortrait\d+$/.test(item.image)))),view);
 }
 await page.goto('http://127.0.0.1:4173/',{waitUntil:'networkidle'});
 await page.waitForSelector('html[data-ready="true"]');
 const homeNav=await page.evaluate(()=>home.layout().find(item=>item.id==='nav-background')?.y);
 await page.locator('button[data-action="nav:disciple"]').click();
 await page.waitForTimeout(280);
 const roster=await page.evaluate(()=>home.layout());
 assert.equal(roster.filter(item=>/^roster-stat-icon-\d+-\d+$/.test(item.id)&&item.kind==='icon').length,12,'four cards must render all three legible attribute icons');
 assert.ok(await page.evaluate(()=>document.fonts.check('24px QingyunRosterText')),'embedded roster font should load on mobile without system KaiTi');
 assert.equal(roster.find(item=>item.id==='disciple-nav-bg')?.y,homeNav,'disciple bottom navigation must keep the home navigation top edge');
 assert.ok(roster.filter(item=>item.id.startsWith('disciple-nav-')).every(item=>!item.transition),'bottom navigation must not slide on entry');
 await page.locator('button[data-action="detail:d1"]').click();
 const detail=await page.evaluate(()=>home.layout());
 assert.equal(detail.find(item=>item.id==='disciple-nav-bg')?.y,homeNav);
 await page.locator('button[data-id="detail-cultivate"]').click();
 const training=await page.evaluate(()=>home.layout());
 assert.equal(training.find(item=>item.id==='disciple-nav-bg')?.y,homeNav);
 assert.ok(await page.evaluate(()=>document.fonts.check('36px MaShanZheng')),'disciple brush font should load');
 assert.deepEqual(errors,[]);
 console.log('PASS preview assets: disciple font, six artifact models, fixed bottom navigation, and core route artwork.');
}finally{await browser.close();}

