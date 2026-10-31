import assert from 'node:assert/strict';
import fs from 'node:fs';
import {build} from 'esbuild';
import {chromium} from 'playwright';

await build({entryPoints:['preview/main.ts'],bundle:true,outfile:'preview/dist/home.js',sourcemap:true,tsconfig:'tsconfig.check.json'});
const sub=await build({entryPoints:['wechat/open-data/index.ts'],bundle:true,format:'iife',platform:'browser',write:false,tsconfig:'tsconfig.check.json'});
const setup=`(() => {
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=700;let receive;
 const rows=Array.from({length:18},(_,i)=>({openid:'friend-'+i,nickname:i===0?'青云道友 · 长昵称测试':'同修'+(i+1),avatarUrl:'https://wx.qlogo.cn/ranking-test/'+i+'.png',KVDataList:[{key:'qingyun.sectRanking.v1',value:JSON.stringify({version:1,realm:['nascent_soul','golden_core','foundation','qi_refining'][i%4],power:9000000-i*419000,wxgame:{score:9000000-i*419000,update_time:1800000000}})}]}));
 const review=window.rankingReview={canvas,cloud:[],messages:[],mode:'ready',friendReads:0};
 window.wx={createImage:()=>{const image=new Image();image.crossOrigin='anonymous';return image;},getUserInfo:options=>setTimeout(()=>options.success({data:[{avatarUrl:'https://wx.qlogo.cn/ranking-test/self.png'}]}),5),getSharedCanvas:()=>canvas,onMessage:fn=>receive=fn,getOpenDataContext:()=>({canvas,postMessage:message=>{review.messages.push(message);setTimeout(()=>receive?.(message),0);}}),setUserCloudStorage:options=>{review.cloud.push(JSON.parse(options.KVDataList[0].value));setTimeout(()=>options.success(),10);},getFriendCloudStorage:options=>{review.friendReads++;setTimeout(()=>review.mode==='error'?options.fail():options.success({data:review.mode==='empty'?[]:rows}),20);}};
})();`;
const out='temp/friend-ranking-review';fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}),errors=[];
try{
 const context=await browser.newContext({viewport:{width:390,height:844}}),avatarRequests=[];
 await context.route('https://wx.qlogo.cn/ranking-test/**',route=>{avatarRequests.push(route.request().url());return route.fulfill({contentType:'image/svg+xml',headers:{'Access-Control-Allow-Origin':'*'},body:'<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#b5d8dd"/><circle cx="64" cy="51" r="28" fill="#f4cda4"/><path d="M25 51Q17 5 64 8Q110 3 104 57Q83 25 30 54" fill="#31505e"/><path d="M12 128Q12 81 64 84Q117 81 116 128" fill="#32798d"/></svg>'});});
 await context.addInitScript({content:setup+'\n'+sub.outputFiles[0].text});
 const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
 await page.goto('http://127.0.0.1:4173/?full&capsule');await page.waitForSelector('html[data-ready="true"]');
 const click=async action=>{await page.waitForFunction(()=>Date.now()>=home.lockUntil);await page.locator(`[data-action="${action}"]`).first().click();};
 if(await page.locator('[data-id="modal-help-close"]').count())await page.locator('[data-id="modal-help-close"]').click();
 await click('friends:open');await page.waitForFunction(()=>home.friends.status==='synced');await page.waitForTimeout(300);
 assert.ok(avatarRequests.some(url=>url.endsWith('/self.png'))&&avatarRequests.some(url=>url.endsWith('/0.png')),'self and friend avatars come from WeChat API URLs');
 for(const [width,height]of [[320,568],[375,667],[390,844],[414,896]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(140);
  const failures=await page.evaluate(()=>{
   const failures=[],items=home.layout(),bottom=home.height-home.bottom;
   for(const item of items.filter(e=>e.action&&e.action!=='blocked'))if(item.x<0||item.y<home.top||item.x+item.w>750||item.y+item.h>bottom)failures.push(item.id);
   for(const item of items.filter(e=>e.kind==='text')){const ctx=document.createElement('canvas').getContext('2d');ctx.font=item.size+'px QingyunRosterText';for(const line of item.text.split('\n'))if(ctx.measureText(line).width>item.w+1)failures.push(item.id+' overflows');}
   if(items.some(e=>e.action==='recruit'||e.action?.startsWith('module:')))failures.push('background actions');
   return failures;
  });assert.deepEqual(failures,[],width+'x'+height+' layout');
  await page.screenshot({path:`${out}/board-${width}x${height}.png`});
 }
 await click('friends:next');await page.waitForTimeout(80);assert.equal(await page.evaluate(()=>rankingReview.messages.at(-1).action),'page');
 await click('friends:prev');await page.evaluate(()=>rankingReview.mode='error');await click('friends:refresh');await page.waitForTimeout(100);await page.screenshot({path:`${out}/network-error.png`});
 await page.evaluate(()=>rankingReview.mode='empty');await click('friends:refresh');await page.waitForTimeout(100);await page.screenshot({path:`${out}/empty.png`});
 await page.evaluate(()=>{rankingReview.mode='ready';home.adventure.run(()=>{home.adventure.state.training.d1={majorRealm:'nascent_soul',stage:'early',cultivationExp:0,cultivationExpRequired:8700,cultivationOverflow:0,breakthroughInsightBonus:0};return 'promote';});});
 await click('friends:refresh');await page.waitForFunction(()=>rankingReview.cloud.at(-1).realm==='nascent_soul');assert.equal(await page.evaluate(()=>home.layout().find(e=>e.id==='friends-self-realm').text),'元婴宗门');
 await click('friends:close');assert.equal(await page.evaluate(()=>home.friendsOpen),false);assert.ok(await page.locator('[data-action="module:exploration"]').count());
 await context.close();
 const offline=await browser.newPage({viewport:{width:375,height:667}});offline.on('pageerror',error=>errors.push(error.message));await offline.goto('http://127.0.0.1:4173/?full&capsule');await offline.waitForSelector('html[data-ready="true"]');
 await offline.locator('[data-id="modal-help-close"]').click();await offline.waitForFunction(()=>Date.now()>=home.lockUntil);await offline.locator('[data-action="friends:open"]').click();
 assert.equal(await offline.evaluate(()=>home.layout().find(e=>e.id==='friends-offline-title').text),'前往微信查看好友榜');await offline.screenshot({path:`${out}/browser-fallback.png`});
 assert.deepEqual(errors,[]);console.log('PASS friend ranking browser: four phone sizes, real entry/exit, open-data canvas, paging, empty/error states, cloud sync and promotion, browser fallback. Screenshots: '+out);
}finally{await browser.close();}
