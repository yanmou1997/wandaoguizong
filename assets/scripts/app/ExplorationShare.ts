export interface ExplorationSharePlatform {
 shareAppMessage(options:{title:string;query:string}):void;
 onHide(callback:()=>void):void;
 offHide(callback:()=>void):void;
 onShow(callback:()=>void):void;
 offShow(callback:()=>void):void;
}
export type ExplorationShareResult='returned'|'unavailable'|'failed'|'cancelled';
export const explorationSharePlatform=():ExplorationSharePlatform|undefined=>(globalThis as unknown as {wx?:ExplorationSharePlatform}).wx;

/** WeChat has no send-success callback. Only a share-specific hide/show can finish this attempt. */
export function requestExplorationShare(platform=explorationSharePlatform()):Promise<ExplorationShareResult>{
 if(!platform||![platform.shareAppMessage,platform.onHide,platform.offHide,platform.onShow,platform.offShow].every(fn=>typeof fn==='function'))return Promise.resolve('unavailable');
 return new Promise(resolve=>{
  let hidden=false,finished=false,timer:ReturnType<typeof setTimeout>|undefined;
  const finish=(result:ExplorationShareResult)=>{
   if(finished)return;finished=true;if(timer!==undefined)clearTimeout(timer);
   try{platform.offHide(onHide);}catch{}
   try{platform.offShow(onShow);}catch{}
   resolve(result);
  };
  const onHide=()=>{if(finished)return;hidden=true;if(timer!==undefined)clearTimeout(timer);timer=setTimeout(()=>finish('cancelled'),5*60*1000);};
  const onShow=()=>{if(hidden)finish('returned');};
  try{
   platform.onHide(onHide);platform.onShow(onShow);
   timer=setTimeout(()=>finish('cancelled'),30*1000);
   platform.shareAppMessage({title:'万道归宗录 · 与我同赴山河，踏入修仙之旅',query:'from=exploration'});
  }catch{finish('failed');}
 });
}
