import {CompactGraphics} from '../ui/CompactGraphics';
import {Node,Layers,UITransform,Graphics,Color,Sprite,SpriteFrame,Rect,Size,Vec2,Label,UIOpacity} from 'cc';
import {Element} from '../ui/HomeView';
/** Stable nodes and cropped frames: no per-frame Node creation after pool warmup. */
export class RogueRenderer {
 private nodes=new Map<string,{node:Node;kind:string;style:string;x:number;y:number;angle:number;scale:number;opacity:number}>();private frames=new Map<string,SpriteFrame>();private colors=new Map<string,Color>();private visible=new Set<string>();private nextVisible=new Set<string>();
 private idle:Record<string,{node:Node;kind:string;style:string;x:number;y:number;angle:number;scale:number;opacity:number}[]>={panel:[],image:[],text:[]};
 private readonly idleLimit:Record<string,number>={panel:256,image:96,text:32};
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
 draw(items:Element[]){this.prewarm();const nextVisible=this.nextVisible;nextVisible.clear();
 let order=0;
 for(const item of items){nextVisible.add(item.id);let v=this.nodes.get(item.id);if(!v){const kind=item.kind==='image'?'image':item.kind==='text'?'text':'panel';v=this.idle[kind].pop();if(v){v.node.name=item.id;v.style='';v.x=v.y=v.angle=v.scale=v.opacity=NaN;}else{const node=new Node(item.id);node.layer=Layers.Enum.UI_2D;node.addComponent(UITransform);node.addComponent(UIOpacity);this.parent.addChild(node);if(kind==='image')node.addComponent(Sprite);else if(kind==='text'){const label=node.addComponent(Label);label.fontFamily='KaiTi';label.horizontalAlign=Label.HorizontalAlign.CENTER;label.verticalAlign=Label.VerticalAlign.CENTER;label.overflow=Label.Overflow.SHRINK;}else node.addComponent(CompactGraphics);v={node,kind,style:'',x:NaN,y:NaN,angle:NaN,scale:NaN,opacity:NaN};}this.nodes.set(item.id,v);}
 const node=v.node;if(this.parent.children[order]!==node)node.setSiblingIndex(order);order++;if(!node.active)node.active=true;const x=item.x+item.w/2,y=-item.y-item.h/2,angle=-(item.rotation??0),scale=item.flipX?-1:1,opacity=(item.opacity??1)*255;
 if(v.x!==x||v.y!==y){node.setPosition(x,y);v.x=x;v.y=y;}if(v.angle!==angle){node.angle=angle;v.angle=angle;}if(v.scale!==scale){node.setScale(scale,1);v.scale=scale;}if(v.opacity!==opacity){node.getComponent(UIOpacity)!.opacity=opacity;v.opacity=opacity;}
 const transform=node.getComponent(UITransform)!;if(transform.width!==item.w||transform.height!==item.h)transform.setContentSize(item.w,item.h);
 if(item.kind==='image'){const sprite=node.getComponent(Sprite)!,frame=this.frame(item.image!,item.crop);if(!frame)continue;if(sprite.spriteFrame!==frame)sprite.spriteFrame=frame;sprite.sizeMode=Sprite.SizeMode.CUSTOM;if(item.fit==='contain'){const ratio=Math.min(item.w/frame.originalSize.width,item.h/frame.originalSize.height);node.getComponent(UITransform)!.setContentSize(frame.originalSize.width*ratio,frame.originalSize.height*ratio);}}
 else if(item.kind==='text'){const label=node.getComponent(Label)!;if(label.string!==item.text)label.string=item.text!;label.fontSize=item.size??24;label.lineHeight=(item.size??24)*1.25;label.color=this.color(item.color??'#F7F3E8');}
 else{const key=[item.w,item.h,item.fill,item.stroke,item.strokeWidth,item.radius,item.points?.join(',')].join('/');if(key===v.style)continue;v.style=key;const g=node.getComponent(Graphics)!;g.clear();g.fillColor=this.color(item.fill??'#75A9A4');g.strokeColor=this.color(item.stroke??'#00000000');g.lineWidth=item.strokeWidth??1.5;if(item.points){g.moveTo((item.points[0]-.5)*item.w,(.5-item.points[1])*item.h);for(let i=2;i<item.points.length;i+=2)g.lineTo((item.points[i]-.5)*item.w,(.5-item.points[i+1])*item.h);g.close();}else g.roundRect(-item.w/2,-item.h/2,item.w,item.h,Math.min(item.radius??0,item.w/2,item.h/2));if(item.fill!=='#00000000')g.fill();if(item.stroke)g.stroke();}
 }for(const id of this.visible)if(!nextVisible.has(id)){const v=this.nodes.get(id);if(!v)continue;this.nodes.delete(id);v.node.active=false;const pool=this.idle[v.kind];if(pool.length<this.idleLimit[v.kind])pool.push(v);else v.node.destroy();}this.nextVisible=this.visible;this.visible=nextVisible;}
 destroy(){for(const frame of this.frames.values())frame.destroy();this.parent.destroy();this.nodes.clear();this.frames.clear();this.colors.clear();this.visible.clear();this.nextVisible.clear();for(const pool of Object.values(this.idle))pool.length=0;}
}
