import {Element} from '../ui/HomeView';
import {PathRun} from './PathRun';
import {FINAL_ARENA,gatePosition,wheelAngle} from './FinalDungeon';

const TAU=Math.PI*2;
const circle=(id:string,x:number,y:number,r:number,stroke:string,opacity=1):Element=>({id,kind:'panel',x:x-r,y:y-r,w:r*2,h:r*2,radius:r,fill:'#00000000',stroke,strokeWidth:2,opacity});
const label=(id:string,value:string,x:number,y:number,w:number,size=22,color='#FFF4D4'):Element=>({id,kind:'text',text:value,x,y,w,h:38,size,color,align:'center'});
const sprite=(id:string,image:Element['image'],x:number,y:number,w:number,h:number,opacity=1,rotation=0):Element=>({id,kind:'image',image,x:x-w/2,y:y-h/2,w,h,fit:'contain',opacity,rotation});

/** Visuals use the exact world-space cast geometry; only the skill artwork changes. */
export function finalArenaElements(run:PathRun,cx:number,cy:number):Element[]{
 const e:Element[]=[],x=FINAL_ARENA.x+cx,y=FINAL_ARENA.y+cy,cast=run.finalCast,t=run.time;
 e.push(circle('final-arena-edge',x,y,FINAL_ARENA.radius,'#CDB77B',.55));
 if(!cast)return e;
 const elapsed=t-cast.startedAt,warn=cast.kind==='wheel'?elapsed<2:cast.kind==='corruption'?elapsed<2.8:false;
 if(cast.kind==='wheel'){
  const angle=wheelAngle(cast,t),a=angle*180/Math.PI,fade=warn?.68+Math.min(1,elapsed/2)*.15:.95;
  for(const [i,radius] of [260,430,595].entries())e.push(sprite('final-wheel-'+i,'vfxCelestialWheel',x+Math.cos(angle)*radius,y+Math.sin(angle)*radius,300-i*12,260-i*10,fade,a+90));
  const gate=gatePosition(cast),gx=gate.x+cx,gy=gate.y+cy;
  e.push(sprite('final-gate-art','vfxCelestialWheel',gx,gy,116,105,.85,-t*24));
  e.push(circle('final-reverse-gate',gx,gy,45,run.boss?.phaseShown?'#F5B2A0':'#F7F0C9',.9));
  e.push(label('final-reverse-gate-word','逆门',gx-53,gy-18,106,24));
 }
 if(cast.kind==='rings'){
  const outer=elapsed<2.85,inner=elapsed>=2.85&&elapsed<5.5;
  if(outer)for(let i=0;i<12;i++){const a=i*TAU/12+t*.06,r=525;e.push(sprite('final-ring-outer-'+i,'vfxCelestialWheel',x+Math.cos(a)*r,y+Math.sin(a)*r,205,185,elapsed<2.6?.35:.86,a*180/Math.PI+90));}
  if(inner)for(let i=0;i<8;i++){const a=i*TAU/8-t*.11,r=255;e.push(sprite('final-ring-inner-'+i,'vfxCelestialWheel',x+Math.cos(a)*r,y+Math.sin(a)*r,205,185,elapsed<5?.46:.9,a*180/Math.PI-90));}
  e.push(circle('final-ring-boundary',x,y,outer?350:390,'#FFE4B8',.6));
 }
 if(cast.kind==='beats'){
  const next=Math.min(2,cast.nextEvent),word=next===1?'止':'行',beatAt=[1.25,2.25,3.25][next],px=run.x+cx,py=run.y+cy;
  e.push(sprite('final-beat-sword','vfxCelestialSword',px,py-75,192,192,.35+Math.max(0,1-Math.abs(beatAt-elapsed))*.6));
  e.push(label('final-beat-word',word,px-34,py-112,68,31));
  e.push(label('final-beat-count',`${Math.max(0,beatAt-elapsed).toFixed(1)} 秒`,px-65,py-157,130,20,'#FFF5DD'));
 }
 if(cast.kind==='corruption'){
  let index=0;const safe=(px:number,py:number)=>cast.safe.some(s=>Math.hypot(px-s.x,s.y-py)<200);
  for(const [ringIndex,radius,count] of [[0,260,7],[1,520,13]] as const)for(let i=0;i<count;i++){
   const a=i*TAU/count+ringIndex*.18,px=FINAL_ARENA.x+Math.cos(a)*radius,py=FINAL_ARENA.y+Math.sin(a)*radius;
   if(safe(px,py))continue;
   e.push(sprite(index===0?'final-corruption-field':'final-corruption-root-'+index,'vfxVoidCorruption',px+cx,py+cy,ringIndex?350:305,ringIndex?270:230,warn?.24+elapsed*.07:.78,a*180/Math.PI));index++;
  }
  if(index===0)e.push(sprite('final-corruption-field','vfxVoidCorruption',x,y,300,240,warn?.3:.75));
  for(const [i,p] of cast.safe.entries()){
   const sx=p.x+cx,sy=p.y+cy;e.push(circle('final-safe-halo-'+i,sx,sy,194,'#F7E9C8',.65));e.push(circle('final-safe-zone-'+i,sx,sy,180,'#FFF7CB',.95));
   for(let j=0;j<8;j++){const a=j*TAU/8-t*.2;e.push(sprite('final-safe-petal-'+i+'-'+j,'vfxCelestialWheel',sx+Math.cos(a)*145,sy+Math.sin(a)*145,46,40,.65,a*180/Math.PI));}
   e.push(label('final-safe-label-'+i,'天门净地',sx-100,sy-20,200,22,'#FFF5D2'));
  }
 }
 const prompt=cast.kind==='wheel'?(warn?'天轮逆行 · 逆向穿门或切入内环':'天轮扫场 · 逆行入门可破相'):
  cast.kind==='rings'?(elapsed<2.85?'乾坤换环 · 先入内环':'乾坤换环 · 再退外环'):
  cast.kind==='beats'?`行 → 止 → 行  ·  第${Math.min(3,cast.nextEvent+1)}拍「${cast.nextEvent===1?'止':'行'}」`:
  warn?`归墟蚀界 · ${Math.max(0,2.8-elapsed).toFixed(1)} 秒后侵蚀`:'归墟蚀界 · 留在金白净地';
 const px=run.x+cx-204,py=run.y+cy-202;
 e.push({id:'final-skill-prompt-back',kind:'panel',x:px,y:py,w:408,h:48,radius:12,fill:'#142932EC',stroke:run.boss?.phaseShown?'#F48C72':'#D8C79B',strokeWidth:2,opacity:.94});
 e.push(label('final-skill-prompt',prompt,px+7,py+5,394,20));
 return e;
}
