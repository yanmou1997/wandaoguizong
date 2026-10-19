/** Shared world-space state: render these same blade centres used for collision. */
export interface MoonBlade {
 active:boolean;id:number;kind:'boomerang'|'orbit';x:number;y:number;angle:number;radius:number;
 phase:1|2;telegraph:boolean;returning:boolean;
 originX:number;originY:number;aimAngle:number;side:number;age:number;delay:number;
 range:number;flightDuration:number;nextHitAt:number;
}
export interface MoonFoxCast {
 kind:'boomerang'|'sweep'|'orbit';x:number;y:number;angle:number;radius:number;arc:number;
 elapsed:number;telegraph:number;duration:number;phase:1|2;sweepIndex:number;
 startAngle:number;
}
export const MOON_FOX={
 boomerangTell:.6,boomerangFlight:2.4,boomerangRange:440,boomerangRadius:24,thirdBladeDelay:.15,
 sweepTell:.75,sweepRadius:190,sweepArc:140*Math.PI/180,sweepGap:.35,sweepFlash:.24,
 orbitTell:.8,orbitRadius:180,orbitBladeRadius:26,orbitDuration:3.2,orbitArc:150*Math.PI/180,
 bladeHitCooldown:.65,playerRadius:18,
} as const;
export function moonAngleDelta(a:number,b:number){return Math.atan2(Math.sin(a-b),Math.cos(a-b));}
export function inMoonSweep(x:number,y:number,cast:Pick<MoonFoxCast,'x'|'y'|'angle'|'radius'|'arc'>,padding=MOON_FOX.playerRadius){
 const dx=x-cast.x,dy=y-cast.y,d=Math.hypot(dx,dy);
 return d<=cast.radius+padding&&(d<=padding||Math.abs(moonAngleDelta(Math.atan2(dy,dx),cast.angle))<=cast.arc/2+Math.asin(Math.min(1,padding/d)));
}
export function moonSegmentDistance(x:number,y:number,ax:number,ay:number,bx:number,by:number){
 const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
 return Math.hypot(x-ax-dx*t,y-ay-dy*t);
}
