import type {Element} from '../ui/HomeView';
import type {PathBullet,PathEffect,PathRun} from './PathRun';
import {SWORD_VFX,swordElements} from './SwordVfx';

/** Presentation only: the spell's existing events and live projectile positions
 * drive these layers. Neither the formations nor their afterimages deal damage. */
export const SWORD_ARTIFACT_VFX=Object.freeze({rankSize:5,liteRankSize:3,masterScale:2.55,premiumProjectiles:12});
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const ease=(v:number)=>{v=clamp(v);return v*v*(3-2*v);};
const DEG=180/Math.PI;
type Point={x:number;y:number};
type Curve=(t:number)=>Point;
const DIAMOND=[0,.5,.5,0,1,.5,.5,1];

export const isSwordArtifactEffect=(kind:string)=>kind==='artifact-sword-array'||kind==='artifact-zhaxian';

/** A tapered curved strip, not a set of opaque rotated rectangles. Its bounds
 * keep all polygon coordinates normalized for both Canvas and Cocos Graphics. */
function ribbon(id:string,curve:Curve,width:number,fill:string,opacity:number,steps=24):Element{
 const left:Point[]=[],right:Point[]=[];
 for(let i=0;i<=steps;i++){
  const t=i/steps,p=curve(t),a=curve(Math.max(0,t-.005)),b=curve(Math.min(1,t+.005));
  const length=Math.hypot(b.x-a.x,b.y-a.y)||1,w=width*(.025+Math.pow(Math.sin(Math.PI*t),.7))*.5;
  const nx=-(b.y-a.y)/length*w,ny=(b.x-a.x)/length*w;
  left.push({x:p.x+nx,y:p.y+ny});right.push({x:p.x-nx,y:p.y-ny});
 }
 const vertices=left.concat(right.reverse()),xs=vertices.map(p=>p.x),ys=vertices.map(p=>p.y);
 const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(1,Math.max(...xs)-x),h=Math.max(1,Math.max(...ys)-y);
 return {id,kind:'panel',x,y,w,h,fill,opacity,points:vertices.flatMap(p=>[(p.x-x)/w,(p.y-y)/h])};
}

function flow(out:Element[],id:string,curve:Curve,width:number,alpha:number,lite=false){
 if(alpha<=.005)return;
 if(!lite)out.push(ribbon(id+'-mist',curve,width*3,'#65DEF1',alpha*.17));
 out.push(ribbon(id+'-jade',curve,width,'#9CEFF8',alpha*.55,lite?8:24));
 if(!lite)out.push(ribbon(id+'-light',curve,Math.max(.9,width*.25),'#E8FFFF',alpha*.9));
}

function blade(out:Element[],id:string,x:number,y:number,angle:number,scale:number,alpha:number,lite=false,ghost=false){
 if(alpha<=.005)return;
 const rad=angle/DEG,cs=Math.cos(rad),sn=Math.sin(rad),length=SWORD_VFX.bodyLength*scale;
 if(!lite)out.push({id:id+'-aura',kind:'panel',x:x-length*.57,y:y-18*scale,w:length*1.14,h:36*scale,rotation:angle,fill:'#65DCEB',opacity:alpha*.18,points:[0,.5,.23,.1,.74,.3,1,.5,.74,.7,.23,.9]});
 const parts=swordElements(id,x,y,angle,scale,lite,false,alpha),slender=scale>2?.62:.84;
 for(const part of parts){
  const dx=part.x+part.w/2-x,dy=part.y+part.h/2-y,normal=(-dx*sn+dy*cs)*(1-slender);
  part.x+=normal*sn;part.y-=normal*cs;const previous=part.h;part.h*=slender;part.y+=(previous-part.h)/2;
  if(ghost)part.fill=part.id.endsWith('-outline')?'#59BDCE':part.id.endsWith('-guard')?'#A7E6ED':'#E4FCFF';
 }
 out.push(...parts);
}

function spark(out:Element[],id:string,x:number,y:number,size:number,alpha:number){
 if(alpha<=.005)return;
 out.push({id,kind:'panel',x:x-size/2,y:y-1,w:size,h:2,fill:'#E6FFFF',rotation:-28,opacity:alpha,points:DIAMOND});
 out.push({id:id+'-cross',kind:'panel',x:x-size*.21,y:y-1,w:size*.42,h:2,fill:'#B4F5FF',rotation:62,opacity:alpha*.7,points:DIAMOND});
}

function formation(out:Element[],f:PathEffect,cx:number,cy:number,lite:boolean){
 const age=f.total-f.ttl,fade=ease(f.ttl/.22),open=.78+.22*ease(age/.10),side=f.tx>=f.x?1:-1;
 const x=f.x+cx-side*30,y=f.y+cy,alpha=(.65+.35*ease(age/.055))*fade;
 const turn=Math.max(-20,Math.min(20,Math.atan2(f.tx-f.x,-(f.ty-f.y))*DEG*.25));
 const count=lite?SWORD_ARTIFACT_VFX.liteRankSize:SWORD_ARTIFACT_VFX.rankSize,id='artifact-array-'+f.id;
 // Both ranks sit behind the actual player, anchored at the cast position.
 for(let row=0;row<2;row++){
  for(let i=0;i<count;i++){
   const t=i/(count-1),span=(row?205:275)*open,px=x+(t-.5)*span;
   const py=y-(row?108:185)-Math.sin(t*Math.PI)*(row?27:20)-ease(age/.16)*6;
   const drain=1-ease((age-(row?.25:.32)-t*.035)/.27),opacity=alpha*drain*(row?.98:.62);
   const angle=-90+(t-.5)*92+turn,scale=row?.92:.80;
   blade(out,id+'-rank'+row+'-'+i,px,py,angle,scale,opacity,lite,row===0);
  }
 }
 for(let i=0;i<(lite?2:3);i++){
  const rx=(151+i*18)*open,ry=31+i*7,start=-.43+i*.8+age*1.1;
  flow(out,id+'-flow'+i,t=>{const a=start+t*Math.PI*1.32;return {x:x+Math.cos(a)*rx,y:y-105-i*22+Math.sin(a)*ry};},i===1?6.5:4.2,alpha*(i===1?.90:.63),lite);
 }
 if(!lite)for(let i=0;i<5;i++){
  const a=i*1.13+age*.8;
  spark(out,id+'-spark'+i,x+Math.cos(a)*155,y-144+Math.sin(a)*63,7,alpha*.58);
 }
}

function targetArray(out:Element[],f:PathEffect,cx:number,cy:number,layer:'ground'|'air',lite:boolean){
 const p=clamp(1-f.ttl/f.total),x=f.x+cx,y=f.y+cy,alpha=ease(p/.1)*ease(f.ttl/.06),id='artifact-array-impact-'+f.id;
 if(layer==='ground'){
  for(let i=0;i<2;i++)flow(out,id+'-seal'+i,t=>{const a=t*Math.PI*1.55+i*Math.PI+p*.7;return {x:x+Math.cos(a)*f.radius*.7,y:y+Math.sin(a)*f.radius*.28};},3,alpha*.6,lite);
 }else{
  // The red-tier delayed area hit remains owned by PathRun at the original .8s.
  const radius=f.radius*(.72-ease((p-.55)/.45)*.48);
  for(let i=0;i<4;i++){
   const a=i*Math.PI/2-.35;
   blade(out,id+'-sword'+i,x+Math.cos(a)*radius,y-45+Math.sin(a)*radius*.5,(a+Math.PI)*DEG,.68,alpha*.55,lite,true);
  }
 }
}

function execution(out:Element[],f:PathEffect,cx:number,cy:number,layer:'ground'|'air',lite:boolean){
 const age=f.total-f.ttl,side=f.x>=f.tx?1:-1,fade=ease(f.ttl/.24),x=f.x+cx-side*54,y=f.y+cy-26,id='artifact-execution-'+f.id;
 if(layer==='ground'){
  for(let i=0;i<2;i++){
   const rx=72+ease(age/.28)*(24+i*15),ry=rx*.32,start=i*Math.PI+.3+age*.55;
   flow(out,id+'-seal'+i,t=>({x:x+Math.cos(start+t*Math.PI*1.42)*rx,y:y+19+Math.sin(start+t*Math.PI*1.42)*ry}),3.8,fade*(.8-i*.2),lite);
  }
  return;
 }
 // Damage is immediate in the current skill. The tip and contact flash are
 // therefore present on frame zero; only the blade's settling/echo is delayed.
 const angle=side>0?64:116,rad=angle/DEG,dx=Math.cos(rad),dy=Math.sin(rad);
 const scale=SWORD_ARTIFACT_VFX.masterScale*(.88+.12*ease(age/.08)),length=SWORD_VFX.bodyLength*scale;
 const steel=fade*(1-ease((age-.28)/.30)),centerX=x-dx*length*.49,centerY=y-dy*length*.49;
 const ghosts=lite?2:4;
 for(let i=0;i<ghosts;i++){
  const flank=i%2?-1:1,rank=Math.floor(i/2),spread=(33+rank*23)*(1-ease(age/.22));
  const gx=centerX-dy*spread*flank-dx*(36+rank*26),gy=centerY+dx*spread*flank-dy*(36+rank*26);
  blade(out,id+'-echo'+i,gx,gy,angle,1.24,.42*fade*(1-ease(age/.24)),true,true);
 }
 for(let i=0;i<(lite?1:2);i++){
  const flank=i?-1:1;
  flow(out,id+'-sweep'+i,t=>{const d=length*(1-t),bend=Math.sin(t*Math.PI)*(22+age*26)*flank;return {x:x-dx*d-dy*bend,y:y-dy*d+dx*bend};},6,steel,lite);
 }
 blade(out,id+'-master',centerX,centerY,angle,scale,steel,lite);
 const flash=1-ease(age/.18);
 if(flash>0){
  out.push({id:id+'-contact',kind:'panel',x:x-44,y:y-4,w:88,h:8,fill:'#FFFFFF',rotation:-side*21,opacity:flash,points:DIAMOND});
  out.push({id:id+'-cross',kind:'panel',x:x-26,y:y-2,w:52,h:4,fill:'#B6F6FF',rotation:side*61,opacity:flash,points:DIAMOND});
 }
 const arc=fade*(1-ease((age-.16)/.35)),radius=26+ease(age/.30)*52;
 flow(out,id+'-cut',t=>{const a=-.4+t*Math.PI*1.25;return {x:x+Math.cos(a)*radius,y:y+Math.sin(a)*radius*.38};},6,arc,lite);
 if(!lite)for(let i=0;i<4;i++){
  const a=i*1.7+.4,d=17+age*72;
  spark(out,id+'-shard'+i,x+Math.cos(a)*d,y+Math.sin(a)*d*.52,12*(1-clamp(age/.65)),fade*(1-ease(age/.52)));
 }
}

/** Ground / behind-player formation pass and front-of-target strike pass.
 * The danger-telegraph pass is still drawn after all of these effects. */
export function swordArtifactEffects(run:PathRun,cx:number,cy:number,layer:'ground'|'air'):Element[]{
 const out:Element[]=[],lite=run.bullets.items.filter(b=>b.active).length>48||run.effects.items.filter(f=>f.active).length>90;
 for(const f of run.effects.items){
  if(!f.active||!isSwordArtifactEffect(f.kind)||f.ttl<=0)continue;
  if(f.x+cx< -400||f.x+cx>1150||f.y+cy< -400||f.y+cy>2700)continue;
  if(f.kind==='artifact-zhaxian')execution(out,f,cx,cy,layer,lite);
  else if(f.damage>0)targetArray(out,f,cx,cy,layer,lite);
  else if(layer==='ground')formation(out,f,cx,cy,lite);
 }
 return out;
}

/** Actual artifact projectiles retain their homing, collision and coordinates.
 * The short two-strand wake follows each current heading and cannot tether it
 * to the caster or imply additional projectiles. */
export function swordArtifactProjectile(b:PathBullet,cx:number,cy:number,lite=false):Element[]{
 const out:Element[]=[],x=b.x+cx,y=b.y+cy-SWORD_VFX.flightLift,a=Math.atan2(b.vy,b.vx),dx=Math.cos(a),dy=Math.sin(a);
 const alpha=ease(b.ttl/.07),id='artifact-flight-'+b.id,lead=b.id%3===0,scale=lead?1:.65,tail=Math.min(lead?155:94,b.distance*.38),end=-SWORD_VFX.bodyLength*.49*scale;
 if(tail>1){
  for(let i=0;i<(lite||!lead?1:2);i++){
   const flank=i?-1:1,curve:Curve=t=>{const along=end-tail*(1-t),bend=Math.sin(t*Math.PI)*(i?6:4)*flank;return {x:x+dx*along-dy*bend,y:y+dy*along+dx*bend};};
   flow(out,id+'-wake'+i,curve,(i?2.2:5)*scale,alpha*(lead?i?.62:1:.72),lite||!lead);
  }
 }
 blade(out,id,x,y,a*DEG,scale,alpha,lite||!lead);
 return out;
}
