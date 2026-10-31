import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {runInNewContext} from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import {prepareFriendRanking} from './prepare-friend-ranking.mjs';

const bundle=await build({stdin:{contents:`export * from './assets/scripts/home/HomeController';export * from './assets/scripts/social/FriendRanking';export * from './assets/scripts/social/FriendRankingData';export * from './assets/scripts/progression/RealmData';`,resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false,tsconfig:'tsconfig.check.json'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const now=1_800_000_000_000;
const record=(openid,realm,power,time=now)=>({openid,nickname:'道友'+openid,avatarUrl:'',KVDataList:[{key:m.FRIEND_RANKING_KEY,value:m.serializeSectRanking({realm,power},time)}]});
const data=[record('low','qi_refining',900),record('high','nascent_soul',99999999),record('tied','golden_core',900),record('low','qi_refining',800,now+1000),{openid:'bad',KVDataList:[{key:m.FRIEND_RANKING_KEY,value:'broken'}]},{openid:'old',KVDataList:[]}];
assert.deepEqual(m.readFriendRanking(data).map(e=>e.openid),['high','tied','low']);
assert.equal(m.readFriendRanking(data)[2].power,800,'current value may decrease');
assert.deepEqual(m.readFriendRanking(null),[]);
for(const invalid of [{realm:'unknown',power:1},{realm:'qi_refining',power:-1},{realm:'qi_refining',power:Infinity},{realm:'qi_refining',power:1.5}])assert.throws(()=>m.serializeSectRanking(invalid,now));
for(const bad of [{version:99,realm:'qi_refining',power:1,wxgame:{score:1,update_time:1}},{version:1,realm:'qi_refining',power:1,wxgame:{score:2,update_time:1}}])assert.equal(m.readFriendRanking([{openid:'invalid',KVDataList:[{key:m.FRIEND_RANKING_KEY,value:JSON.stringify(bad)}]}]).length,0);

function platform(){const messages=[],calls=[];return {messages,calls,canvas:{width:640,height:700},getOpenDataContext(){return {canvas:this.canvas,postMessage:value=>messages.push(value)};},setUserCloudStorage(options){calls.push(options);}};}
// Cloud writes serialize the current pair, coalesce concurrent changes, retry failures and deduplicate.
{
 const wx=platform(),board=new m.FriendRanking(()=>{},wx),first={realm:'qi_refining',power:900},latest={realm:'nascent_soul',power:880};
 board.open(first,now);assert.equal(wx.calls.length,1);assert.equal(board.status,'syncing');board.sync(latest,now+1);assert.equal(wx.calls.length,1);
 wx.calls[0].success();assert.equal(wx.calls.length,2);assert.equal(JSON.parse(wx.calls[1].KVDataList[0].value).power,880);assert.equal(JSON.parse(wx.calls[1].KVDataList[0].value).realm,'nascent_soul');
 wx.calls[1].success();wx.calls[1].fail();assert.equal(board.status,'synced','a duplicate callback cannot turn success into failure');
 board.sync(latest,now+20000);assert.equal(wx.calls.length,2);board.setViewport(642,700);assert.equal(wx.canvas.width,640);assert.equal(wx.canvas.height,Math.round(640*700/642));
 const messages=wx.messages.length;board.setViewport(642,700);assert.equal(wx.messages.length,messages,'same viewport does not clear sharedCanvas');
 board.page(1);assert.equal(wx.messages.at(-1).action,'page');board.refresh(latest,now+21000);wx.calls.at(-1).fail();assert.equal(board.status,'error');
 board.refresh(latest,now+22000);wx.calls.at(-1).success();assert.equal(board.status,'synced');board.close();assert.equal(wx.messages.at(-1).action,'hide');board.dispose();
 const unavailable=new m.FriendRanking(()=>{},{});assert.equal(unavailable.available,false);unavailable.open(first);unavailable.dispose();
}
// The exact home aggregation is reused, including promotions, equipment growth and dismissal.
{
 const memory=new Map(),home=new m.HomeController(1334,185,65,{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)});
 const label=id=>home.layout().find(e=>e.id===id)?.text;
 assert.equal(label('sect-level'),m.sectRankingTitle(home.sectRanking().realm));
 home.adventure.state.training.d1=m.cultivationFromLevel(10);assert.equal(home.sectRanking().realm,'nascent_soul');assert.equal(label('sect-level'),'元婴宗门');
 home.activate('friends:open');const items=home.layout();assert.equal(home.friendsOpen,true);assert.equal(items.find(e=>e.id==='friends-self-realm').text,'元婴宗门');
 const before=JSON.stringify(home.adventure.state);home.activate('nav:alchemy');home.activate('recruit');assert.equal(home.screen,'home');assert.equal(JSON.stringify(home.adventure.state),before,'board blocks underlying actions');
 home.activate('friends:close');assert.equal(home.friendsOpen,false);home.disciples.toggleLock('d1');assert.ok(home.disciples.dismiss('d1').ok);assert.equal(home.sectRanking().realm,'qi_refining');
}
// Bundle the production subcontext, then execute with only open-data APIs and a canvas.
const root=fs.mkdtempSync('temp/friend-ranking-package-');fs.writeFileSync(path.join(root,'game.json'),'{}');
fs.mkdirSync(path.join(root,'open-data'));fs.writeFileSync(path.join(root,'open-data/game.js'),'legacy entry');
const entry=prepareFriendRanking(root);
assert.equal(JSON.parse(fs.readFileSync(path.join(root,'game.json'),'utf8')).openDataContext,'open-data');
assert.equal(entry,path.resolve(root,'open-data/index.js'),'WeChat requires index.js inside the openDataContext directory');
assert.equal(fs.existsSync(path.join(root,'open-data/game.js')),false,'legacy entry is removed from generated output');
assert.ok(fs.statSync(entry).size<100000,'lightweight open-data package');
const packaged=fs.readFileSync(entry);assert.equal(prepareFriendRanking(root),entry);assert.deepEqual(fs.readFileSync(entry),packaged,'repeated preparation keeps the same entry bytes');
{
 const calls=[],text=[],ctx=new Proxy({measureText:s=>({width:Array.from(s).length*15}),fillText:s=>text.push(s),createLinearGradient:()=>({addColorStop(){}})},{get:(target,key)=>target[key]??(()=>{})});
 const canvas={width:640,height:640,getContext:()=>ctx};let message;
 const wx={getSharedCanvas:()=>canvas,onMessage:fn=>message=fn,getFriendCloudStorage:options=>calls.push(options)};
 runInNewContext(fs.readFileSync(entry,'utf8'),{wx,setTimeout,clearTimeout},{filename:entry});
 const send=(action,extra={})=>message({channel:m.FRIEND_RANKING_CHANNEL,action,...extra});
 send('show');assert.equal(calls.length,1);assert.deepEqual([...calls[0].keyList],[m.FRIEND_RANKING_KEY]);calls[0].success({data});
 assert.ok(text.includes('元婴宗门'));assert.ok(text.includes('练气宗门'));assert.ok(text.includes('9999.99万'));
 send('refresh');const stale=calls.at(-1);send('refresh');calls.at(-1).fail();assert.ok(text.includes('好友榜暂时未能载入'));const count=text.length;stale.success({data});assert.equal(text.length,count,'stale requests cannot replace newer failure state');
 send('refresh');calls.at(-1).success({data:[]});assert.ok(text.includes('还没有同玩好友上榜'));
 const many=Array.from({length:20},(_,i)=>record(String(i),'foundation',1000-i));send('refresh');calls.at(-1).success({data:many});send('page',{delta:1});assert.ok(text.includes('第 2 / 4 页 · 共 20 位道友'));
 send('resize',{width:640,height:1300});assert.equal(canvas.height,1300);assert.ok(text.includes('第 2 / 4 页 · 共 20 位道友'),'five entries per page stay stable across phone sizes');
 send('hide');const hidden=text.length;send('refresh');stale.success({data});assert.equal(text.length,hidden,'late requests do not repaint after close');
}
const main=await build({entryPoints:['preview/main.ts'],bundle:true,write:false,tsconfig:'tsconfig.check.json'});
// WeChat supplies both self and friend avatars; load/decode failures never substitute a game portrait.
{
 const images=[],requests=[],draws=[],ctx=new Proxy({measureText:s=>({width:Array.from(s).length*15}),createLinearGradient:()=>({addColorStop(){}}),drawImage:(...args)=>draws.push(args)},{get:(target,key)=>target[key]??(()=>{})});
 let receive,selfInfo;
 const wx={getSharedCanvas:()=>({width:640,height:800,getContext:()=>ctx}),onMessage:fn=>receive=fn,getFriendCloudStorage:o=>requests.push(o),getUserInfo:o=>selfInfo=o,createImage:()=>{const image={width:0,height:0};images.push(image);return image;}};
 runInNewContext(fs.readFileSync(entry,'utf8'),{wx,setTimeout,clearTimeout},{filename:entry});
 const send=action=>receive({channel:m.FRIEND_RANKING_CHANNEL,action});send('show');
 const friend=record('avatar','nascent_soul',8000000);friend.avatarUrl='http://wx.qlogo.cn/friend.png';requests.at(-1).success({data:[friend]});
 selfInfo.success({data:[{avatarUrl:'https://wx.qlogo.cn/self.png'}]});
 assert.ok(images.some(image=>image.src==='https://wx.qlogo.cn/self.png'));const face=images.find(image=>image.src==='https://wx.qlogo.cn/friend.png');assert.ok(face,'legacy HTTP avatar is upgraded to HTTPS');
 face.width=120;face.height=80;face.onload();const crop=draws.find(args=>args[0]===face);assert.ok(crop);assert.deepEqual(crop.slice(1,5),[20,0,80,80],'avatar covers its circular crop without stretching');
 face.onerror();send('refresh');requests.at(-1).success({data:[friend]});assert.equal(images.filter(image=>image.src===face.src).length,2,'a failed avatar can retry on explicit refresh');
 send('hide');const count=draws.length;face.onload();assert.equal(draws.length,count,'an avatar finishing after close cannot redraw the board');
 assert.ok(!fs.readFileSync(entry,'utf8').includes('disciplePortrait'),'avatar rendering never loads game character portraits');
}
assert.ok(!main.outputFiles[0].text.includes('getFriendCloudStorage'),'main game bundle never reads friend data');
console.log('PASS friend ranking: current sect/power aggregation, cloud dedup/queue/retry, malformed/duplicate records, numeric sorting, real open-data bundle, pagination, empty/failure/stale states and data isolation.');
