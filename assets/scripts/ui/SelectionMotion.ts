import {Element} from './HomeView';
/** Absolute time means countdown redraws do not restart a selection animation. */
export function selectionMotion(t:NonNullable<Element['transition']>,now:number){
 const progress=Math.max(0,Math.min(1,(now-t.at)/t.duration)),remaining=Math.pow(1-progress,3);
 return {dx:(t.dx??0)*remaining,dy:(t.dy??0)*remaining,scale:1+((t.scale??1)-1)*remaining,alpha:t.exit?remaining:t.fade?1-remaining:1,done:progress===1};
}
