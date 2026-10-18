import assert from 'node:assert/strict';
import {build} from 'esbuild';

const output=await build({stdin:{contents:`export {journalView} from './assets/scripts/progression/ExplorationView';`,resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false});
const {journalView}=await import('data:text/javascript;base64,'+Buffer.from(output.outputFiles[0].text).toString('base64'));
const startedAt=1000,endsAt=181000;
const events=Array.from({length:7},(_,i)=>({node:i+1,at:startedAt+Math.round(180000*(i+1)/7),type:i===3?'artifact':i===4?'danger':'gather',title:`第${i+1}处独有奇遇`,detail:i===6?'竹影婆娑，清泉流过古道。'.repeat(22):'山河有灵，游历所得已记入见闻。',stones:101+i,herbs:12+i,xp:312+i,materials:{spirit_ore:2+i},...(i===3?{artifact:{id:'sword_qingming_sword_box',quality:'红'}}:{}),...(i===4?{dangerFailure:true,detail:'涉险失利，舍弃部分采集，平安归来。'}:{})}));
const job={map:1,route:2,ids:['d1'],startedAt,endsAt,events,reward:{stones:999999,herbs:999999,xp:999999,materials:{}},event:'游历见闻已记录'};
const byId=(items,id)=>{const found=items.find(item=>item.id===id);assert.ok(found,`missing ${id}`);return found;};
for(const [height,top,bottom] of [[1000,185,65],[1200,185,65],[1334,56,32],[1624,185,65],[1800,185,65]]){
 const items=journalView(job,endsAt,height,top,bottom),layout=items.find(item=>item.scrollLayout).scrollLayout;
 assert.equal(new Set(items.map(item=>item.id)).size,items.length,'unique render ids');
 assert.equal(layout.key,'journal:'+startedAt);assert.ok(layout.top>=top);assert.ok(layout.bottom<height-bottom);
 assert.equal(items.filter(item=>/^journal-event-\d+$/.test(item.id)).length,7);
 assert.equal(byId(items,'journal-scroll').image,'explorationOrnaments');
 assert.equal(byId(items,'journal-title').font,'brush');assert.ok(items.filter(item=>item.id.startsWith('journal-detail-')).every(item=>item.font==='roster'));
 assert.ok(!items.some(item=>item.kind==='panel'&&/^journal-event-\d+$/.test(item.id)),'chapters are written on one scroll, not a panel per row');
 for(const item of items){assert.ok([item.x,item.y,item.w,item.h].every(Number.isFinite),item.id);assert.ok(item.w>=0&&item.h>=0,item.id);}
 for(let i=0;i<7;i++){
  const chapter=byId(items,'journal-event-'+i),title=byId(items,'journal-name-'+i),detail=byId(items,'journal-detail-'+i),rule=byId(items,'journal-event-'+i+'-rule');
  assert.ok(chapter.scrollContent&&title.scrollContent&&detail.scrollContent,'every chapter layer scrolls');
  assert.ok(chapter.y+chapter.h<=title.y);assert.ok(title.y+title.h<=detail.y);assert.ok(detail.y+detail.h<rule.y,'long prose fits before its rewards');
  if(i<6)assert.ok(rule.y<byId(items,'journal-event-'+(i+1)).y,'chapters do not collide');
 }
 const long=byId(items,'journal-detail-6');assert.ok(long.text.split('\n').length>8,'long narratives wrap instead of shrinking');
 assert.equal(long.text.replaceAll('\n',''),events[6].detail,'all long narrative content is preserved');
 const end=byId(items,'journal-finished'),offset=layout.height-(layout.bottom-layout.top);
 assert.ok(offset>0);assert.ok(end.y-offset>=layout.top&&end.y+end.h-offset<=layout.bottom,'last chapter can be reached');
 for(const action of ['journal:close','explore:collect']){const control=items.find(item=>item.action===action);assert.ok(control&&!control.scrollContent);assert.ok(control.y>=layout.bottom&&control.y+control.h<=height-bottom,'fixed controls clear the content viewport');}
 assert.ok(!items.some(item=>item.id==='journal-pending-title'));
 assert.equal(byId(items,'journal-event-0-loot-stones').text,'灵石 +101');
 assert.equal(byId(items,'journal-event-0-loot-herbs').text,'灵草 +12');
 assert.equal(byId(items,'journal-event-0-loot-spirit_ore').text,'灵矿 +2');
 assert.equal(byId(items,'journal-event-0-loot-xp').text.replaceAll('\n',''),'基础修为 +312');
 assert.equal(byId(items,'journal-event-3-artifact-name').text,'青冥剑匣');
 assert.equal(byId(items,'journal-event-3-artifact-quality').text,'至宝 · 法宝一件');
 assert.ok(!items.some(item=>item.text?.includes('999999')),'precomputed full-trip rewards are not presented as encountered loot');
}
const before=journalView(job,startedAt,1334),beforeText=before.filter(item=>item.text).map(item=>item.text).join('\n');
assert.equal(before.filter(item=>/^journal-event-\d+$/.test(item.id)).length,0);
assert.ok(beforeText.includes('尚无来信'));assert.ok(!beforeText.includes('独有奇遇'));assert.ok(!before.some(item=>item.action==='explore:collect'));
const midway=journalView(job,events[1].at,1334),midwayText=midway.filter(item=>item.text).map(item=>item.text).join('\n');
assert.equal(midway.filter(item=>/^journal-event-\d+$/.test(item.id)).length,2);
for(const event of events.slice(2))assert.ok(!midwayText.includes(event.title),'future titles stay concealed');
assert.ok(!midwayText.includes('青冥剑匣'));assert.ok(!midway.some(item=>item.image==='explorationArtifacts'),'future artifact art stays concealed');
assert.equal(byId(midway,'journal-close').action,'journal:close');
const doubled=journalView(job,endsAt,1334,56,32,2);
assert.equal(byId(doubled,'journal-event-0-loot-stones').text,'灵石 +202');
assert.equal(byId(doubled,'journal-event-0-loot-herbs').text,'灵草 +24');
assert.equal(byId(doubled,'journal-event-0-loot-spirit_ore').text,'灵矿 +4');
assert.equal(byId(doubled,'journal-event-0-loot-xp').text.replaceAll('\n',''),'基础修为 +624');
assert.equal(byId(doubled,'journal-event-3-artifact-quality').text,'至宝 · 法宝一件','fortune never doubles artifact count');
const curtailed={...job,events:events.slice(0,2)},returning=journalView(curtailed,events[1].at,1334);
assert.equal(byId(returning,'journal-pending-title').text,'归途待续');assert.ok(!returning.some(item=>item.action==='explore:collect'));
const empty={...job,events:[{...events[0],stones:0,herbs:0,xp:0,materials:{}}]};
assert.ok(byId(journalView(empty,endsAt,1334),'journal-event-0-no-loot').text.includes('未得物资'));
console.log('PASS exploration journal: silk chapters at 5 sizes; 7 events and long prose; fixed actions; future event and artifact privacy; accurate resources and fortune multiplier.');
