import {Element} from '../ui/HomeView';
import {PathRun,PathEnemy,PathEffect} from './PathRun';
import {MOON_FOX} from './MoonFoxCombat';

const TAU=Math.PI*2;
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const diamond=[.5,0,1,.5,.5,1,0,.5];
const pale={light:'#F3F5FF',edge:'#B5CFFF',glow:'#897DEB',dark:'#403E81'};
const blood={light:'#FFF1E9',edge:'#FFB0B7',glow:'#DF527B',dark:'#863552'};
type Palette=typeof pale;
function shape(id:string,x:number,y:number,w:number,h:number,fill:string,stroke?:string,opacity=1,rotation=0,radius=0,points?:number[]):Element{return {id,kind:'panel',x,y,w,h,fill,stroke,opacity,rotation,radius,points};}
function arcPoints(start:number,end:number,inner:number,outer:number,steps=20):number[]{const points:number[]=[];for(let i=0;i<=steps;i++){const a=start+(end-start)*i/steps;points.push(.5+Math.cos(a)*outer/2,.5+Math.sin(a)*outer/2);}for(let i=steps;i>=0;i--){const a=start+(end-start)*i/steps;points.push(.5+Math.cos(a)*inner/2,.5+Math.sin(a)*inner/2);}return points;}
function sectorPoints(angle:number,arc:number):number[]{return [.5,.5,...arcPoints(angle-arc/2,angle+arc/2,0,1,30).slice(0,62)];}
function crescentPoints():number[]{const points:number[]=[];for(let i=0;i<=22;i++){const a=(-108+i*216/22)*Math.PI/180;points.push(.5+Math.cos(a)*.48,.5+Math.sin(a)*.48);}for(let i=22;i>=0;i--){const a=(-108+i*216/22)*Math.PI/180,r=.48-Math.sin(i/22*Math.PI)*.23;points.push(.5+Math.cos(a)*r,.5+Math.sin(a)*r);}return points;}
const crescent=crescentPoints();
function moonBlade(id:string,x:number,y:number,angle:number,size:number,c:Palette,alpha=1,ghost=false):Element[]{
 const degree=angle*180/Math.PI;
 return [shape(id+'-glow',x-size*.63,y-size*.63,size*1.26,size*1.26,c.glow+'20',undefined,alpha,0,size*.63),shape(id+'-crescent',x-size/2,y-size/2,size,size,ghost?c.glow+'44':c.edge,c.light,alpha*(ghost?.62:1),degree,0,crescent),shape(id+'-heart',x-size*.39,y-size*.39,size*.78,size*.78,ghost?c.light+'33':c.light,undefined,alpha*(ghost?.4:.8),degree,0,crescent)];
}

/** Decorative ground stays below actors; these moon marks never imply a damaging field. */
export function moonForestElements(run:PathRun,cx:number,cy:number,height:number):Element[]{
 const e:Element[]=[{id:'arena',kind:'image',image:'moonForest',x:cx,y:cy,w:2200,h:Math.max(2200,height),fit:'cover',clip:true}];
 // A restrained in-world moon seal ties the large art to the playable stone clearing.
 const x=1100+cx,y=1100+cy,r=225;
 e.push(shape('moon-ruin-outer',x-r,y-r,r*2,r*2,'#1B28530B','#A4B8ED',.18,0,r));
 e.push(shape('moon-ruin-inner',x-r*.87,y-r*.87,r*1.74,r*1.74,'#00000000','#94AEE9',.13,0,r*.87));
 for(let i=0;i<12;i++){const a=i*TAU/12;e.push(shape('moon-ruin-rune-'+i,x+Math.cos(a)*r*.94-3,y+Math.sin(a)*r*.94-7,6,14,'#C2D2F3',undefined,.23,a*180/Math.PI,2,diamond));}
 for(let i=0;i<24;i++){
  const px=120+(i*367%1980)+cx,py=110+(i*613%1980)+cy+Math.sin(run.time*.65+i)*8;
  if(px<-25||px>775||py<-25||py>height+25)continue;
  const pulse=.16+(Math.sin(run.time*1.6+i)*.5+.5)*.25;
  e.push(shape('forest-moon-mote-'+i,px-2,py-2,4,4,i%3?'#B6D5FF':'#E0B6EF',undefined,pulse,45,1,diamond));
 }
 return e;
}

export function moonFoxSprite(m:PathEnemy,x:number,y:number,now:number,opacity:number,rotation:number):Element[]{
 const c=m.phaseShown?blood:pale,size=290,bob=Math.sin(now*2.2+m.id)*2.5;
 const e:Element[]=[shape('moonfox-shadow-'+m.id,x-96,y-18,192,37,'#0A102F99',undefined,.6*opacity,0,19),shape('moonfox-footlight-'+m.id,x-94,y-20,188,40,c.glow+'22',c.edge,.28*opacity,0,20)];
 e.push({id:'mob-'+m.id,kind:'image',image:'moonFoxAtlas',x:x-size/2,y:y-size*.80+bob,w:size,h:size,crop:{x:m.phaseShown?.5:0,y:0,w:.5,h:1},fit:'contain',clip:true,opacity,rotation:rotation*.35,flipX:m.facing<0});
 if(m.phasePause>0)for(let i=0;i<9;i++){const a=-Math.PI+i*Math.PI/8;e.push(shape('moonfox-phase-ember-'+m.id+'-'+i,x+Math.cos(a)*104-3,y-64+Math.sin(a)*80-9,6,18,c.edge,c.light,.35+.25*Math.sin(now*7+i),a*180/Math.PI,2,diamond));}
 return e;
}

/** Collision centers and cast timing come directly from MoonFoxCombat, shared by both renderers. */
export function moonFoxHazards(run:PathRun,cx:number,cy:number):Element[]{
 const e:Element[]=[],cast=run.moonFoxCast;
 if(cast){
  const x=cast.x+cx,y=cast.y+cy,c=cast.phase===2?blood:pale,warning=cast.elapsed<cast.telegraph,progress=clamp(cast.elapsed/cast.telegraph),r=cast.radius;
  if(cast.kind==='sweep'){
   const arc=cast.arc,aim=cast.angle,points=sectorPoints(aim,arc);
   if(warning){
    e.push(shape('moon-tail-warning',x-r,y-r,r*2,r*2,'#C55E8040',c.edge,.44+progress*.35,0,0,points));
    e.push(shape('moon-tail-warning-edge',x-r,y-r,r*2,r*2,'#E8A3BF',c.light,.42+progress*.42,0,0,arcPoints(aim-arc/2,aim+arc/2,.97,1,26)));
   }else{
    const t=cast.elapsed-cast.telegraph,second=cast.sweepIndex===2,local=t-(second?MOON_FOX.sweepGap:0),sweep=clamp(local/MOON_FOX.sweepFlash),start=aim-arc/2,end=aim+arc/2,a=second?end-sweep*arc:start+sweep*arc;
    if(local<=MOON_FOX.sweepFlash){
     e.push(shape('moon-tail-sweep',x-r,y-r,r*2,r*2,c.glow+'38',undefined,.7*(1-sweep),0,0,points));
     e.push(shape('moon-tail-sweep-edge',x-r,y-r,r*2,r*2,c.edge,c.light,.95,0,0,arcPoints(a-(second?0:.32),a+(second?.32:0),.80,1,9)));
     e.push(...moonBlade('moon-tail-tip',x+Math.cos(a)*r*.92,y+Math.sin(a)*r*.92,a,64,c,.9));
    }else if(cast.phase===2)e.push(shape('moon-tail-followup-warning',x-r,y-r,r*2,r*2,c.glow+'22',c.edge,.42,0,0,points));
   }
  }else if(cast.kind==='orbit'){
   e.push(shape('moon-wheel-guide',x-r,y-r,r*2,r*2,'#00000000',c.edge,warning?.18+progress*.18:.14,0,r));
   const base=cast.angle;
   for(let i=0;i<4;i++){
    const a=base+i*Math.PI/2;
    e.push(shape('moon-wheel-trace-'+i,x-r,y-r,r*2,r*2,c.edge,undefined,warning?.16+progress*.22:.3,0,0,arcPoints(a-.28,a+.20,.985,1.015,10)));
    if(warning){const gap=a+Math.PI/4;e.push(shape('moon-wheel-gap-'+i,x+Math.cos(gap)*r-3,y+Math.sin(gap)*r-3,6,6,'#D2F3E9',undefined,.4,45,1,diamond));}
   }
  }
  if(warning)e.push({id:'moon-cast-name',kind:'text',text:cast.kind==='orbit'?'月轮扫场 · 穿过缺口':cast.kind==='sweep'?'九尾横扫':cast.phase===2?'双月回旋 · 三刃':'双月回旋',x:x-135,y:y-215,w:270,h:28,size:19,color:c.light,align:'center',opacity:.78});
 }
 for(const b of run.moonBlades){if(!b.active)continue;const c=b.phase===2?blood:pale,x=b.x+cx,y=b.y+cy,alpha=b.telegraph?.4:1;
  if(!b.telegraph){const a=b.angle,tail=b.returning?22:28;e.push(shape('moon-blade-tail-'+b.id,x-Math.cos(a)*tail-17,y-Math.sin(a)*tail-17,34,34,c.glow+'22',undefined,.6,0,17));}
  e.push(...moonBlade('moon-blade-'+b.id,x,y,b.angle,b.kind==='orbit'?70:62,c,alpha,b.telegraph));
 }
 return e;
}

export function moonFoxEffect(f:PathEffect,run:PathRun,cx:number,cy:number):Element[]|undefined{
 if(run.dungeonId!=='nascent_soul'||!['moon-phase','moon-recovery','boss-arrival','boss-phase','boss-roar'].includes(f.kind))return;
 const phase=f.kind==='moon-phase'||run.boss?.phaseShown,c=phase?blood:pale,p=clamp(f.ttl/f.total),age=1-p,r=f.radius*(.55+age*.6),x=f.x+cx,y=f.y+cy,e:Element[]=[];
 e.push(shape('moon-arrival-ring-'+f.id,x-r,y-r,r*2,r*2,c.glow+'13',c.edge,p*.48,0,r));
 for(let i=0;i<9;i++){const a=i*TAU/9+age*.6,rr=r*.78;e.push(shape('moon-arrival-petal-'+f.id+'-'+i,x+Math.cos(a)*rr-4,y+Math.sin(a)*rr-10,8,20,c.edge,c.light,p*.65,a*180/Math.PI,2,diamond));}
 if(phase)e.push({id:'moon-phase-name-'+f.id,kind:'text',text:'血 月 初 醒',x:x-170,y:y-174,w:340,h:46,size:29,color:'#FFE4E9',align:'center',opacity:p});
 if(f.kind==='moon-recovery')e.push({id:'moon-recovery-name-'+f.id,kind:'text',text:'月 华 回 息',x:x-170,y:y-130,w:340,h:42,size:25,color:'#DBECFF',align:'center',opacity:p});
 return e;
}
