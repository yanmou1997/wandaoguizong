import {Graphics} from 'cc';
import {Element} from '../ui/HomeView';

/** Bake a panel's local transform into a shared Graphics path. The source
 * elements retain their exact order, outlines, rounded corners and rotation. */
export function combatPanelPath(g:Graphics,item:Element){
 const w=item.w,h=item.h,cx=item.x+w/2,cy=item.y+h/2,a=(item.rotation??0)*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a),flip=item.flipX?-1:1;
 const px=(x:number,y:number)=>cx+x*flip*cs-y*sn,py=(x:number,y:number)=>-cy-x*flip*sn-y*cs;
 const move=(x:number,y:number)=>g.moveTo(px(x,y),py(x,y)),line=(x:number,y:number)=>g.lineTo(px(x,y),py(x,y));
 const curve=(ax:number,ay:number,bx:number,by:number,x:number,y:number)=>g.bezierCurveTo(px(ax,ay),py(ax,ay),px(bx,by),py(bx,by),px(x,y),py(x,y));
 if(item.points){
  const p=item.points;move((p[0]-.5)*w,(p[1]-.5)*h);for(let i=2;i<p.length;i+=2)line((p[i]-.5)*w,(p[i+1]-.5)*h);
 }else{
  const l=-w/2,r=w/2,t=-h/2,b=h/2,radius=Math.max(0,Math.min(item.radius??0,w/2,h/2)),k=radius*.5522847498307936;
  if(!radius){move(l,t);line(r,t);line(r,b);line(l,b);}
  else{
   move(l+radius,t);line(r-radius,t);curve(r-radius+k,t,r,t+radius-k,r,t+radius);
   line(r,b-radius);curve(r,b-radius+k,r-radius+k,b,r-radius,b);
   line(l+radius,b);curve(l+radius-k,b,l,b-radius+k,l,b-radius);
   line(l,t+radius);curve(l,t+radius-k,l+radius-k,t,l+radius,t);
  }
 }
 g.close();
}
