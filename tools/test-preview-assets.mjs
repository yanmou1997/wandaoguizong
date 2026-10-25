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
 const paths=[...Array.from({length:36},(_,i)=>`home/disciple/portraits/p${String(i+1).padStart(2,'0')}.jpg`),'home/backgrounds/sect-home-v2.jpg','home/character/guide.png','home/artifacts/artifact-atlas.png','sprites/combat-ink-atlas.png','sprites/battle-calligraphy.png'];
 paths.push(...['talent','alchemy','fortune','card-frame','header','recruit','jade-control','paper-control'].map(name=>`home/ui/roster/${name}.png`));
 paths.push('home/ui/cultivation/ornaments.jpg','world/disciple-equipment-atlas.png','home/alchemy/alchemy-flame-v2.png','home/ui/power-flame-b.png','home/fonts/power-gold.png');
 for(const view of ['','?view=disciple','?disciple=d1','?view=training']){
  await page.goto('http://127.0.0.1:4173/'+view,{waitUntil:'networkidle'});
  await page.waitForSelector('html[data-ready="true"]');
  if(await page.locator('button[data-id="modal-help-close"]').count()){await page.locator('button[data-id="modal-help-close"]').click();await page.waitForFunction(()=>Date.now()>=home.lockUntil);}
  const loaded=await page.evaluate(async paths=>Promise.all(paths.map(path=>new Promise(resolve=>{const image=new Image();image.onload=()=>resolve({path,width:image.naturalWidth,height:image.naturalHeight});image.onerror=()=>resolve({path,width:0,height:0});image.src='/assets/gameplay-art/'+path;}))),paths);
  assert.ok(loaded.every(image=>image.width>0&&image.height>0),JSON.stringify(loaded));
  assert.ok(await page.evaluate(()=>home.layout().some(item=>item.kind==='image'&&(['sect','guide'].includes(item.image)||/^disciplePortrait\d+$/.test(item.image)))),view);
 }
 await page.goto('http://127.0.0.1:4173/',{waitUntil:'networkidle'});
 await page.waitForSelector('html[data-ready="true"]');
 assert.equal(await page.locator('button[data-id^="nav-"]').count(),0,'home has no bottom navigation hit targets');
 const contentBottom=await page.evaluate(()=>home.height-home.bottom);
 const checkNavigation=items=>{
  assert.ok(!items.some(item=>/^(nav-|disciple-nav-)/.test(item.id)),'child pages must not restore the removed bottom navigation');
  for(const item of items.filter(item=>item.action&&item.action!=='blocked'))assert.ok(item.y+item.h<=contentBottom+.01,`${item.id} enters the bottom safe area`);
 };
 await page.locator('button[data-id="hotspot-disciple"]').click();
 await page.waitForTimeout(280);
 const roster=await page.evaluate(()=>home.layout());
 const attributeArt=['rosterTalent','rosterAlchemy','rosterFortune'];
 for(let i=0;i<4;i++){
  for(let j=0;j<3;j++)assert.equal(roster.find(item=>item.id===`roster-stat-icon-${i}-${j}`)?.image,attributeArt[j],'each roster attribute uses its illustrated emblem');
  assert.equal(roster.find(item=>item.id===`roster-power-${i}-art`)?.image,'powerFlame','each disciple has the approved red-gold flame');
  assert.ok(!roster.some(item=>item.id.startsWith(`roster-power-${i}`)&&item.motion),'power displays have no moving layers');
 }
 assert.ok(await page.evaluate(()=>document.fonts.check('24px QingyunRosterText')),'embedded roster font should load on mobile without system KaiTi');
 checkNavigation(roster);
 assert.equal(roster.find(item=>item.id==='disciple-header-back')?.action,'nav:home','roster keeps a visible way home');
 await page.locator('button[data-action="detail:d1"]').click();
 const detail=await page.evaluate(()=>home.layout());
 checkNavigation(detail);
 assert.equal(detail.filter(item=>/^detail-equipment-.+-art$/.test(item.id)&&item.image==='equipmentAtlas').length,6,'each live equipment slot loads the new atlas');
 assert.equal(detail.filter(item=>/^detail-(aptitude|combat)-art-\d+$/.test(item.id)&&item.image==='equipmentAtlas').length,5,'the five redesigned attributes use their game art');
 await page.locator('button[data-id="detail-cultivate"]').click();
 const training=await page.evaluate(()=>home.layout());
 checkNavigation(training);
 for(const screen of ['disciple','disciple','home']){
  await page.waitForTimeout(280);
  await page.locator('button[data-id="disciple-header-back"]').click();
  assert.equal(await page.evaluate(()=>home.screen),screen,'visible back controls return through disciple pages to home');
 }
 assert.ok(await page.evaluate(()=>document.fonts.check('36px MaShanZheng')),'disciple brush font should load');
 assert.deepEqual(errors,[]);
 console.log('PASS preview assets: disciple font, four artifact models, home building entry, footer-free disciple pages, visible return-home flow, and core route artwork.');
}finally{await browser.close();}

