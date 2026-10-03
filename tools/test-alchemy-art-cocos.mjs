import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const port=process.env.COCOS_BUILD_PORT??4195,dir='temp/alchemy-icons-v3-review';
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:750,height:1334}}),errors=[];
page.on('pageerror',error=>errors.push(error.stack??error.message));
page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
const state=()=>page.evaluate(async()=>{
 const cc=await System.import('cc'),app=cc.director.getScene().getChildByName('GameApp').getComponent('GameApp'),m=app.model;
 return {items:m.layout(),loaded:app.sprites.has('alchemyItems'),drawCalls:cc.director.root.device.numDrawCalls,picker:m.picker?.kind??null};
});
const act=async action=>{await page.evaluate(async a=>{const cc=await System.import('cc'),m=cc.director.getScene().getChildByName('GameApp').getComponent('GameApp').model;m.lockUntil=0;m.activate(a);m.onChange();},action);await page.waitForTimeout(400);};
const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
try{
 await page.goto(`http://127.0.0.1:${port}/`);await page.waitForTimeout(6000);await act('nav:alchemy');
 const initial=await state();assert.ok(initial.loaded,'alchemy atlas failed to load');
 const get=id=>initial.items.find(item=>item.id===id);
 for(const id of ['alchemist-name','alchemist-stats','alchemy-chances','alchemist-portrait'])assert.equal(overlap(get('alchemist-choose'),get(id)),0,`main furnace button covers ${id}`);
 const seen=new Set();
 for(let p=0;p<7;p++){
  const s=await state(),cards=s.items.filter(item=>item.id.startsWith('recipe-art-'));
  assert.equal(cards.length,3);
  for(const card of cards){assert.equal(card.image,'alchemyItems');seen.add(JSON.stringify(card.crop));}
  await page.locator('canvas').first().screenshot({path:`${dir}/alchemy-page-${p+1}.png`});
  if(p<6)await act('recipes:next');
 }
 assert.equal(seen.size,9,'each selectable recipe must use a different illustration');
 await act('alchemist:choose');assert.equal((await state()).picker,'alchemist');
 await page.locator('canvas').first().screenshot({path:`${dir}/alchemist-picker.png`});
 const picker=await state(),candidate=picker.items.find(item=>item.id.startsWith('picker-card-')&&item.action?.startsWith('pick:')&&!item.id.includes('沈知微'));
 assert.ok(candidate,'no alternate disciple to select');await act(candidate.action);assert.equal((await state()).picker,null);
 await act('recipe:break');const materials=(await state()).items.filter(item=>item.id.startsWith('material-icon-'));
 assert.equal(materials.length,4,'breakthrough recipe must display every required material');
 assert.equal(new Set(materials.filter(item=>item.image==='alchemyItems').map(item=>JSON.stringify(item.crop))).size,3);
 await page.locator('canvas').first().screenshot({path:`${dir}/alchemy-four-materials.png`});
 await act('nav:dungeon');await act('rogue:menu:pills');
 const bagArt=(await state()).items.filter(item=>item.id.startsWith('bag-art-'));
 assert.equal(bagArt.length,5,'the dungeon bag must show all five combat pills');
 assert.equal(new Set(bagArt.map(item=>JSON.stringify(item.crop))).size,5,'combat pills must not share an icon');
 await page.locator('canvas').first().screenshot({path:`${dir}/dungeon-pill-bag.png`});
 const summary={atlasLoaded:true,distinctRecipeArt:seen.size,buttonOverlaps:0,materialIcons:materials.length,combatPillIcons:bagArt.length,drawCalls:initial.drawCalls,errors};
 writeFileSync(`${dir}/result.json`,JSON.stringify(summary,null,2));assert.deepEqual(errors,[]);console.log(JSON.stringify(summary));
}finally{await browser.close();}
