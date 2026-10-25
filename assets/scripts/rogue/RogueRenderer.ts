import {CompactGraphics} from '../ui/CompactGraphics';
import {Node,Layers,UITransform,Graphics,Color,Sprite,SpriteFrame,Rect,Size,Vec2,Label,UIOpacity} from 'cc';
import {Element} from '../ui/HomeView';
import {combatPanelPath} from './CombatPanelPath';

type RenderNode={node:Node;kind:string;style:string;x:number;y:number;angle:number;scale:number;opacity:number;transform:UITransform;alpha:UIOpacity;sprite?:Sprite;label?:Label;graphics?:Graphics;panels?:Element[]};
type RenderItem=Element&{panels?:Element[]};

/** Reuse combat nodes and geometry. Inactive nodes live outside the scene tree. */
export class RogueRenderer {
 private nodes=new Map<string,RenderNode>();private frames=new Map<string,SpriteFrame>();private colors=new Map<string,Color>();private visible=new Set<string>();private nextVisible=new Set<string>();
 private idle:Record<string,RenderNode[]>={panel:[],image:[],text:[]};
 private readonly idleLimit:Record<string,number>={panel:96,image:96,text:32};
 private tint=new Color();
 private readonly warmCrops:{image:string;crop:{x:number;y:number;w:number;h:number}}[]=[
  ...Array.from({length:6},(_,i)=>({image:'enemyAtlas',crop:{x:i%3/3,y:Math.floor(i/3)/2,w:1/3,h:1/2}})),
  ...Array.from({length:2},(_,i)=>({image:'moonFoxAtlas',crop:{x:i/2,y:0,w:.5,h:1}})),
  ...Array.from({length:4},(_,i)=>({image:'combatInkAtlas',crop:{x:i%2/2,y:Math.floor(i/2)/2,w:.5,h:.5}})),
  ...Array.from({length:6},(_,i)=>({image:'battleCalligraphy',crop:{x:i%2/2,y:Math.floor(i/2)/3,w:.5,h:1/3}})),
 ];private warmCursor=0;
 constructor(private parent:Node,private sprites:Map<string,SpriteFrame>){}
 private color(hex:string){let c=this.colors.get(hex);if(!c){c=new Color().fromHEX(hex);this.colors.set(hex,c);}return c;}
 private frame(image:string,crop?:{x:number;y:number;w:number;h:number}){const source=this.sprites.get(image);if(!source)return undefined;if(!crop)return source;const key=image+JSON.stringify(crop);let frame=this.frames.get(key);if(!frame){const size=source.originalSize;frame=source.clone();frame.rect=new Rect(crop.x*size.width,crop.y*size.height,crop.w*size.width,crop.h*size.height);frame.originalSize=new Size(crop.w*size.width,crop.h*size.height);frame.offset=new Vec2();this.frames.set(key,frame);}return frame;}
 private prewarm(){let work=0;while(this.warmCursor<this.warmCrops.length&&work<4){const task=this.warmCrops[this.warmCursor];if(!this.sprites.has(task.image))break;this.frame(task.image,task.crop);this.warmCursor++;work++;}}
 private retire(id:string,v:RenderNode){
  this.nodes.delete(id);v.panels=undefined;v.node.active=false;v.node.removeFromParent();
  const pool=this.idle[v.kind];if(pool.length<this.idleLimit[v.kind])pool.push(v);else v.node.destroy();
 }
 private acquire(id:string,kind:string){
  let v=this.idle[kind].pop();
  if(v){v.node.name=id;v.style='';v.x=v.y=v.angle=v.scale=v.opacity=NaN;}
  else{
   const node=new Node(id);node.layer=Layers.Enum.UI_2D;
   v={node,kind,style:'',x:NaN,y:NaN,angle:NaN,scale:NaN,opacity:NaN,transform:node.addComponent(UITransform),alpha:node.addComponent(UIOpacity)};
   if(kind==='image'){v.sprite=node.addComponent(Sprite);v.sprite.sizeMode=Sprite.SizeMode.CUSTOM;}
   else if(kind==='text'){
    const label=v.label=node.addComponent(Label);label.fontFamily='KaiTi';label.horizontalAlign=Label.HorizontalAlign.CENTER;label.verticalAlign=Label.VerticalAlign.CENTER;label.overflow=Label.Overflow.SHRINK;
    label.cacheMode=Label.CacheMode.CHAR;
   }else v.graphics=node.addComponent(CompactGraphics);
  }
  this.parent.addChild(v.node);v.node.active=true;this.nodes.set(id,v);return v;
 }
 /** Resolve the live node for a logical effect, including a merged panel. */
 nodeFor(id:string){return this.nodes.get(id)?.node??[...this.nodes.values()].find(v=>v.panels?.some(p=>p.id===id))?.node;}
 private batches(elements:Element[]):RenderItem[]{
  const items:RenderItem[]=[];let panels:Element[]|undefined;
  for(const item of elements){
   if(item.kind==='image'||item.kind==='text'){items.push(item);panels=undefined;continue;}
   if(!panels){panels=[];items.push({id:'panel-batch:'+item.id,kind:'panel',x:0,y:0,w:0,h:0,panels});}
   panels.push(item);
  }
  return items;
 }
 draw(elements:Element[]){
  const items=this.batches(elements);
  this.prewarm();const nextVisible=this.nextVisible;nextVisible.clear();
  for(const item of items)nextVisible.add(item.id);
  // Retire BEFORE allocating/reordering. Otherwise absent nodes force hundreds
  // of surviving siblings to move every frame, and cannot be reused this frame.
  for(const id of this.visible)if(!nextVisible.has(id)){const v=this.nodes.get(id);if(v)this.retire(id,v);}
  let order=0;
  for(const item of items){
   const kind=item.kind==='image'?'image':item.kind==='text'?'text':'panel';let v=this.nodes.get(item.id);
   if(v&&v.kind!==kind){this.retire(item.id,v);v=undefined;}
   if(!v)v=this.acquire(item.id,kind);
   const node=v.node;if(this.parent.children[order]!==node)node.setSiblingIndex(order);order++;
   const x=item.x+item.w/2,y=-item.y-item.h/2,angle=-(item.rotation??0),scale=item.flipX?-1:1,opacity=(item.opacity??1)*255;
   if(v.x!==x||v.y!==y){node.setPosition(x,y);v.x=x;v.y=y;}if(v.angle!==angle){node.angle=angle;v.angle=angle;}if(v.scale!==scale){node.setScale(scale,1);v.scale=scale;}if(v.opacity!==opacity){v.alpha.opacity=opacity;v.opacity=opacity;}
   let width=item.w,height=item.h;
   if(item.kind==='image'){
    const sprite=v.sprite!,frame=this.frame(item.image!,item.crop);
    if(sprite.spriteFrame!==frame)sprite.spriteFrame=frame??null;
    if(frame&&item.fit==='contain'){const ratio=Math.min(item.w/frame.originalSize.width,item.h/frame.originalSize.height);width=frame.originalSize.width*ratio;height=frame.originalSize.height*ratio;}
   }
   // Compare the final fitted size; resizing to the box and back dirties every
   // sprite's vertices twice per frame even when it has not changed.
   if(v.transform.width!==width||v.transform.height!==height)v.transform.setContentSize(width,height);
   if(item.kind==='text'){
    const label=v.label!,size=item.size??24,tint=this.color(item.color??'#F7F3E8');
    if(label.string!==item.text)label.string=item.text!;
    if(label.fontSize!==size)label.fontSize=size;
    if(label.lineHeight!==size*1.25)label.lineHeight=size*1.25;
    if(!label.color.equals(tint))label.color=tint;
   }else if(item.panels){
    const g=v.graphics!;g.clear();v.panels=item.panels;
    for(const panel of item.panels){
     if(panel.w<=0||panel.h<=0||(panel.opacity??1)<=0)continue;
     const alpha=Math.min(1,panel.opacity??1);
     this.tint.set(this.color(panel.fill??'#75A9A4'));this.tint.a=Math.round(this.tint.a*alpha);g.fillColor=this.tint;
     this.tint.set(this.color(panel.stroke??'#00000000'));this.tint.a=Math.round(this.tint.a*alpha);g.strokeColor=this.tint;g.lineWidth=panel.strokeWidth??1.5;
     combatPanelPath(g,panel);if(panel.fill!=='#00000000')g.fill();if(panel.stroke)g.stroke();
    }
   }
  }
  this.nextVisible=this.visible;this.visible=nextVisible;
 }
 destroy(){
  this.parent.destroy();for(const pool of Object.values(this.idle)){for(const v of pool)v.node.destroy();pool.length=0;}
  for(const frame of this.frames.values())frame.destroy();this.nodes.clear();this.frames.clear();this.colors.clear();this.visible.clear();this.nextVisible.clear();
 }
}
