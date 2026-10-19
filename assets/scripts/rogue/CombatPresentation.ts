import {PathRun} from './PathRun';
import {Element} from '../ui/HomeView';

export const saturate=(v:number)=>Math.max(0,Math.min(1,v));
export const smooth=(v:number)=>{const t=saturate(v);return t*t*(3-2*t);};
/** Envelope is measured in seconds, independently of combat damage deadlines. */
export function envelope(age:number,remaining:number,attack=.09,release=.18){return smooth(age/attack)*smooth(remaining/release);}
export type Fidelity='HighFidelity'|'Lite';
/** Presentation quality cache; it never changes combat state or consumes RNG. */
export class CombatPresentation {
 time=-1;fidelity:Fidelity='HighFidelity';
 update(run:PathRun){
  if(this.time===run.time)return;
  this.time=run.time;
  const load=run.effects.items.reduce((n,f)=>n+Number(f.active),0)+run.bullets.items.reduce((n,b)=>n+Number(b.active),0);
  if(load>80)this.fidelity='Lite';else if(load<52)this.fidelity='HighFidelity';
 }
}
const presentations=new WeakMap<PathRun,CombatPresentation>();
export function presentation(run:PathRun){let p=presentations.get(run);if(!p){p=new CombatPresentation();presentations.set(run,p);}p.update(run);return p;}
/** Damage numbers are aggregated for display only; combat accounting stays exact. */
export function damageLabels(run:PathRun,cx:number,cy:number):Element[]{
 const groups:{x:number;y:number;value:number;ttl:number;heal:boolean;id:number}[]=[];
 for(const f of run.floats.items)if(f.active){const value=Number(f.text.replace(/[^0-9.]/g,'')),g=groups.find(g=>g.heal===f.heal&&Math.hypot(g.x-f.x,g.y-f.y)<42&&Math.abs(g.ttl-f.ttl)<.16);if(g){g.value+=value;g.ttl=Math.max(g.ttl,f.ttl);}else groups.push({x:f.x,y:f.y,value,ttl:f.ttl,heal:f.heal,id:f.id});}
 return groups.map(g=>({id:'float-'+g.id,kind:'text',text:(g.heal?'+':'−')+g.value,x:g.x+cx-45+(g.id%3-1)*9,y:g.y+cy-26,w:90,h:28,size:g.heal?21:19,color:g.heal?'#B7D8A5':'#E9D9BA',opacity:.72*envelope(.7-g.ttl,g.ttl,.04,.24),align:'center'}));
}
