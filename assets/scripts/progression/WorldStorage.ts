import { SaveStorage } from '../disciple/DiscipleStore';
import {SAVE_SCHEMA_VERSION} from './SaveSchema';
export const WORLD_KEY='qingyun.world.v1';
const ACTIONS_KEY='qingyun.actions.v1';
const CORE_KEYS=['qingyun.sect.v1','qingyun.alchemy.v1','qingyun.adventure.v1'];
function completeSnapshot(values:unknown):values is Record<string,string>{return !!values&&typeof values==='object'&&!Array.isArray(values)&&Object.values(values).every(value=>typeof value==='string')&&CORE_KEYS.every(key=>typeof (values as Record<string,unknown>)[key]==='string');}
/** A single durable write makes rewards, inventory and job completion atomic. Legacy keys remain untouched. */
export class WorldStorage implements SaveStorage {
 private values:Record<string,string>={};private pending:Record<string,string>|null=null;
 private broken=false;private raw:string|null=null;
 constructor(private source?:SaveStorage){
  try{this.raw=source?.getItem(WORLD_KEY)??null;if(this.raw){const v=JSON.parse(this.raw);if(![1,2,SAVE_SCHEMA_VERSION].includes(v.version)||!completeSnapshot(v.values))throw Error();this.values=v.values;}}
  catch{this.broken=true;}
 }
 /** Keep the validated startup state available for retry without retaining failed gameplay changes. */
 prepareInitialSnapshot(values:Record<string,string>){
  if(this.broken||this.pending)throw Error('存档不可写');
  if(completeSnapshot(this.values))return;
  if(!completeSnapshot(values))throw Error('宗门存档尚未就绪，请重试');
  this.values={...values};
 }
 getItem(key:string){if(this.broken)throw Error('存档无法读取');return (this.pending??this.values)[key]??this.source?.getItem(key)??null;}
 setItem(key:string,value:string){
  if(this.broken)throw Error('保留损坏存档');
  if(this.pending){this.pending[key]=value;return;}
  this.write({...this.values,[key]:value});
 }
 reserveAction(actionId:string){
  if(!this.pending||!actionId||actionId.length>120)throw Error('操作编号无效');
  const actions:unknown=JSON.parse(this.pending[ACTIONS_KEY]??'[]');
  if(!Array.isArray(actions)||!actions.every(id=>typeof id==='string'))throw Error('操作记录无法读取');
  if(actions.includes(actionId))return false;
  this.pending[ACTIONS_KEY]=JSON.stringify([...actions,actionId]);return true;
 }
 private write(values:Record<string,string>){
  if(!completeSnapshot(values))throw Error('宗门存档尚未就绪，请重试');
  // Refuse stale-tab writes instead of overwriting a newer game.
  if(this.source && this.source.getItem(WORLD_KEY)!==this.raw)throw Error('另一窗口已更新存档，请刷新');
  const raw=JSON.stringify({version:SAVE_SCHEMA_VERSION,values});this.source?.setItem(WORLD_KEY,raw);this.raw=raw;this.values=values;
 }
 transaction<T>(work:()=>T):T{
  if(this.broken||this.pending)throw Error('存档不可写');this.pending={...this.values};
  try{const result=work();this.write(this.pending);return result;}finally{this.pending=null;}
 }
}
