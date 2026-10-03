import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try {const page=await browser.newPage({viewport:{width:750,height:1334}});
 for(let i=0;i<3;i++){
  await page.goto('http://127.0.0.1:4173/?full&view=dungeon');await page.waitForSelector('html[data-ready="true"]');await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForSelector('html[data-ready="true"]');
  await page.evaluate(i=>{home.rogue.selected='d'+(i+1);home.lockUntil=0;home.activate('rogue:start');const r=home.rogue.run;r.invulnerable=10000;r.spawnClock=999;r.routeLevels=Object.fromEntries((i===0?['sword-count','sword-pierce','sword-direction','sword-split','sword-orbit']:i===1?['scholar-range','scholar-multicast','scholar-chain','scholar-ink','scholar-control','scholar-echo']:['beast-count','beast-blood','beast-codex','beast-fury','beast-guard','beast-breed']).map(k=>[k,6]));for(let n=0;n<18;n++){const e=r.spawn('wolf',n*2.399);if(e){e.x=r.x+Math.cos(n*2.399)*220;e.y=r.y+Math.sin(n*2.399)*220;e.hp=e.maxHp=100000;}}},i);
  await page.waitForTimeout(2800);await page.screenshot({path:`temp/combat-final-${i}.png`});
 }
} finally {await browser.close();}

