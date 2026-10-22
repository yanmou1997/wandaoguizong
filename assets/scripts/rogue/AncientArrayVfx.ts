import {Element} from '../ui/HomeView';
import {PathRun} from './PathRun';

const circle=(id:string,x:number,y:number,r:number,fill:string,stroke:string,opacity=1):Element=>({id,kind:'panel',x:x-r,y:y-r,w:r*2,h:r*2,radius:r,fill,stroke,strokeWidth:2,opacity});
const label=(id:string,value:string,x:number,y:number,w:number,size=19,color='#E9E5FF'):Element=>({id,kind:'text',text:value,x,y,w,h:30,size,color,align:'center'});
const diamond=[.5,0,1,.5,.5,1,0,.5];

export function ancientArrayElements(run:PathRun,cx:number,cy:number):Element[]{
 const e:Element[]=[],now=run.time,pulse=.76+Math.sin(now*4)*.12;
 const platform=run.ancientPlatform,px=platform.x+cx,py=platform.y+cy;
 e.push(circle('ancient-moving-platform',px,py,78,'#315476AA','#9CEAFF',.65));
 e.push(circle('ancient-moving-platform-core',px,py,56,'#417B9A77','#C4F4FF',.46));
 e.push(label('ancient-moving-platform-label','移动石台',px-72,py+84,144,18,'#C8F4FF'));
 for(const [i,p] of run.ancientPillars.entries()){
  const x=p.x+cx,y=p.y+cy,broken=p.brokenUntil>now;
  if(x< -135||x>885||y< -135||y>2400)continue;
  if(i%2===0&&!broken){e.push(circle('ancient-void-'+i,x,y,112,'#A638D022','#C675FF',.45+pulse*.18));e.push(circle('ancient-void-core-'+i,x,y,75,'#9123B811','#AF76F2',.32));for(let j=0;j<6;j++){const a=j*Math.PI/3+now*.35;e.push({id:'ancient-void-sigil-'+i+'-'+j,kind:'panel',x:x+Math.cos(a)*91-8,y:y+Math.sin(a)*91-8,w:16,h:16,points:diamond,fill:'#E5B5FF',opacity:.45+pulse*.3});}}
  e.push(circle('ancient-pillar-foot-'+i,x,y,36,broken?'#39475944':'#34225855',broken?'#7F8DA0':'#E3B66E',.9));
  e.push({id:'ancient-pillar-'+i,kind:'panel',x:x-17,y:y-(broken?14:64),w:34,h:broken?26:72,fill:broken?'#566079':'#44336E',stroke:broken?'#9FA9C7':'#F0C77D',points:[.25,0,.75,0,1,.16,.88,.87,.5,1,.12,.87,0,.16],opacity:.95});
  if(!broken){e.push(circle('ancient-pillar-core-'+i,x,y-53,13,'#A83DF2','#F5DBFF',pulse));e.push(label('ancient-pillar-label-'+i,'阵柱',x-39,y-96,78,17,'#F1D6A5'));}
  else e.push(label('ancient-pillar-repair-'+i,`${Math.ceil(p.brokenUntil-now)}秒重聚`,x-49,y-55,98,16,'#AAB9DC'));
 }
 const chain=run.ancientChain;if(chain){const a=run.ancientPillars[chain.a],b=run.ancientPillars[chain.b];if(a&&b&&a.brokenUntil<=now&&b.brokenUntil<=now){const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy),angle=Math.atan2(dy,dx)*180/Math.PI,active=now>chain.warnUntil,mx=a.x+cx+dx/2,my=a.y+cy+dy/2;e.push({id:'ancient-chain',kind:'panel',x:mx-length/2,y:my-14,w:length,h:28,rotation:angle,fill:active?'#BD4CF633':'#9346CE22',stroke:active?'#F1B9FF':'#C397EA',radius:12,opacity:active?.65:pulse*.5});for(let j=0;j<Math.min(18,Math.floor(length/34));j++){const t=(j+.5)/Math.min(18,Math.floor(length/34)),px=a.x+cx+dx*t,py=a.y+cy+dy*t;e.push({id:'ancient-chain-link-'+j,kind:'panel',x:px-9,y:py-6,w:18,h:12,rotation:angle+(j%2?38:-38),radius:6,fill:'#00000000',stroke:active?'#F3C8FF':'#BF9ADE',strokeWidth:2,opacity:active?.84:.48});}e.push(label('ancient-chain-label',active?'断魂锁链':'锁链预警',mx-70,my-46,140,18));}}
 {const c=run.ancientCleanse,x=c.x+cx,y=c.y+cy,active=run.ancientCurseUntil>now;e.push(circle('ancient-cleanse-eye',x,y,c.radius,'#00000000','#A8F5FF',pulse));e.push(circle('ancient-cleanse-inner',x,y,27,'#00000000','#EEFFFF',.75));for(let i=0;i<8;i++){const a=i*Math.PI/4-now*.32;e.push({id:'ancient-cleanse-rune-'+i,kind:'panel',x:x+Math.cos(a)*43-5,y:y+Math.sin(a)*43-5,w:10,h:10,points:diamond,fill:'#CBFFFF',opacity:.7});}e.push(label('ancient-cleanse-label',active?'净灵阵眼 · 解咒':'净灵阵眼',x-98,y-91,196,20,'#CDFFFF'));if(active){e.push(circle('ancient-curse-ring',run.x+cx,run.y+cy,42,'#00000000','#F3A0FF',pulse));e.push({id:'ancient-curse-attached',kind:'image',image:'vfxAncientCurse',x:run.x+cx-62,y:run.y+cy-88,w:124,h:100,fit:'contain',opacity:.78,rotation:Math.sin(now*5)*8});e.push(label('ancient-curse-count',`蚀魂咒印 ${Math.ceil(run.ancientCurseUntil-now)}秒`,run.x+cx-92,run.y+cy-145,184,18,'#FFBDF4'));}}
 if(run.ancientBuffUntil>now)e.push(label('ancient-buff-label',`净灵加持 ${Math.ceil(run.ancientBuffUntil-now)}秒`,run.x+cx-93,run.y+cy-172,186,19,'#ABF8FF'));
 const challenge=run.ancientChallenge;if(challenge){for(const [i,p] of challenge.points.entries()){const x=p.x+cx,y=p.y+cy;e.push(circle('ancient-point-'+i,x,y,49,'#00000000',p.claimed?'#DEFFEB':'#F4D2FF',pulse));e.push({id:'ancient-point-art-'+i,kind:'image',image:'vfxAncientArray',x:x-56,y:y-56,w:112,h:112,fit:'contain',opacity:p.claimed?.38:.77,rotation:now*24+i*60});e.push(label('ancient-point-number-'+i,p.claimed?'✓':String(i+1),x-22,y-19,44,29,'#FFFFFF'));}e.push(circle('ancient-safe-platform',challenge.safeX+cx,challenge.safeY+cy,77,'#00000000','#B3EFFF',pulse*.9));e.push(label('ancient-safe-label','安全石台',challenge.safeX+cx-59,challenge.safeY+cy-101,118,18,'#D5F8FF'));e.push(label('ancient-challenge-label',`九曜夺枢 · 净化任意两处  ${Math.ceil(challenge.endsAt-now)}秒`,run.x+cx-178,run.y+cy-210,356,19,'#FFE2FF'));}
 return e;
}
