import type {Element} from './HomeView';
import {EXPLORATION_ORNAMENTS} from './ExplorationOrnaments';
export const EXPLORE_INK='#173E3B',EXPLORE_MUTED='#526D61';
export type ExploreRect={x:number;y:number;w:number;h:number};
export function exploreInsets(top:number,bottom:number){
 const headerY=Math.max(0,top-145),resourceY=Math.max(top-7,headerY+118);
 // Keep the scroll viewport clear of the painted cloud above the fixed footer.
 return {headerY,resourceY,bodyTop:resourceY+57,bodyBottom:bottom-198,footerY:bottom-170};
}
export function exploreCutout(image:Element['image']):Element['image']{return image?.startsWith('disciplePortrait')?image.replace('disciplePortrait','explorePortrait') as Element['image']:image;}
export class ExplorationCanvas {
 e:Element[]=[];
 constructor(public origin=0,public scrolling=false){}
 push(item:Element){if(this.scrolling)item.scrollContent=true;this.e.push(item);return item;}
 text(id:string,text:string,x:number,y:number,w:number,h:number,size=26,color=EXPLORE_INK,font:Element['font']='roster',align:Element['align']='center'){
  return this.push({id,kind:'text',text,x,y:this.origin+y,w,h,size,color,font,align,lineHeight:size*1.2});
 }
 panel(id:string,x:number,y:number,w:number,h:number,fill:string,stroke?:string,action?:string,radius=0){return this.push({id,kind:'panel',x,y:this.origin+y,w,h,fill,stroke,action,radius,strokeWidth:1.5});}
 image(id:string,image:Element['image'],x:number,y:number,w:number,h:number,crop?:Element['crop'],fit:Element['fit']='contain',opacity=1){return this.push({id,kind:'image',image,x,y:this.origin+y,w,h,crop,fit,opacity,clip:fit==='cover'});}
 ornament(id:string,name:keyof typeof EXPLORATION_ORNAMENTS,x:number,y:number,w:number,h:number,opacity=1){
  const spec=EXPLORATION_ORNAMENTS[name];
  return this.image(id,'explorationOrnaments',x,y,w,h,spec.crop,'stretch',opacity);
 }
 /** Nine pieces retain the painted goldwork while only the blank silk stretches. */
 silk(id:string,x:number,y:number,w:number,h:number){
  const c=EXPLORATION_ORNAMENTS.scroll.crop,xx=[0,.17,.83,1],yy=[0,.24,.76,1];
  const dx=[0,Math.min(116,w*.17),w-Math.min(116,w*.17),w],dy=[0,60,h-60,h];
  for(let row=0;row<3;row++)for(let col=0;col<3;col++)this.image(`${id}-${row}-${col}`,'explorationOrnaments',x+dx[col],y+dy[row],dx[col+1]-dx[col],dy[row+1]-dy[row],{x:c.x+xx[col]*c.w,y:c.y+yy[row]*c.h,w:(xx[col+1]-xx[col])*c.w,h:(yy[row+1]-yy[row])*c.h},'stretch');
 }
 button(id:string,label:string,x:number,y:number,w:number,h:number,action:string,gold=false,size=42){
  this.ornament(id+'-art',gold?'goldButton':'jadeButton',x,y,w,h);
  const hit=this.panel(id,x+w*.10,y+h*.20,w*.80,h*.60,'#FFFFFF00',undefined,action);
  this.text(id+'-label',label,x+w*.14,y+h*.23,w*.69,h*.46,size,gold?EXPLORE_INK:'#FFF0C8','brush');
  return hit;
 }
}
export function explorationScrollMarker(key:string,top:number,bottom:number,height:number,background?:ExploreRect):Element{
 return {id:'explore-scroll-layout',kind:'panel',x:0,y:0,w:0,h:0,fill:'#FFFFFF00',scrollLayout:{key,top,bottom,height,background}};
}
