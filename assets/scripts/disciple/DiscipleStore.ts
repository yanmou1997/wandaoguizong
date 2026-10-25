import { Disciple, generateDisciple, initialSect, PATHS, QUALITIES, RECRUIT_RULES, ROOTS, SectSave, TRAITS } from './DiscipleData';
import {migrateTrait} from './TraitData';
import {assignPortrait,bindPortraits,disciplePortrait} from './DiscipleAppearance';
import {isRetiredDaoPath,SAVE_SCHEMA_VERSION} from '../progression/SaveSchema';
export interface SaveStorage { getItem(key:string): string|null; setItem(key:string,value:string): void; transaction?<T>(work:()=>T):T; reserveAction?(actionId:string):boolean }
export const SAVE_KEY='qingyun.sect.v1';
// Earlier releases allowed 30 disciples. Keep those records readable without
// removing existing disciples; all recruitment still obeys the current cap.
const LEGACY_SAVE_CAPACITY=30;
export type Result<T>={ok:true;value:T}|{ok:false;message:string};
function validSave(value: unknown): value is SectSave {
  if(!value || typeof value!=='object')return false;
  const v=value as SectSave;
  if(v.version!==SAVE_SCHEMA_VERSION || !Number.isSafeInteger(v.tokens) || v.tokens<0 || v.tokens>9999 || !Number.isSafeInteger(v.nextId) || v.nextId<4)return false;
  if(!Array.isArray(v.disciples)||v.disciples.length<1||v.disciples.length>Math.max(RECRUIT_RULES.capacity,LEGACY_SAVE_CAPACITY))return false;
  const ids=new Set<string>();
  for(const d of v.disciples){
    if(!d || !Number.isSafeInteger(d.order)||d.order<1||d.order>=v.nextId||d.id!==`d${d.order}`||ids.has(d.id))return false;
    if(typeof d.name!=='string'||d.name.length<1||d.name.length>8||!ROOTS.includes(d.root)||!PATHS.includes(d.path)||!QUALITIES.includes(d.quality)||typeof d.locked!=='boolean')return false;
    if(d.artifactId!==null&&(typeof d.artifactId!=='string'||!/^a[1-9]\d*$/.test(d.artifactId)))return false;
    if(![d.talent,d.alchemy,d.luck].every(n=>Number.isInteger(n)&&n>=1&&n<=100)||!Object.prototype.hasOwnProperty.call(TRAITS,d.trait))return false;
    if((d.trait==='sword_heart'&&d.path!=='剑修')||(d.trait==='scholar_heart'&&d.path!=='儒修'))return false;
    ids.add(d.id);
  }
  return true;
}
/** A small local snapshot, not a backend or a multi-system save framework. */
export class DiscipleStore {
  state: SectSave = initialSect();
  notice='';
  dismissalGuard: (id:string)=>string = () => '';
  mutationGuard:()=>string=()=>'';
  private readOnly=false;
  constructor(private storage?:SaveStorage,private random:()=>number=Math.random){
    if(!storage)return;
    try {
      const raw=storage.getItem(SAVE_KEY);
      if(raw){const saved=this.migrate(JSON.parse(raw));if(validSave(saved))this.state={...saved,disciples:bindPortraits(saved.disciples)};else this.unreadable();}
    } catch { this.unreadable(); }
  }
  private migrate(input:any):SectSave{
    if(!input||!Array.isArray(input.disciples)||![1,2,SAVE_SCHEMA_VERSION].includes(input.version))return input;
    const legacy=input.version!==SAVE_SCHEMA_VERSION;
    return {...input,version:SAVE_SCHEMA_VERSION,disciples:input.disciples.map((d:any)=>{
      if(!d||typeof d!=='object')return d;
      const retired=isRetiredDaoPath(d.path),path=retired?'儒修':legacy?(d.path==='体修'||d.path==='body'?'剑修':PATHS.includes(d.path)?d.path:'剑修'):d.path;
      const trait=legacy||retired||d.trait==='beast_affinity'||d.trait==='万兽亲和'?migrateTrait(d.trait,path):d.trait;
      return {...d,path,trait,artifactId:legacy?null:d.artifactId};
    })};
  }
  private unreadable(){this.readOnly=true;this.notice='本地记录无法读取，已保留原记录；暂不可修改弟子。';}
  private commit(next:SectSave,actionId?:string): Result<void> {
    const guard=this.mutationGuard();if(guard)return {ok:false,message:guard};
    if(this.readOnly)return {ok:false,message:this.notice};
    try { const save=()=>{if(actionId&&this.storage?.reserveAction&&!this.storage.reserveAction(actionId))throw Error('此操作已处理，请勿重复提交。');this.storage?.setItem(SAVE_KEY,JSON.stringify(next));};if(actionId&&this.storage?.transaction)this.storage.transaction(save);else save(); }
    catch(error) { return {ok:false,message:error instanceof Error&&error.message==='此操作已处理，请勿重复提交。'?error.message:'本地保存失败，本次操作未生效，请检查存储空间。'}; }
    this.state=next;return {ok:true,value:undefined};
  }
  candidates():Disciple[]{
    // Stable offers for this recruitment: reopening or reloading cannot reroll them.
    let seed=(this.state.nextId*2654435761)>>>0;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const used=new Set(this.state.disciples.map(disciplePortrait));
    return [0,1,2].map(()=>assignPortrait(generateDisciple(this.state.nextId,random),used));
  }
  recruit(candidate?:number,actionId?:string):Result<Disciple>{
    if(candidate!==undefined&&(!Number.isInteger(candidate)||candidate<0||candidate>2))return {ok:false,message:'请选择有效的求道者。'};
    if(this.state.disciples.length>=RECRUIT_RULES.capacity)return {ok:false,message:`宗门弟子上限为 ${RECRUIT_RULES.capacity} 人，请先整理名册。`};
    if(this.state.tokens<RECRUIT_RULES.cost)return {ok:false,message:'招募令不足，可通过探索与试炼获得。'};
    const disciple=candidate===undefined?assignPortrait(generateDisciple(this.state.nextId,this.random),new Set(this.state.disciples.map(disciplePortrait))):this.candidates()[candidate];
    const result=this.commit({...this.state,tokens:this.state.tokens-RECRUIT_RULES.cost,nextId:this.state.nextId+1,disciples:[...this.state.disciples,disciple]},actionId);
    return result.ok?{ok:true,value:disciple}:result;
  }
  toggleLock(id:string):Result<void>{
    if(!this.find(id))return {ok:false,message:'未找到这位弟子。'};
    return this.commit({...this.state,disciples:this.state.disciples.map(d=>d.id===id?{...d,locked:!d.locked}:d)});
  }
  dismiss(id:string):Result<void>{
    const busy=this.dismissalGuard(id);if(busy)return {ok:false,message:busy};
    const d=this.find(id);
    if(!d)return {ok:false,message:'未找到这位弟子。'};
    if(d.locked)return {ok:false,message:'弟子已受保护，请先解除保护。'};
    if(this.state.disciples.length<=1)return {ok:false,message:'宗门至少需要保留一名弟子。'};
    return this.commit({...this.state,disciples:this.state.disciples.filter(d=>d.id!==id)});
  }
  find(id:string){return this.state.disciples.find(d=>d.id===id);}
}

