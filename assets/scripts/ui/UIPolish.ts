import {Element} from './HomeView';
import {UI} from './UITokens';
/** Shared presentation rules; does not change any progression or resource model. */
export function polishUI(items:Element[],screen:string,top:number,height:number,navY:number,enterAt:number,locked:boolean,mode:'tab'|'push'|'pop'='tab'){
 const main=/^(recruit|roster-recruit|alchemy-main|explore-main|battle-start|modal-confirm|modal-view|train-stone|battle-result)$/;
 const danger=/dismiss|battle-retreat/;
 for(const e of items){
  if(e.kind==='panel'){
   if(/^(training-paper|growth-paper|break-paper|break-result-paper)$/.test(e.id))e.skin='paper';
   else if(/^(alchemy-main|explore-main|roster-recruit|recruit|break-begin|growth-use|training-pill)$/.test(e.id))e.skin='gold';
   else if(/^(training-progress-paper|training-status-paper|growth-target|growth-pill-)/.test(e.id))e.skin='paper';
   else if(/^(growth-back|alchemist-choose)$/.test(e.id))e.skin='jade';
  }
  if(screen!=='disciple'&&e.kind==='panel'&&e.action&&e.action!=='blocked'&&!e.id.startsWith('nav-')&&!e.id.startsWith('map-')&&!e.id.startsWith('approved-hit-')){
   if(main.test(e.id)){e.gradient=UI.button.main;e.stroke=UI.colors.gold;e.strokeWidth=2;e.radius=10;}
   else if(danger.test(e.id)){e.gradient=UI.button.danger;e.stroke='#AF7770';}
   else if(/prev|next|choose|auto|training-entry/.test(e.id)){e.gradient=UI.button.secondary;e.stroke='#849C87';}
  }
  if(e.kind==='text'&&e.size&&e.size<20&&!/poem|seal|pennant|role-|trait-seal|turn-|unit-|card-locked|position/.test(e.id))e.size=20;
  if(screen!=='disciple'&&!e.id.startsWith('nav-')&&!e.id.startsWith('disciple-nav-')&&!/^(back|sky|modal-|toast-|picker-)/.test(e.id)&&!e.transition&&enterAt)e.transition={at:enterAt,duration:mode==='tab'?UI.motion.tab:UI.motion.push,dx:mode==='push'?18:mode==='pop'?-18:0,dy:mode==='tab'?9:0,fade:true};
 }
 const modal=items.find(e=>e.id==='modal-panel');
 if(modal&&items.some(e=>e.action==='close')){items.push({id:'modal-x',kind:'panel',x:modal.x+modal.w-77,y:modal.y+9,w:60,h:60,fill:'#FFFFFF00',stroke:'#FFFFFF00',action:'close'},{id:'modal-x-label',kind:'text',text:'×',x:modal.x+modal.w-77,y:modal.y+9,w:60,h:60,size:32,color:'#B8B49E',align:'center'});}
 const targets=items.filter(e=>e.action&&e.action!=='blocked');
 for(const e of targets){let x=e.x-(Math.max(88,e.w)-e.w)/2,y=e.y-(Math.max(88,e.h)-e.h)/2,right=x+Math.max(88,e.w),bottom=y+Math.max(88,e.h);
  for(const other of targets){if(other===e)continue;if(other.y<e.y+e.h&&other.y+other.h>e.y){if(other.x>=e.x+e.w)right=Math.min(right,(e.x+e.w+other.x)/2);if(other.x+other.w<=e.x)x=Math.max(x,(other.x+other.w+e.x)/2);}if(other.x<e.x+e.w&&other.x+other.w>e.x){if(other.y>=e.y+e.h)bottom=Math.min(bottom,(e.y+e.h+other.y)/2);if(other.y+other.h<=e.y)y=Math.max(y,(other.y+other.h+e.y)/2);}}
  // `top` is the body inset below the WeChat capsule, not a boundary for
  // headers placed safely to its left. Clamp only the enlarged touch padding;
  // never cut away the visible control (which could produce negative height).
  const left=Math.max(0,Math.min(e.x,x)),upper=Math.max(0,Math.min(e.y,Math.max(top-8,y)));
  right=Math.min(750,Math.max(e.x+e.w,right));bottom=Math.min(height,Math.max(e.y+e.h,bottom));
  e.hit={x:left,y:upper,w:right-left,h:bottom-upper};
  if(e.disabled){e.fill=UI.colors.disabled;e.gradient=undefined;e.opacity=.5;}
 }
 const toast=items.find(e=>e.id==='toast-panel');if(toast){const delta=Math.min(navY-120,height*.73)-toast.y;for(const e of items.filter(e=>e.id.startsWith('toast-')))e.y+=delta;}
 const mainActions=items.filter(e=>e.action&&main.test(e.id));for(const e of mainActions){const label=items.find(i=>i.id===e.id+'-label');if(label)label.size=Math.max(28,label.size??28);}
 return items;
}
