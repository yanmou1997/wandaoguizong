import assert from 'node:assert/strict';
import fs from 'node:fs';
import {build} from 'esbuild';
import {chromium} from 'playwright';

const url=process.argv[2]??'http://127.0.0.1:4173/build/web-friend-ranking-review/index.html';
const sub=await build({entryPoints:['wechat/open-data/index.ts'],bundle:true,format:'iife',platform:'browser',write:false,tsconfig:'tsconfig.check.json'});
const setup=`(() => {
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=700;let receive;
 window.rankCocosReview={canvas,writes:0,reads:0,avatarLoaded:0};
 window.wx={getWindowInfo:()=>({windowWidth:innerWidth,windowHeight:innerHeight,safeArea:{top:44,bottom:innerHeight-34}}),getMenuButtonBoundingClientRect:()=>({bottom:88}),createImage:()=>{const image=new Image();image.crossOrigin='anonymous';image.addEventListener('load',()=>{if(image.src.includes('/ranking-test/'))rankCocosReview.avatarLoaded++;});return image;},getUserInfo:options=>setTimeout(()=>options.success({userInfo:{avatarUrl:'https://wx.qlogo.cn/ranking-test/self.png'}}),5),getSharedCanvas:()=>canvas,onMessage:fn=>receive=fn,getOpenDataContext:()=>({canvas,postMessage:message=>setTimeout(()=>receive?.(message),0)}),setUserCloudStorage:options=>{rankCocosReview.writes++;setTimeout(options.success,5);},getFriendCloudStorage:options=>{rankCocosReview.reads++;setTimeout(()=>options.success({data:Array.from({length:14},(_,i)=>({openid:'friend-'+i,nickname:'微信道友'+(i+1),avatarUrl:'https://wx.qlogo.cn/ranking-test/'+i+'.png',KVDataList:[{key:'qingyun.sectRanking.v1',value:JSON.stringify({version:1,realm:['nascent_soul','golden_core','foundation','qi_refining'][i%4],power:8000000-i*310000,wxgame:{score:8000000-i*310000,update_time:1800000000}})}]}))}),10);}};
})();`;
const out='temp/friend-ranking-cocos-review';fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']}),errors=[];
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.route('**/favicon.ico',route=>route.fulfill({status:204,body:''}));
 await page.route('https://wx.qlogo.cn/ranking-test/**',route=>route.fulfill({contentType:'image/svg+xml',headers:{'Access-Control-Allow-Origin':'*'},body:'<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#b5d8dd"/><circle cx="64" cy="51" r="28" fill="#f4cda4"/><path d="M25 51Q17 5 64 8Q110 3 104 57Q83 25 30 54" fill="#31505e"/><path d="M12 128Q12 81 64 84Q117 81 116 128" fill="#32798d"/></svg>'}));
 await page.addInitScript({content:setup+'\n'+sub.outputFiles[0].text});await page.goto(url);await page.waitForFunction(()=>typeof System!=='undefined');
 await page.evaluate(async()=>{window.rankCC=await System.import('cc');});
 await page.waitForFunction(()=>{const visit=n=>n?(n.getComponent?.('GameApp')??n.children.map(visit).find(Boolean)):undefined;const app=visit(rankCC.director.getScene());if(app?.startup?.done){window.rankApp=app;return true;}return false;},null,{timeout:60000});
 await page.evaluate(()=>{rankApp.model.finishWelcome();rankApp.model.modal=null;rankApp.model.lockUntil=0;rankApp.model.onChange();});
 const click=async action=>{
  await page.waitForFunction(()=>Date.now()>=rankApp.model.lockUntil);
  const point=await page.evaluate(action=>{const h=rankApp.model,item=h.layout().find(e=>e.action===action);if(!item)throw Error('missing '+action);const r=item.hit??item,c=document.querySelector('#GameCanvas').getBoundingClientRect();return {x:c.x+(r.x+r.w/2)/750*c.width,y:c.y+(r.y+r.h/2)/h.height*c.height};},action);
  await page.mouse.click(point.x,point.y);await page.waitForTimeout(160);
 };
 await click('friends:open');
 try{await page.waitForFunction(()=>rankApp.model.friendsOpen&&rankApp.model.friends.status==='synced'&&!!rankApp.friendRankingTexture.texture&&!rankApp.waitingForArt&&rankCocosReview.avatarLoaded>=6,null,{timeout:10000});}
 catch(error){
  const state=await page.evaluate(()=>({open:rankApp.model.friendsOpen,status:rankApp.model.friends.status,available:rankApp.model.friends.available,writes:rankCocosReview.writes,reads:rankCocosReview.reads,texture:!!rankApp.friendRankingTexture.texture,layout:rankApp.model.layout().filter(e=>e.action||e.openData).slice(0,20).map(e=>({id:e.id,action:e.action,openData:e.openData})),waiting:rankApp.waitingForArt,errors:rankApp.startupError}));
  fs.writeFileSync(`${out}/failure.json`,JSON.stringify({state,errors},null,2)+'\n');await page.screenshot({path:`${out}/failure.png`});console.error(JSON.stringify({state,errors}));throw error;
 }
 const texture=await page.evaluate(()=>{const a=rankApp,find=n=>n.name==='friends-canvas'?n:n.children.map(find).find(Boolean),node=find(a.content),sprite=node.getComponent(rankCC.Sprite),item=a.model.layout().find(e=>e.openData);return {texture:[sprite.spriteFrame.texture.width,sprite.spriteFrame.texture.height],node:[node.getComponent(rankCC.UITransform).width,node.getComponent(rankCC.UITransform).height],item:[item.w,item.h],reads:rankCocosReview.reads};});
 assert.equal(texture.texture[0],640);assert.deepEqual(texture.node,texture.item);assert.ok(texture.reads>0);await page.waitForTimeout(300);await page.screenshot({path:`${out}/long.png`});
 await click('friends:next');await click('friends:prev');await click('friends:refresh');
 await page.setViewportSize({width:375,height:667});await page.waitForTimeout(600);await page.screenshot({path:`${out}/short.png`});
 await click('friends:close');await page.waitForFunction(()=>!rankApp.model.friendsOpen&&!rankApp.friendRankingTexture.texture);
 for(let i=0;i<3;i++){await click('friends:open');await page.waitForFunction(()=>!!rankApp.friendRankingTexture.texture);await click('friends:close');await page.waitForFunction(()=>!rankApp.friendRankingTexture.texture);}
 assert.deepEqual(errors,[]);fs.writeFileSync(`${out}/result.json`,JSON.stringify({url,passed:true,texture,errors},null,2)+'\n');
 console.log('PASS friend ranking Cocos WebGL: actual sharedCanvas texture, preserved node bounds, page/refresh clicks, resize, 4 open/close resource cycles and no script errors. '+out);
}finally{await browser.close();}
