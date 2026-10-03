import {chromium} from 'playwright';
const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const p=await b.newPage({viewport:{width:750,height:1334}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
try{
await p.goto('http://127.0.0.1:4173/build/web-stability/index.html');await p.waitForTimeout(4000);
console.log(await p.evaluate(async()=>{const cc=await System.import('cc'),app=cc.director.getScene().getChildByName('GameApp').getComponent('GameApp');window.app=app;window.cc=cc;app.model.screen='dungeon';app.model.rogue.action('rogue:start');const r=app.model.rogue.run;r.invulnerable=999;r.xp=r.xpNeeded;r.update(.016);app.model.rogue.tick(Date.now(),true);return {choices:r.choices.length};}));
await p.waitForTimeout(400);
await p.evaluate(()=>{window.metrics={renders:0,largeAllocations:0,bytes:0};const render=app.render.bind(app);app.render=()=>{metrics.renders++;render();};const d=cc.director.root.device,create=d.createBuffer.bind(d);d.createBuffer=(info)=>{metrics.bytes+=info.size;if(info.size>1e6)metrics.largeAllocations++;return create(info);};app.touchStart({getID:()=>1,getUILocation:()=>({x:110,y:1000})});app.combatHudNodes.get('upgrade-0').node.emit(cc.Node.EventType.TOUCH_END);});
await p.waitForTimeout(600);
console.log(await p.evaluate(()=>({metrics,choices:app.model.rogue.run.choices.length,joystick:app.joystick})));console.log({errors});
}finally{await b.close();}
