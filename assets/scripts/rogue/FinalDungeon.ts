/** The final arena and all four questions share these world-space rules. */
export const FINAL_ARENA={x:1100,y:1100,radius:700,playerRadius:675};
export type FinalSkill='wheel'|'rings'|'beats'|'corruption';
export interface FinalCast {
 kind:FinalSkill; startedAt:number; duration:number; direction:number; angle:number;
 gateAngle:number; gateRadius:number; gateUsed:boolean; hitAt:number;
 nextEvent:number; correct:number; middleCorrect:boolean;
 safe:{x:number;y:number}[];
}
export function finalRadius(x:number,y:number){return Math.hypot(x-FINAL_ARENA.x,y-FINAL_ARENA.y);}
export function finalAngle(x:number,y:number){return Math.atan2(y-FINAL_ARENA.y,x-FINAL_ARENA.x);}
export function angleDelta(a:number,b:number){return Math.atan2(Math.sin(a-b),Math.cos(a-b));}
export function clampFinalPoint(x:number,y:number,radius=FINAL_ARENA.playerRadius){const d=finalRadius(x,y);if(d<=radius)return {x,y};return {x:FINAL_ARENA.x+(x-FINAL_ARENA.x)*radius/d,y:FINAL_ARENA.y+(y-FINAL_ARENA.y)*radius/d};}
export function wheelAngle(cast:FinalCast,time:number){return cast.angle-cast.direction*Math.PI/9*Math.max(0,time-cast.startedAt-2);}
export function wheelHit(cast:FinalCast,time:number,x:number,y:number){const r=finalRadius(x,y);return r>=160&&r<=FINAL_ARENA.radius&&Math.abs(angleDelta(finalAngle(x,y),wheelAngle(cast,time)))<Math.PI/12;}
export function gatePosition(cast:FinalCast){return {x:FINAL_ARENA.x+Math.cos(cast.gateAngle)*cast.gateRadius,y:FINAL_ARENA.y+Math.sin(cast.gateAngle)*cast.gateRadius};}
export function corruptionSafe(cast:FinalCast,x:number,y:number){return cast.safe.some(p=>Math.hypot(x-p.x,y-p.y)<=180);}
export function makeCorruptionSafe(x:number,y:number):{x:number;y:number}[]{const a=finalAngle(x,y),r=finalRadius(x,y),near=clampFinalPoint(x,y,520);return [r<260?{x:FINAL_ARENA.x+Math.cos(a)*260,y:FINAL_ARENA.y+Math.sin(a)*260}:near,{x:FINAL_ARENA.x-Math.cos(a)*470,y:FINAL_ARENA.y-Math.sin(a)*470}];}
