import type {SaveStorage} from '../disciple/DiscipleStore';
import {MajorRealm,REALM_NAMES} from './RealmData';
import {DUNGEONS,DUNGEON_IDS,DungeonId} from '../rogue/DungeonConfig';

export const ROGUE_SAVE_KEY='qingyun.rogue.v1';
export interface BreakthroughTrial {
 dungeonId:DungeonId;name:string;realm:string;cleared:boolean;reason:string;
}

/** A settled win by any disciple unlocks this requirement for the whole sect.
 * Read the committed record so failed settlements and unsaved wins never unlock it.
 * An old aggregate clear count cannot identify which dungeon was completed.
 */
export function breakthroughTrial(storage:Pick<SaveStorage,'getItem'>,realm:MajorRealm):BreakthroughTrial|null {
 if(realm==='immortal')return null;
 const dungeon=DUNGEONS[realm];let cleared=false,error='';
 try{
  const raw=storage.getItem(ROGUE_SAVE_KEY);
  if(raw){
   const saved=JSON.parse(raw),counts=saved?.clearedDungeons;
   if(!saved||![1,2,3].includes(saved.version)||!Number.isSafeInteger(saved.clears)||saved.clears<0)throw Error();
   if(counts!==undefined&&(!counts||typeof counts!=='object'||Array.isArray(counts)||!Object.entries(counts).every(([id,n])=>DUNGEON_IDS.includes(id as DungeonId)&&Number.isSafeInteger(n)&&Number(n)>=0)))throw Error();
   cleared=(counts?.[dungeon.id]??0)>0;
  }
 }catch{error='秘境通关记录异常，原存档已保留。';}
 return {dungeonId:dungeon.id,name:dungeon.name,realm:REALM_NAMES[realm],cleared,
  reason:error||(!cleared?`需宗门任一弟子通关${dungeon.name}（${REALM_NAMES[realm]}）后才能突破。`:'')};
}
