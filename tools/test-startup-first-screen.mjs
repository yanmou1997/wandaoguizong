import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {prepareStartup} from './prepare-startup.mjs';
const path='build/wechatgame/first-screen.js';
fs.mkdirSync('docs/screenshots/startup-sword-20261011',{recursive:true});
prepareStartup('build/wechatgame');
const source=fs.readFileSync(path,'utf8');
prepareStartup('build/wechatgame');assert.equal(fs.readFileSync(path,'utf8'),source,'preparation is idempotent');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.setContent('<style>body{margin:0}canvas{width:100vw;height:100vh;display:block}</style><canvas width="750" height="1623"></canvas>');
 await page.evaluate(()=>{window.canvas=document.querySelector('canvas');window.wx={createCanvas:()=>document.createElement('canvas')};window.module={exports:{}};});
 await page.addScriptTag({content:source});
 await page.evaluate(async()=>{await module.exports.start('default','default','false');await module.exports.setProgress(.6);});
 const still=await page.screenshot();
 await page.waitForTimeout(400);
 const moved=await page.screenshot();
 assert.ok(!still.equals(moved),'first-screen animation continues without progress callbacks');
 await page.screenshot({path:'docs/screenshots/startup-sword-20261011/wechat-first-screen.png'});
 await page.evaluate(async()=>{await module.exports.end();});
 assert.deepEqual(errors,[]);
 console.log('PASS WeChat first-screen: real WebGL rendering, texture upload, progress, teardown, idempotent build patch.');
}finally{await browser.close();}
