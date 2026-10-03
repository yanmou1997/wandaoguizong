import {PathRun, Summon} from './PathRun';
import {Element} from '../ui/HomeView';

export const saturate=(v:number)=>Math.max(0,Math.min(1,v));
export const smooth=(v:number)=>{const t=saturate(v);return t*t*(3-2*t);};
/** Envelope is measured in seconds, independently of combat damage deadlines. */
export function envelope(age:number,remaining:number,attack=.09,release=.18){return smooth(age/attack)*smooth(remaining/release);}
export type Fidelity='HighFidelity'|'Lite';
export type AnimalPose='Idle'|'Follow'|'Search'|'Target'|'Run'|'AttackWindup'|'Pounce'|'Attack'|'ShortRecover'|'Hit'|'Return';
export interface PetPose {x:number;y:number;born:number;phase:number;facing:number;turn:number;pitch:number;lift:number;alpha:number;state:AnimalPose;lastPulse:number;hp:number;hitUntil:number;kind:Summon['kind'];form:Summon['form'];active:boolean;frame:number;previousFrame:number;frameAt:number;}
/** Fixed-size presentation cache. It never writes simulation positions or consumes RNG. */
export class CombatPresentation {
 time=-1;fidelity:Fidelity='HighFidelity';
 readonly pets:PetPose[]=Array.from({length:28},()=>({x:0,y:0,born:-1,phase:0,facing:1,turn:1,pitch:0,lift:0,alpha:0,state:'Idle',lastPulse:0,hp:0,hitUntil:0,kind:'wolf',form:'permanent',active:false,frame:0,previousFrame:0,frameAt:0}));
 update(run:PathRun){
  if(this.time===run.time)return;
  const dt=this.time<0?0:Math.max(0,Math.min(.05,run.time-this.time));this.time=run.time;
  const load=run.effects.items.reduce((n,f)=>n+Number(f.active),0)+run.bullets.items.reduce((n,b)=>n+Number(b.active),0);
  if(load>80)this.fidelity='Lite';else if(load<52)this.fidelity='HighFidelity';
  for(const s of run.summons.items){const p=this.pets[s.id];
   if(!s.active){p.alpha=Math.max(0,p.alpha-dt/.2);p.active=p.alpha>0;continue;}
   if(p.born!==s.age||!p.active){Object.assign(p,{x:s.x,y:s.y,born:s.age,phase:0,facing:s.facing,turn:1,pitch:0,lift:0,alpha:0,lastPulse:0,hp:s.hp,hitUntil:0,kind:s.kind,form:s.form,active:true});}
   if(s.hp<p.hp)p.hitUntil=run.time+.1;p.hp=s.hp;
   const attack=s.attackPulse>p.lastPulse+.02;p.lastPulse=s.attackPulse;
   if(attack)p.phase=.42;else p.phase=Math.max(0,p.phase-dt);
   const target=run.nearest(s.x,s.y,410),dx=s.x-p.x,dy=s.y-p.y,speed=Math.hypot(dx,dy)/Math.max(dt,.016);
   let tx=s.x,ty=s.y;
   // A stable visual slot also applies in melee; collision and reach stay in PathRun.
   if(!s.temp){const angle=s.id*2.399,slot=target?20:28;tx+=Math.cos(angle)*slot;ty+=Math.sin(angle)*slot;
    for(const other of run.summons.items)if(other.active&&!other.temp&&other.id!==s.id){const q=this.pets[other.id],xx=p.x-q.x,yy=p.y-q.y,d=Math.hypot(xx,yy);if(d<66){const a=d>.1?Math.atan2(yy,xx):angle;tx+=Math.cos(a)*(66-d)*.45;ty+=Math.sin(a)*(66-d)*.45;}}
    const d=Math.hypot(tx-run.x,ty-run.y);if(d<65){tx=run.x+Math.cos(angle)*65;ty=run.y+Math.sin(angle)*65;}
   }
   const offset=Math.hypot(tx-s.x,ty-s.y);if(offset>72){tx=s.x+(tx-s.x)*72/offset;ty=s.y+(ty-s.y)*72/offset;}
   const distance=Math.hypot(tx-p.x,ty-p.y),step=Math.min(distance,(s.kind==='eagle'?340:260)*dt),gain=Math.min(1,dt*14);
   if(distance>0){const k=Math.min(step/distance,gain);p.x+=(tx-p.x)*k;p.y+=(ty-p.y)*k;}
   const desired=target?target.x-p.x:dx;if(Math.abs(desired)>8&&p.facing!==Math.sign(desired)){p.turn-=dt*12;if(p.turn<=.15){p.facing=Math.sign(desired);p.turn=.15;}}else p.turn=Math.min(1,p.turn+dt*12);
   const elapsed=.42-p.phase,leap=p.phase>0?Math.sin(saturate(elapsed/.42)*Math.PI):0;
   const targetDistance=target?Math.hypot(target.x-p.x,target.y-p.y):Infinity;
   p.state=run.time<p.hitUntil?'Hit':p.phase>.34?'AttackWindup':p.phase>.19?'Pounce':p.phase>.10?'Attack':p.phase>.04?'ShortRecover':p.phase>0?'Return':target?speed>32?'Run':targetDistance>250?'Search':'Target':speed>32?'Return':speed>5?'Follow':'Idle';
   const frame=p.state==='Target'||p.state==='Search'||p.state==='AttackWindup'?3:p.state==='Pounce'||p.state==='Attack'?4:p.state==='Return'||p.state==='ShortRecover'||p.state==='Hit'?5:p.state==='Run'||p.state==='Follow'||s.kind==='eagle'?1+Math.floor(run.time*(s.kind==='turtle'?4:8)+s.id)%2:0;
   if(frame!==p.frame){p.previousFrame=p.frame;p.frame=frame;p.frameAt=run.time;}
   const gait=Math.sin(run.time*(s.kind==='turtle'?6:13)+s.id*1.7);
   p.lift=s.kind==='eagle'?22+Math.sin(run.time*4+s.id)*7-leap*17:leap*(s.kind==='turtle'?3:12)+(speed>12?Math.abs(gait)*3:Math.sin(run.time*2+s.id));
   p.pitch+=( (p.state==='Hit'?p.facing*8:leap*p.facing*(s.kind==='eagle'?22:-10)+(speed>12?gait*2:0))-p.pitch)*Math.min(1,dt*18);
   p.alpha=envelope(run.time-s.age,s.ttl,.16,.24)*(s.form==='soul'?.55:1);
  }
 }
}
const presentations=new WeakMap<PathRun,CombatPresentation>();
export function presentation(run:PathRun){let p=presentations.get(run);if(!p){p=new CombatPresentation();presentations.set(run,p);}p.update(run);return p;}
const columns=[0,239,477,690,921,1153,1374],rows=[0,245,510,710,899,1145];
export function animalSprite(id:string,kind:Summon['kind'],frame:number,x:number,y:number,size:number,alpha=1,rotation=0,flipX=false):Element{
 const row={wolf:0,eagle:1,fox:2,turtle:3,deer:4,mythic:0}[kind],col=Math.max(0,Math.min(5,frame));
 return {id,kind:'image',image:'beastMotionAtlas',x:x-size/2,y:y-size*.87,w:size,h:size,opacity:alpha,rotation,flipX,fit:'contain',crop:{x:columns[col]/1374,y:rows[row]/1145,w:(columns[col+1]-columns[col])/1374,h:(rows[row+1]-rows[row])/1145}};
}
/** Damage numbers are aggregated for display only; combat accounting stays exact. */
export function damageLabels(run:PathRun,cx:number,cy:number):Element[]{
 const groups:{x:number;y:number;value:number;ttl:number;heal:boolean;id:number}[]=[];
 for(const f of run.floats.items)if(f.active){const value=Number(f.text.replace(/[^0-9.]/g,'')),g=groups.find(g=>g.heal===f.heal&&Math.hypot(g.x-f.x,g.y-f.y)<42&&Math.abs(g.ttl-f.ttl)<.16);if(g){g.value+=value;g.ttl=Math.max(g.ttl,f.ttl);}else groups.push({x:f.x,y:f.y,value,ttl:f.ttl,heal:f.heal,id:f.id});}
 return groups.map(g=>({id:'float-'+g.id,kind:'text',text:(g.heal?'+':'−')+g.value,x:g.x+cx-45+(g.id%3-1)*9,y:g.y+cy-26,w:90,h:28,size:g.heal?21:19,color:g.heal?'#B7D8A5':'#E9D9BA',opacity:.72*envelope(.7-g.ttl,g.ttl,.04,.24),align:'center'}));
}
