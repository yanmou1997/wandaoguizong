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
const shard=[.5,0,1,.5,.5,1,0,.5];

/** Keep the painted button and the browser's transparent hit area in sync. */
export function startupRetryBounds(h:number){return {x:255,y:Math.min(h*.73+88,h-90),w:240,h:66};}

function polygon(id:string,points:Point[],fill:string,opacity=1,stroke?:string):Element{
  const x=Math.min(...points.map(p=>p.x)),y=Math.min(...points.map(p=>p.y));
  const w=Math.max(1,Math.max(...points.map(p=>p.x))-x),h=Math.max(1,Math.max(...points.map(p=>p.y))-y);
  return {id,kind:'panel',x,y,w,h,fill,opacity,stroke,strokeWidth:1,points:points.flatMap(p=>[(p.x-x)/w,(p.y-y)/h])};
}

/** Shapes are transformed directly so Cocos can reuse the same nodes each frame. */
function sword(items:Element[],id:string,x:number,y:number,scale:number,angle:number,hero=false){
  const c=Math.cos(angle),s=Math.sin(angle);
  const part=(name:string,coords:number[],fill:string,opacity=1,stroke?:string)=>{
    const points:Point[]=[];
    for(let i=0;i<coords.length;i+=2)points.push({x:x+(coords[i]*c-coords[i+1]*s)*scale,y:y+(coords[i]*s+coords[i+1]*c)*scale});
    items.push(polygon(id+'-'+name,points,fill,opacity,stroke));
  };
  part('glow',[-3,-184,-29,-140,-23,-22,0,2,23,-22,29,-140,3,-184],'#76DCC9',.08);
  part('blade',[0,-170,-14,-137,-11,-26,0,-9,11,-26,14,-137],'#90C8C8',1,'#C5E8DD');
  part('edge',[0,-170,0,-12,11,-26,14,-137],'#E4F5E8');
  part('fuller',[0,-152,-3,-133,-2,-32,0,-23,2,-32,3,-133],'#27787D',.8);
  part('guard',[-43,-27,-27,-24,-14,-16,14,-16,27,-24,43,-27,35,-12,13,-5,-13,-5,-35,-12],'#BEA773',1,'#EAD7A0');
  part('grip',[-6,-7,-7,43,0,50,7,43,6,-7],'#254B50',1,'#93AF9B');
  if(hero){
    for(let i=0;i<3;i++)part('binding-'+i,[-6,5+i*12,6,8+i*12,6,11+i*12,-6,8+i*12],'#CCB783');
    part('tassel',[0,55,-3,77,-12,101,-6,92,-4,112,4,95,3,76,3,55],'#C7B081',.7);
  }
  part('pommel',[0,43,-9,51,0,62,9,51],'#D6C28D',1,'#F2E3B5');
}

function flight(p:number,lane:number,cy:number,scale:number):Point{
  return {x:lane?880-1010*p:-130+1010*p,y:cy+scale*(125-245*p+(lane?-48:48)*Math.sin(p*Math.PI*2))};
}

function trail(id:string,phase:number,lane:number,cy:number,scale:number,width:number,fill:string,opacity:number):Element{
  const left:Point[]=[],right:Point[]=[];
  for(let i=0;i<=18;i++){
    const t=i/18,p=phase-(1-t)*.3,a=flight(p,lane,cy,scale),b=flight(p+.001,lane,cy,scale);
    const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy),r=Math.sin(t*Math.PI*.8)*width*scale;
    left.push({x:a.x-dy/length*r,y:a.y+dx/length*r});right.push({x:a.x+dy/length*r,y:a.y-dx/length*r});
  }
  return polygon(id,[...left,...right.reverse()],fill,opacity);
}

/** A silent sword-and-cloud opening, available before textures or fonts download. */
export function startupView(h:number,progress:number,error='',_slow=false,time=Date.now()/1000):Element[]{
  progress=Math.max(0,Math.min(1,progress));
  const cx=375,cy=h*.43,scale=Math.min(1,h/1125),retry=startupRetryBounds(h);
  const y=error?Math.min(h*.73,retry.y-90):h*.73;
  const items:Element[]=[
    {id:'startup-bg',kind:'panel',x:0,y:0,w:750,h,fill:'#0A202B',gradient:['#081923','#15343B'],radius:0},
    {id:'startup-light',kind:'panel',x:cx-170*scale,y:cy-310*scale,w:340*scale,h:620*scale,points:[.48,0,.52,0,1,1,0,1],fill:'#73B8AE',opacity:.035},
    {id:'startup-far',kind:'panel',x:-50,y:h*.4,w:850,h:h*.39,fill:'#2B5058',points:[0,.5,.08,.4,.12,.27,.15,.32,.18,.12,.2,.1,.23,.37,.29,.47,.35,.4,.39,.34,.42,.36,.46,.22,.49,0,.51,.06,.55,.33,.57,.3,.6,.46,.67,.48,.7,.39,.74,.15,.77,.24,.8,.07,.82,.16,.86,.4,.93,.35,1,.54,1,1,0,1]},
    {id:'startup-mid',kind:'panel',x:-35,y:h*.52,w:820,h:h*.31,fill:'#1F424A',points:[0,.35,.07,.21,.12,.02,.14,.1,.17,.43,.23,.54,.28,.37,.3,.42,.34,.18,.37,.24,.4,.58,.48,.63,.53,.44,.58,.29,.61,.36,.66,.55,.71,.31,.75,0,.78,.11,.83,.46,.9,.57,1,.39,1,1,0,1]},
    {id:'startup-rock-left',kind:'panel',x:-40,y:h*.62,w:240,h:h*.38,fill:'#12333C',points:[0,.14,.25,.28,.4,.06,.46,.02,.52,.08,.57,.32,.69,.5,.78,.58,1,.76,1,1,0,1]},
    {id:'startup-rock-right',kind:'panel',x:570,y:h*.59,w:220,h:h*.41,fill:'#102E37',points:[0,.81,.17,.68,.23,.46,.35,.35,.42,.06,.48,0,.57,.11,.65,.44,.77,.59,1,.4,1,1,0,1]},
  ];
  // Long, soft-edged bands drift through the mountain layers without forming a ring.
  for(let band=0;band<5;band++){
    const points:Point[]=[],bottom:Point[]=[],base=h*(.57+band*.085),drift=Math.sin(time*.15+band)*65;
    for(let i=0;i<=22;i++){
      const u=i/22,x=-130+u*1010+drift,z=base+Math.sin(u*7+band+time*.13)*18*scale;
      const thickness=Math.sin(u*Math.PI)*(18+band*6)*scale;
      points.push({x,y:z-thickness});bottom.push({x,y:z+thickness});
    }
    items.push(polygon('startup-mist-'+band,[...points,...bottom.reverse()],'#97C4BC',.035+band*.006));
  }
  for(let i=0;i<16;i++){
    const phase=(time*.085+i/16)%1,size=(i%4===0?5:3)*scale;
    items.push({id:'startup-dust-'+i,kind:'panel',x:125+(i*137%500)+Math.sin(time*.4+i)*14,y:cy+(210-phase*460)*scale,w:size,h:size*1.8,points:shard,fill:i%3?'#92DDCF':'#E6D1A0',opacity:Math.sin(phase*Math.PI)*.55});
  }
  const phases=[(time*.24)%1,(time*.19+.54)%1];
  for(let lane=0;lane<2;lane++){
    const phase=phases[lane];
    items.push(trail('startup-wake-'+lane,phase,lane,cy,scale,12,'#6CD8C9',.045));
    items.push(trail('startup-trail-'+lane,phase,lane,cy,scale,3.5,'#80CCBD',.25));
    items.push(trail('startup-thread-'+lane,phase,lane,cy,scale,.7,'#DBF0CC',.8));
    const a=flight(phase,lane,cy,scale),b=flight(phase+.001,lane,cy,scale);
    sword(items,'startup-flying-sword-'+lane,a.x,a.y,.36*scale,Math.atan2(b.y-a.y,b.x-a.x)+Math.PI/2);
  }
  const bob=Math.sin(time*1.6)*9*scale,angle=-.12+Math.sin(time*.7)*.025;
  // Blade-shaped light keeps the focal point crisp instead of a filled aura disc.
  for(let i=0;i<3;i++)items.push({id:'startup-blade-light-'+i,kind:'panel',x:cx-(32+i*15)*scale,y:cy-207*scale+bob,w:(64+i*30)*scale,h:246*scale,points:[.5,0,.8,.17,1,.8,.5,1,0,.8,.2,.17],fill:'#81D6C5',opacity:(.026-i*.005)*(1+.25*Math.sin(time*2))});
  sword(items,'startup-spirit-sword',cx,cy+bob,1.22*scale,angle,true);
  const glint=(time*.4)%1;
  items.push({id:'startup-blade-glint',kind:'panel',x:cx-8*scale+(1-glint)*18*scale,y:cy+(-184+glint*166)*scale+bob,w:16*scale,h:3*scale,points:shard,fill:'#F2F8DF',opacity:Math.sin(glint*Math.PI)*.85});
  // Nine small light shards reflect completed resources; there is no clock-based progress.
  for(let i=0;i<9;i++)items.push({id:'startup-progress-'+i,kind:'panel',x:cx-102+i*24,y,w:12,h:4,points:[.25,0,1,0,.75,1,0,1],fill:'#D6CEAA',opacity:.12+.78*Math.max(0,Math.min(1,progress*9-i))});
  const tip=cx-102+Math.min(8,progress*9)*24;
  items.push({id:'startup-progress-spark',kind:'panel',x:tip-3,y:y-3,w:18,h:10,points:shard,fill:'#DEF1C9',opacity:error?0:.18+.12*Math.sin(time*3)});
  if(error)items.push(
    {id:'startup-state',kind:'text',x:65,y:retry.y-64,w:620,h:48,text:error,size:23,color:'#EDC6AD',align:'center'},
    {id:'startup-retry',kind:'panel',...retry,fill:'#25494C',stroke:'#A89165',radius:8,action:'page:retry'},
    {id:'startup-retry-label',kind:'text',...retry,text:'重新连接',size:25,color:'#F1E5C7',align:'center'},
  );
  return items;
}
