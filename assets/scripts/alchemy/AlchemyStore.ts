import { Disciple } from '../disciple/DiscipleData';
import { Result, SaveStorage } from '../disciple/DiscipleStore';
import { AlchemySave, AlchemyOutcome, initialAlchemy, MAX_ALCHEMY_BATCH, PILL_QUALITIES, PillQuality, qualityChances, RecipeId, RECIPES, remainingSeconds } from './AlchemyData';
import {traitModifiers} from '../disciple/TraitData';
import {MATERIALS,emptyMaterials,materialName,MaterialId} from './MaterialData';
export const ALCHEMY_KEY='qingyun.alchemy.v1';
function migrate(v:any){
 if(!v||!v.inventory)return v;
 if(v.inventory.qi&&'普通' in v.inventory.qi){for(const id of ['qi','return','heart'])if(!v.inventory[id]||!['普通','精良','上品'].every(q=>Number.isSafeInteger(v.inventory[id][q])&&v.inventory[id][q]>=0))throw Error('旧丹药记录异常');const fresh=initialAlchemy().inventory;
  for(const r of RECIPES){const old=v.inventory[r.id];if(old){fresh[r.id]={凡品:old.凡品??old.普通??0,良品:old.良品??old.精良??0,上品:old.上品??0,极品:old.极品??0};}}
  for(const [old,id] of [['return','heal'],['heart','burst']] as const)for(const q of PILL_QUALITIES){fresh[id][q]+=fresh[old][q];fresh[old][q]=0;}
  v.inventory=fresh;if(v.job){if(v.job.quality==='普通')v.job.quality='凡品';if(v.job.quality==='精良')v.job.quality='良品';if(v.job.recipeId==='return')v.job.recipeId='heal';if(v.job.recipeId==='heart')v.job.recipeId='burst';}}
 if(v.version===1){v.version=2;v.materials=emptyMaterials();}
 if(v.version===2&&v.materials&&typeof v.materials==='object'&&!Array.isArray(v.materials)&&!Object.prototype.hasOwnProperty.call(v.materials,'spirit_crystal'))v.materials.spirit_crystal=0;
 return v;
}
function valid(value:unknown):value is AlchemySave {
 if(!value||typeof value!=='object')return false;const v=value as AlchemySave;
 const integer=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<=1000000000;
 if(v.version!==2||!integer(v.herbs)||!integer(v.stones)||!integer(v.nextId)||v.nextId<1||!v.inventory||!v.materials||!MATERIALS.every(m=>integer(v.materials[m.id])))return false;
 for(const r of RECIPES)for(const q of PILL_QUALITIES)if(!v.inventory[r.id]||!integer(v.inventory[r.id][q]))return false;
 if(v.job!==null){const j=v.job,r=RECIPES.find(r=>r.id===j?.recipeId);
  if(!j||!r||!integer(j.id)||j.id<1||j.id>=v.nextId||typeof j.discipleId!=='string'||!/^d\d+$/.test(j.discipleId)||typeof j.discipleName!=='string'||j.discipleName.length<1||j.discipleName.length>8)return false;
  const quantity=j.quantity??1;
  if(!Number.isSafeInteger(quantity)||quantity<1||quantity>MAX_ALCHEMY_BATCH||!Number.isSafeInteger(j.startedAt)||j.startedAt<0||!Number.isSafeInteger(j.endsAt)||(j.endsAt<=j.startedAt||j.endsAt-j.startedAt>r.seconds*1000*quantity)||!PILL_QUALITIES.includes(j.quality)||!integer(j.score)||j.score>100)return false;
  if(j.outputMultiplier!==undefined&&j.outputMultiplier!==1&&j.outputMultiplier!==2)return false;
  if(j.success!==undefined&&typeof j.success!=='boolean')return false;
  if(quantity>1&&(!Array.isArray(j.outcomes)||j.outcomes.length!==quantity))return false;
  if(j.outcomes&&(!Array.isArray(j.outcomes)||j.outcomes.length!==quantity||!j.outcomes.every(o=>o&&PILL_QUALITIES.includes(o.quality)&&typeof o.success==='boolean')))return false;
 }
 return true;
}
export class AlchemyStore {
  activityGuard:(id:string)=>string=()=>'';
  mutationGuard:()=>string=()=>'';
 state=initialAlchemy();notice='';private readOnly=false;
 constructor(private storage?:SaveStorage,private random:()=>number=Math.random){
  if(storage)try{const raw=storage.getItem(ALCHEMY_KEY);if(raw){const value:unknown=migrate(JSON.parse(raw));if(valid(value))this.state=value;else this.badSave();}}catch{this.badSave();}
 }
 private badSave(){this.readOnly=true;this.notice='炼丹记录无法读取，原记录已保留，暂不可开炉或领取。';}
 private commit(next:AlchemySave,actionId?:string):Result<void>{
  const guard=this.mutationGuard();if(guard)return {ok:false,message:guard};
  if(this.readOnly)return {ok:false,message:this.notice};
  try{const save=()=>{if(actionId&&this.storage?.reserveAction&&!this.storage.reserveAction(actionId))throw Error('此操作已处理，请勿重复提交。');this.storage?.setItem(ALCHEMY_KEY,JSON.stringify(next));};if(actionId&&this.storage?.transaction)this.storage.transaction(save);else save();}catch(error){return {ok:false,message:error instanceof Error&&error.message==='此操作已处理，请勿重复提交。'?error.message:'本地保存失败，本次炼丹操作未生效。'};}
  this.state=next;return {ok:true,value:undefined};
 }
 busy(id:string,now=Date.now()){return this.state.job?.discipleId===id&&now<this.state.job.endsAt;}
 maxCraftable(recipeId:string){
  const r=RECIPES.find(r=>r.id===recipeId);if(!r)return 0;
  let maximum=Math.min(MAX_ALCHEMY_BATCH,Math.floor(this.state.herbs/r.herbs),Math.floor(this.state.stones/r.stones));
  for(const [id,count] of Object.entries(r.materials) as [MaterialId,number][])maximum=Math.min(maximum,Math.floor(this.state.materials[id]/count));
  return Math.max(0,maximum);
 }
 canStart(recipeId:string,d:Disciple|undefined,quantity=1):string{
  if(this.readOnly)return this.notice;if(this.state.job)return '丹炉已有丹药，请完成并领取后再开炉。';
  if(!Number.isSafeInteger(quantity)||quantity<1||quantity>MAX_ALCHEMY_BATCH)return `每炉可炼制 1 至 ${MAX_ALCHEMY_BATCH} 颗丹药。`;
  const r=RECIPES.find(r=>r.id===recipeId);if(!r)return '未找到丹方。';if(!d)return '请先选择一名炼丹弟子。';
  const occupied=this.activityGuard(d.id);if(occupied)return occupied;
  if(d.alchemy<r.minSkill)return `该丹方要求炼丹资质至少 ${r.minSkill}。`;
  if(this.state.herbs<r.herbs*quantity||this.state.stones<r.stones*quantity)return '材料不足，需要更多灵草或灵石。';for(const [id,count] of Object.entries(r.materials) as [MaterialId,number][])if(this.state.materials[id]<count*quantity)return `${materialName(id)}不足，可通过山河游历获取。`;return '';
 }
 start(recipeId:string,d:Disciple|undefined,now=Date.now(),quantity=1,actionId?:string):Result<void>{
  const message=this.canStart(recipeId,d,quantity);if(message)return {ok:false,message};
  if(!Number.isSafeInteger(now)||now<0)return {ok:false,message:'时间异常，暂无法开炉。'};
  const r=RECIPES.find(r=>r.id===recipeId)!,chances=qualityChances(d!);
  const rollOutcome=():AlchemyOutcome=>{const roll=Math.min(0.999999,Math.max(0,this.random()))*100;
   const quality:PillQuality=roll<chances.凡品?'凡品':roll<chances.凡品+chances.良品?'良品':roll<100-chances.极品?'上品':'极品';
   return {quality,success:this.random()<chances.success};};
  const outcomes=Array.from({length:quantity},rollOutcome),duration=Math.round(r.seconds*1000/chances.speed)*quantity,endsAt=now+duration;
  if(!Number.isSafeInteger(endsAt))return {ok:false,message:'时间异常，暂无法开炉。'};
  const materials={...this.state.materials};for(const [id,count] of Object.entries(r.materials) as [MaterialId,number][])materials[id]-=count*quantity;
  return this.commit({...this.state,herbs:this.state.herbs-r.herbs*quantity,stones:this.state.stones-r.stones*quantity,materials,nextId:this.state.nextId+1,
    job:{id:this.state.nextId,recipeId:r.id,discipleId:d!.id,discipleName:d!.name,startedAt:now,endsAt,quality:outcomes[0].quality,score:chances.score,success:outcomes[0].success,outputMultiplier:traitModifiers(d!.trait).alchemyOutputMultiplier,...(quantity>1?{quantity,outcomes}:{})}},actionId);
 }
 collect(now=Date.now(),actionId?:string):Result<{name:string;quality:string;quantity:number;attempted:number;failed:number;counts:Record<PillQuality,number>;bonus:boolean}>{
  if(!Number.isSafeInteger(now)||now<0)return {ok:false,message:'时间异常，暂无法领取。'};
  const j=this.state.job;if(!j)return {ok:false,message:'当前没有可领取的丹药。'};
  if(remainingSeconds(j,now)>0)return {ok:false,message:'丹药尚未炼成，请稍候。'};
  const outcomes=j.outcomes??[{quality:j.quality,success:j.success!==false}],multiplier=j.outputMultiplier??1;
  const counts=Object.fromEntries(PILL_QUALITIES.map(q=>[q,0])) as Record<PillQuality,number>;
  for(const outcome of outcomes)if(outcome.success)counts[outcome.quality]+=multiplier;
  const quantity=Object.values(counts).reduce((n,v)=>n+v,0),failed=outcomes.filter(o=>!o.success).length;
  const bucket={...this.state.inventory[j.recipeId]};for(const quality of PILL_QUALITIES){bucket[quality]+=counts[quality];if(bucket[quality]>1000000000)return {ok:false,message:'丹匣已满，暂无法领取。'};}
  const result=this.commit({...this.state,job:null,inventory:{...this.state.inventory,[j.recipeId]:bucket}},actionId);
  return result.ok?{ok:true,value:{name:RECIPES.find(r=>r.id===j.recipeId)!.name,quality:quantity?outcomes.length===1?j.quality:'混合':'失败',quantity,attempted:outcomes.length,failed,counts,bonus:multiplier>1}}:result;
 }
 count(recipe:RecipeId){return PILL_QUALITIES.reduce((n,q)=>n+this.state.inventory[recipe][q],0);}
}
