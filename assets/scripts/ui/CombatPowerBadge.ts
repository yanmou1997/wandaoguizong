import type {Element} from './HomeView';
import {POWER_FONT_LINE,POWER_FONT_SIZE,powerTextWidth} from './PowerFontData';

/** Keep ordinary values exact, and abbreviate large realms without rounding up. */
export function formatCombatPower(value:number):string {
  const power=Number.isFinite(value)?Math.max(0,Math.round(value)):0;
  if(power<1000000)return String(power).replace(/\B(?=(\d{3})+(?!\d))/g,',');
  const unit=power>=100000000?100000000:10000;
  return (Math.floor(power/unit*100)/100).toFixed(2).replace(/\.?0+$/,'')+(unit===10000?'万':'亿');
}

/** Approved B: an open red-gold flame sweep with live, embossed gold lettering. */
export function combatPowerBadge(id:string,value:number,x:number,y:number,w:number,h:number,options:{featured?:boolean;caption?:string;valueId?:string}={}):Element[]{
  const featured=!!options.featured,caption=options.caption??'战力',copy=formatCombatPower(value);
  const captionSize=featured?25:h>=50?26:20,captionW=powerTextWidth(caption,captionSize)+2;
  const captionX=x+w*.25,numberX=captionX+captionW+(featured?7:3),numberW=x+w-10-numberX;
  const numberSize=Math.min(featured?48:h>=50?38:32,h*.70,(numberW-2)/powerTextWidth(copy,1));
  // One shared baseline keeps compact cards readable. The art remains inside
  // this box, so it cannot spill into the realm tags or the attributes below.
  const baseline=y+h*.70;
  const label=(textId:string,text:string,tx:number,tw:number,size:number):Element=>({
    id:textId,kind:'text',text,x:tx,y:baseline-size,w:tw,h:size*POWER_FONT_LINE/POWER_FONT_SIZE+1,
    size,lineHeight:size*POWER_FONT_LINE/POWER_FONT_SIZE,color:'#FFFFFF',font:'power',align:'left',
  });
  return [
    {id:id+'-art',kind:'image',image:'powerFlame',x,y,w,h,fit:'stretch',crop:{x:0,y:.12,w:1,h:.76}},
    label(id+'-caption',caption,captionX,captionW,captionSize),
    label(options.valueId??id,copy,numberX,numberW,numberSize),
  ];
}
