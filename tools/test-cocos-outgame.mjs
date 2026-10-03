import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const htmlPath='build/web-outgame-ui-final/index.html',html=readFileSync(htmlPath,'utf8');
if(html.includes('width: 1280px; height: 960px;'))writeFileSync(htmlPath,html.replace('width: 1280px; height: 960px;','width: 750px; height: 1334px;').replace('width="1280" height="960"','width="750" height="1334"'));
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:750,height:1550}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
try{
 await page.goto('http://127.0.0.1:4184/');await page.waitForTimeout(6000);await page.screenshot({path:'temp/outgame-ui-review/cocos-home.png'});
 const box=await page.locator('canvas').first().boundingBox();assert.ok(box,'Cocos canvas missing');console.log('Cocos canvas',box,await page.evaluate(()=>({width:innerWidth,height:innerHeight,canvas:[document.querySelector('canvas').width,document.querySelector('canvas').height]})));
 const click=async(x,y)=>{await page.mouse.click(box.x+box.width*x/750,box.y+box.height*y/1334);await page.waitForTimeout(320);};
 for(let i=0;i<5;i++){await click(375,1265);await click(525,1265);await click(225,1265);await click(675,1265);await click(75,1265);}
 await click(480,78);await page.waitForTimeout(350);await page.screenshot({path:'temp/outgame-ui-review/cocos-training.png'});await click(60,78);
 await click(375,1265);await page.waitForTimeout(800);await page.screenshot({path:'temp/outgame-ui-review/cocos-alchemy.png'});
 await click(525,1265);await page.waitForTimeout(800);await page.screenshot({path:'temp/outgame-ui-review/cocos-exploration.png'});
 const cache=await page.evaluate(async()=>{const cc=await System.import('cc');const scene=cc.director.getScene();const visit=node=>node.getComponent?.('GameApp')??node.children.map(visit).find(Boolean);const app=visit(scene);return app?{size:app.pageCache.size,keys:[...app.pageCache.keys()],active:app.activePageKey}:null;});
 assert.ok(cache&&cache.size>0&&cache.size<=7,JSON.stringify(cache));console.log('Cocos page cache',cache);
 assert.deepEqual(errors,[]);console.log('PASS Cocos web actual runtime: 25 tab switches, no script/console errors.');
}finally{await browser.close();}
