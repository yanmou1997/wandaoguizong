import {FRIEND_RANKING_CHANNEL,FRIEND_RANKING_KEY,SectRanking,serializeSectRanking} from './FriendRankingData';

export interface RankingCanvas {width:number;height:number}
export interface RankingContext {canvas:RankingCanvas;postMessage(message:Record<string,unknown>):void}
export interface FriendRankingPlatform {
 getOpenDataContext():RankingContext;
 setUserCloudStorage(options:{KVDataList:{key:string;value:string}[];success:()=>void;fail:()=>void}):void;
}
export type RankingSyncStatus='unavailable'|'idle'|'syncing'|'synced'|'error';

/** Publishes only the player's current, aggregate sect snapshot. Friend data stays in the subcontext. */
export class FriendRanking {
 status:RankingSyncStatus='unavailable';visible=false;
 private context:RankingContext|undefined;
 private platform:FriendRankingPlatform|undefined;
 private desired:SectRanking|undefined;
 private published='';private busy=false;private nextAttempt=0;private attempt=0;
 private timeout:ReturnType<typeof setTimeout>|undefined;
 private viewport='';private disposed=false;
 constructor(private changed:()=>void,platform=(globalThis as unknown as {wx?:FriendRankingPlatform}).wx){
  try{if(typeof platform?.getOpenDataContext==='function'&&typeof platform.setUserCloudStorage==='function'){
   const context=platform.getOpenDataContext();
   if(context?.canvas&&typeof context.postMessage==='function'){this.platform=platform;this.context=context;this.status='idle';}
  }}catch{/* Browsers and unavailable open data contexts keep a usable local overview. */}
 }
 get available(){return !!this.context;}
 get canvas(){return this.context?.canvas;}
 private post(action:string,extra:Record<string,unknown>={}){try{this.context?.postMessage({channel:FRIEND_RANKING_CHANNEL,action,...extra});}catch{this.status='error';this.changed();}}
 open(profile:SectRanking,now=Date.now()){
  this.visible=true;this.post('show');this.sync(profile,now,true);
 }
 close(){this.visible=false;this.post('hide');}
 page(delta:number){if(this.visible)this.post('page',{delta:delta<0?-1:1});}
 refresh(profile:SectRanking,now=Date.now()){this.post('refresh');this.sync(profile,now,true);}
 setViewport(width:number,height:number){
  if(!this.context)return;
  const w=640,h=Math.max(1,Math.round(w*height/width)),key=w+':'+h;
  if(this.viewport===key)return;this.viewport=key;this.context.canvas.width=w;this.context.canvas.height=h;
  this.post('resize',{width:w,height:h});
 }
 sync(profile:SectRanking,now=Date.now(),force=false){
  if(!this.platform||this.disposed)return;
  this.desired={...profile};const signature=JSON.stringify(profile);
  if(this.busy||!force&&(signature===this.published||now<this.nextAttempt))return;
  this.busy=true;this.status='syncing';this.nextAttempt=now+5000;const attempt=++this.attempt;
  let settled=false;
  const finish=(ok:boolean)=>{
   if(settled||attempt!==this.attempt||this.disposed)return;settled=true;
   if(this.timeout!==undefined)clearTimeout(this.timeout);this.timeout=undefined;this.busy=false;
   this.status=ok?'synced':'error';if(ok)this.published=signature;else this.nextAttempt=Date.now()+15000;
   this.changed();if(ok&&this.visible)this.post('refresh');
   if(ok&&this.desired&&JSON.stringify(this.desired)!==signature)this.sync(this.desired,Date.now(),true);
  };
  this.timeout=setTimeout(()=>finish(false),12000);
  try{this.platform.setUserCloudStorage({KVDataList:[{key:FRIEND_RANKING_KEY,value:serializeSectRanking(profile,now)}],success:()=>finish(true),fail:()=>finish(false)});}catch{finish(false);}
  this.changed();
 }
 dispose(){this.disposed=true;this.attempt++;if(this.timeout!==undefined)clearTimeout(this.timeout);this.close();this.context=undefined;}
}
