import type {Element} from './HomeView';

/** Progress measures completed required resources, never elapsed download time. */
export class StartupProgress {
  value=.35;
  elapsed=0;
  completeFor=0;
  done=false;
  tick(dt:number, fraction:number, ready:boolean, failed:boolean){
    this.elapsed+=Math.min(dt,.1);
    const target=ready&&!failed?1:.35+.64*Math.max(0,Math.min(1,fraction));
    this.value=Math.max(this.value,Math.min(target,this.value+Math.min(dt,.1)*.8));
    if(ready&&!failed&&this.value>=1)this.completeFor+=Math.min(dt,.1);else this.completeFor=0;
    this.done=this.completeFor>=.18&&this.elapsed>=.65;
  }
}

type Point={x:number;y:number};
const diamond=[.5,0,.64,.36,1,.5,.64,.64,.5,1,.36,.64,0,.5,.36,.36];
const artWidth=750,artHeight=1333;

function progressY(h:number,error=false){return Math.min(h*.892,h-(error?224:116));}
/** Keep the painted button and the browser's transparent hit area in sync. */
export function startupRetryBounds(h:number){return {x:255,y:progressY(h,true)+124,w:240,h:60};}

function polygon(id:string,points:Point[],fill:string,opacity=1,stroke?:string):Element{
  const x=Math.min(...points.map(p=>p.x)),y=Math.min(...points.map(p=>p.y));
  const w=Math.max(.01,Math.max(...points.map(p=>p.x))-x),h=Math.max(.01,Math.max(...points.map(p=>p.y))-y);
  return {id,kind:'panel',x,y,w,h,fill,opacity,stroke,strokeWidth:1,points:points.flatMap(p=>[(p.x-x)/w,(p.y-y)/h])};
}

/** A thin curved ribbon; vertex count stays constant while its position changes. */
function ribbon(id:string,curve:(t:number)=>Point,width:number,fill:string,opacity:number):Element{
  const a:Point[]=[],b:Point[]=[];
  for(let i=0;i<=28;i++){
    const t=i/28,p=curve(t),next=curve(t+.001),dx=next.x-p.x,dy=next.y-p.y;
    const normal=width*Math.sin(Math.PI*t)/Math.max(.001,Math.hypot(dx,dy));
    a.push({x:p.x-dy*normal,y:p.y+dx*normal});b.push({x:p.x+dy*normal,y:p.y-dx*normal});
  }
  return polygon(id,[...a,...b.reverse()],fill,opacity);
}

/** Shared painted scroll, celestial light and live gold rail across all runtimes. */
export function startupView(h:number,progress:number,error='',slow=false,time=Date.now()/1000,artReady=true):Element[]{
  progress=Math.max(0,Math.min(1,progress));
  // Portraits fill the screen; wide windows retain the complete portrait composition.
  const wide=h<950,scale=wide?h/artHeight:Math.max(1,h/artHeight);
  const aw=artWidth*scale,ah=artHeight*scale,ax=(750-aw)/2,ay=(h-ah)/2;
  const at=(x:number,y:number):Point=>({x:ax+x*scale,y:ay+y*scale});
  const py=progressY(h,!!error),railX=110,railW=530,fillX=114,fillW=522*progress;
  const items:Element[]=[{id:'startup-bg',kind:'panel',x:0,y:0,w:750,h,fill:'#18323D',gradient:['#182D39','#3B5860'],radius:0}];
  if(artReady)items.push({id:'startup-art',kind:'image',image:'startupScene',x:ax,y:ay,w:aw,h:ah,fit:'stretch'});
  else items.push(
    {id:'startup-fallback-mountains',kind:'panel',x:0,y:h*.45,w:750,h:h*.55,fill:'#68868A',opacity:.22,points:[0,.28,.08,.38,.18,.03,.26,.34,.38,.22,.47,.46,.59,.09,.7,.4,.83,.15,1,.32,1,1,0,1]},
    {id:'startup-fallback-title',kind:'text',x:45,y:h*.27,w:660,h:120,text:'万道归宗录',size:76,color:'#F2D8A3',align:'center',font:'brush'},
    {id:'startup-fallback-subtitle',kind:'text',x:50,y:h*.27+120,w:650,h:42,text:'剑起九霄 · 灵契万象 · 文心证道',size:23,color:'#D7DACA',align:'center'},
  );
  // Glints follow the palace halo already present in the painting.
  for(let i=0;i<3;i++){
    const phase=time*(i%2?-.12:.09)+i*2.1;
    items.push(ribbon('startup-halo-'+i,t=>{
      const angle=phase+t*1.8;return at(408+Math.cos(angle)*(57+i*5),60+Math.sin(angle)*(57+i*5));
    },(i===0?1.8:.8)*scale,'#FFF2BD',artReady?.45+.15*Math.sin(time*.9+i):0));
  }
  for(let band=0;band<5;band++){
    const drift=Math.sin(time*.13+band*2)*68;
    items.push(ribbon('startup-mist-'+band,t=>({
      x:-170+t*1090+drift,
      y:h*(.48+band*.115)+Math.sin(t*8+band+time*.16)*(15+band*3),
    }),18+band*7,'#EFF4EA',.027+band*.007));
  }
  // Gold pollen rises slowly; the lower sword receives a finer blue-white highlight.
  for(let i=0;i<24;i++){
    const phase=(time*(.026+(i%3)*.007)+i*.618)%1,size=i%5===0?4.5:2.2;
    items.push({id:'startup-dust-'+i,kind:'panel',x:38+(i*137%674)+Math.sin(time*.35+i)*20,y:h*(.88-phase*.8),w:size,h:size*(i%5===0?2.8:1.5),points:diamond,fill:i%5?'#FFF0BD':'#E0F6FF',opacity:Math.sin(phase*Math.PI)*(.34+(i%3)*.14)});
  }
  for(let i=0;i<2;i++){
    const phase=(time*.11+i*.48)%1;
    items.push(ribbon('startup-sword-light-'+i,t=>{
      const p=phase-.18+t*.18;return at(-55+p*850,685+p*285-30*Math.sin(p*Math.PI));
    },i?1.1:3.5,i?'#F0FDFF':'#C0EFFF',(i?.65:.16)*Math.sin(phase*Math.PI)));
  }
  // A soft bottom scrim makes the live loading UI readable over any cloud detail.
  items.push(
    {id:'startup-bottom-shade',kind:'panel',x:0,y:py-65,w:750,h:h-py+65,fill:'#102C3700',gradient:['#102C3700','#102C37CF'],radius:0},
    {id:'startup-reveal',kind:'panel',x:0,y:0,w:750,h,fill:'#FFF2D1',opacity:.38*Math.max(0,1-time/.9)**2,radius:0},
    {id:'startup-progress-shadow',kind:'panel',x:railX-4,y:py-3,w:railW+8,h:28,fill:'#071A2599',radius:10},
    {id:'startup-progress-track',kind:'panel',x:railX,y:py,w:railW,h:22,fill:'#1A3540',stroke:'#E1BA75',strokeWidth:1.5,radius:6},
    {id:'startup-progress-inlay',kind:'panel',x:railX+3,y:py+3,w:railW-6,h:16,fill:'#142B34',stroke:'#806B48',strokeWidth:.8,radius:3},
    {id:'startup-progress-fill',kind:'panel',x:fillX,y:py+4,w:fillW,h:14,fill:'#DFAB50',gradient:['#FFF1B5','#C18B36'],radius:2,opacity:progress?1:0},
    {id:'startup-progress-thread',kind:'panel',x:fillX,y:py+6,w:fillW,h:1.5,fill:'#FFF9D1',opacity:progress?.85:0,radius:0},
  );
  for(const side of [0,1]){
    const cx=side?railX+railW:railX,dir=side?1:-1;
    const ornament=[0,-10,8,-15,15,-12,25,-22,34,-19,39,-11,48,-5,52,0,47,6,37,10,32,19,23,18,14,11,6,14,0,9,-9,5,-12,0,-7,-5];
    const points:Point[]=[];for(let i=0;i<ornament.length;i+=2)points.push({x:cx+ornament[i]*dir,y:py+11+ornament[i+1]});
    items.push(polygon('startup-ornament-'+side,points,'#456E71',1,'#D9BC7E'));
    const filigree=[0,-7,10,-10,16,-6,24,-16,31,-14,34,-8,27,-9,22,-3,31,0,24,4,21,12,15,5,6,9,0,5,-6,0];
    const inner:Point[]=[];for(let i=0;i<filigree.length;i+=2)inner.push({x:cx+filigree[i]*dir,y:py+11+filigree[i+1]});
    items.push(polygon('startup-filigree-'+side,inner,'#F2D391',1,'#9D743B'));
    items.push({id:'startup-jewel-'+side,kind:'panel',x:cx+36*dir-4,y:py+7,w:8,h:8,points:[.5,0,1,.5,.5,1,0,.5],fill:'#B7D1BA',stroke:'#F6DC9B',strokeWidth:1});
  }
  const tip=fillX+fillW,pulse=.75+Math.sin(time*3)*.2,lit=progress>0&&!error?1:0;
  const status=error?'仙途稍候':progress>=1?'山门已启':slow?'云深路远，静候片刻…':'正在踏入仙途…';
  items.push(
    {id:'startup-progress-glow',kind:'panel',x:tip-21,y:py-16,w:42,h:54,points:diamond,fill:'#FFDB82',opacity:.17*pulse*lit},
    {id:'startup-progress-spark',kind:'panel',x:tip-5,y:py-9,w:10,h:40,points:diamond,fill:'#FFFAE2',opacity:pulse*lit},
    {id:'startup-progress-flare',kind:'panel',x:tip-21,y:py+8,w:42,h:6,points:diamond,fill:'#FFEEAC',opacity:.8*pulse*lit},
    {id:'startup-status-shadow',kind:'text',x:61,y:py+35,w:630,h:42,text:status,size:25,color:'#112A35',align:'center'},
    {id:'startup-status',kind:'text',x:60,y:py+34,w:630,h:42,text:status,size:25,color:'#F8E2AB',align:'center'},
  );
  if(error){const retry=startupRetryBounds(h);items.push(
    {id:'startup-state',kind:'text',x:45,y:py+78,w:660,h:34,text:error,size:21,color:'#FFE0BC',align:'center'},
    {id:'startup-retry',kind:'panel',...retry,fill:'#24464B',stroke:'#E2C58B',radius:5,action:'page:retry'},
    {id:'startup-retry-label',kind:'text',...retry,text:'重新连接',size:25,color:'#F7E5BF',align:'center'},
  );}
  return items;
}
