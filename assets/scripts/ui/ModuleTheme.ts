import {Element,IconName} from './HomeView';
import {AlchemyArtId,alchemyIconCrop,alchemyIconImage} from '../alchemy/AlchemyIcons';

export const MODULE_INK='#173E43',MODULE_JADE='#20554F',MODULE_GOLD='#C7A768',MODULE_PAPER='#FAF6EAF5';

/** Shared live controls for the three landscape pages; never a flattened UI image. */
export class ModulePage {
  e:Element[]=[];origin:number;scale:number;
  constructor(top:number,bottom:number){this.origin=top+92;this.scale=(bottom-this.origin-10)/1000;}
  y(n:number){return this.origin+n*this.scale;}
  panel(id:string,x:number,y:number,w:number,h:number,fill:string,stroke?:string,action?:string,radius=8){
    const item:Element={id,kind:'panel',x,y:this.y(y),w,h:h*this.scale,fill,stroke,strokeWidth:stroke?2:0,action,radius};this.e.push(item);return item;
  }
  text(id:string,value:string,x:number,y:number,w:number,h:number,size=24,color=MODULE_INK,align:'left'|'center'='center',font:Element['font']='roster'){
    const s=Math.max(18,size*Math.min(1,this.scale));
    const item:Element={id,kind:'text',text:value,x,y:this.y(y),w,h:h*this.scale,size:s,lineHeight:s*1.12,color,align,font};this.e.push(item);return item;
  }
  image(id:string,image:Element['image'],x:number,y:number,w:number,h:number,crop?:Element['crop'],opacity=1,fit:Element['fit']='cover'){
    const item:Element={id,kind:'image',image,x,y:this.y(y),w,h:h*this.scale,crop,opacity,fit,clip:true};this.e.push(item);return item;
  }
  icon(id:string,name:IconName,x:number,y:number,size:number,color=MODULE_JADE){
    const d=Math.min(size,size*this.scale),item:Element={id,kind:'icon',icon:name,x,y:this.y(y)+(size*this.scale-d)/2,w:d,h:d,color,strokeWidth:3};this.e.push(item);return item;
  }
  art(id:string,key:AlchemyArtId,x:number,y:number,w:number,h:number,opacity=1){return this.image(id,alchemyIconImage(key),x,y,w,h,alchemyIconCrop(key),opacity,'contain');}
  paper(id:string,x:number,y:number,w:number,h:number){
    const card=this.panel(id,x,y,w,h,MODULE_PAPER,MODULE_GOLD,undefined,9);
    this.panel(id+'-inset',x+5,y+5/this.scale,w-10,h-10/this.scale,'#FFFFFF00','#D8C99E',undefined,5);
    if(h>100)this.image(id+'-watermark','discipleLandscape',x+w*.68,y+9/this.scale,w*.30,h-18/this.scale,{x:.58,y:.68,w:.4,h:.25},.075);
    for(const [i,dx,dy] of [[0,0,0],[1,1,0],[2,0,1],[3,1,1]]){
      const cx=x+(dx?w-12:12),cy=this.y(y)+(dy?h*this.scale-12:12);
      this.e.push({id:id+'-corner-'+i,kind:'panel',x:cx-5,y:cy-5,w:10,h:10,fill:'#FFFFFF00',stroke:MODULE_GOLD,strokeWidth:1.5,points:[.5,0,1,.5,.5,1,0,.5]});
    }
    return card;
  }
  button(id:string,label:string,x:number,y:number,w:number,h:number,action:string,gold=false){
    const item=this.panel(id,x,y,w,h,gold?'#B49250':MODULE_JADE,MODULE_GOLD,action,7);
    item.gradient=gold?['#CBB074','#99743F']:['#3A7067','#1B4844'];
    this.panel(id+'-inset',x+4,y+4/this.scale,w-8,h-8/this.scale,'#FFFFFF00',gold?'#F1DB9F':'#CABC87',undefined,4);
    if(gold){
      this.panel(id+'-shine',x+7,y+7/this.scale,w-14,1/this.scale,'#F9E8B8');
      for(const dx of [22,w-22])this.e.push({id:id+'-gem-'+dx,kind:'panel',x:x+dx-4,y:this.y(y)+h*this.scale/2-4,w:8,h:8,fill:'#FFFFFF00',stroke:'#EEDBA8',strokeWidth:1,points:[.5,0,1,.5,.5,1,0,.5]});
    }
    this.text(id+'-label',label,x+8,y+3,w-16,h-6,gold?34:25,'#FFF2D5','center',gold?'brush':'roster');return item;
  }
  tag(id:string,label:string,x:number,y:number,w:number,h:number,selected:boolean,action?:string){
    const item=this.panel(id,x,y,w,h,selected?MODULE_JADE:'#FAF6EAF5',MODULE_GOLD,action,0);item.points=[0,.2,.06,0,.94,0,1,.2,1,.8,.94,1,.06,1,0,.8];
    this.text(id+'-label',label,x+7,y+2,w-14,h-4,25,selected?'#FFF0CE':MODULE_INK);return item;
  }
}

export function moduleShell(title:string,top:number,height:number,stones:number,herbs:number,backAction='nav:home'):Element[]{
  const headerY=Math.max(12,top-90),resourceY=top+8;
  return [
    {id:'module-scene-bg',kind:'image',image:'discipleLandscape',x:0,y:0,w:750,h:height,fit:'cover',clip:true},
    {id:'module-header',kind:'panel',x:0,y:headerY,w:448,h:75,fill:'#173F3BED',stroke:MODULE_GOLD,strokeWidth:2,points:[0,0,1,0,.95,.42,.86,.83,.74,1,0,1]},
    {id:'module-back',kind:'panel',x:18,y:headerY+4,w:80,h:66,fill:'#FFFFFF00',action:backAction},
    {id:'module-back-label',kind:'text',text:'❮',x:24,y:headerY+5,w:60,h:60,size:40,lineHeight:44,color:'#F4E2B5',font:'roster',align:'center'},
    {id:'module-title',kind:'text',text:title,x:109,y:headerY+7,w:282,h:59,size:40,lineHeight:44,color:'#F9ECCE',font:'brush',align:'left'},
    {id:'module-header-gem',kind:'panel',x:402,y:headerY+28,w:16,h:16,fill:'#FFFFFF00',stroke:MODULE_GOLD,strokeWidth:2,points:[.5,0,1,.5,.5,1,0,.5]},
    {id:'module-resources',kind:'panel',x:26,y:resourceY,w:676,h:48,fill:'#FAF6EAEF',stroke:MODULE_GOLD,strokeWidth:1.5,points:[0,.5,.035,0,.965,0,1,.5,.965,1,.035,1]},
    {id:'module-stone-icon',kind:'icon',icon:'stone',x:62,y:resourceY+9,w:30,h:30,color:MODULE_JADE,strokeWidth:3},
    {id:'module-stone',kind:'text',text:'灵石 '+stones,x:105,y:resourceY+5,w:249,h:38,size:25,lineHeight:28,color:MODULE_INK,font:'roster',align:'left'},
    {id:'module-resource-rule',kind:'panel',x:369,y:resourceY+11,w:1,h:26,fill:'#C7A76880'},
    {id:'module-herb-icon',kind:'icon',icon:'herb',x:395,y:resourceY+9,w:30,h:30,color:MODULE_JADE,strokeWidth:3},
    {id:'module-herb',kind:'text',text:'灵草 '+herbs,x:438,y:resourceY+5,w:224,h:38,size:25,lineHeight:28,color:MODULE_INK,font:'roster',align:'left'},
  ];
}
