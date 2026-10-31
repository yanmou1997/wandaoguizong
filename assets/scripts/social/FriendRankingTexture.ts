import {ImageAsset,Node,Sprite,SpriteFrame,Texture2D,UITransform} from 'cc';
import type {RankingCanvas} from './FriendRanking';

/** Own one texture while the board is visible, following Cocos' sharedCanvas upload path. */
export class FriendRankingTexture {
 private image:ImageAsset|undefined;
 private texture:Texture2D|undefined;
 private frame:SpriteFrame|undefined;
 private size='';
 attach(node:Node,canvas:RankingCanvas){
  this.update(canvas);
  const transform=node.getComponent(UITransform)!,width=transform.width,height=transform.height;
  const sprite=node.addComponent(Sprite);sprite.sizeMode=Sprite.SizeMode.CUSTOM;sprite.spriteFrame=this.frame!;
  transform.setContentSize(width,height);
 }
 update(canvas:RankingCanvas){
  const size=canvas.width+':'+canvas.height;
  if(!this.texture||size!==this.size){
   this.size=size;
   if(!this.image)this.image=new ImageAsset();this.image.reset(canvas as HTMLCanvasElement);
   if(!this.texture)this.texture=new Texture2D();this.texture.image=this.image;this.texture.create(canvas.width,canvas.height);
   if(!this.frame)this.frame=new SpriteFrame();this.frame.texture=this.texture;
  }
  this.texture.uploadData(canvas as HTMLCanvasElement);
 }
 release(){this.frame?.destroy();this.texture?.destroy();this.image?.destroy();this.frame=undefined;this.texture=undefined;this.image=undefined;this.size='';}
}
