import { HOME_MOCK } from '../data/HomeMockData';
import { Disciple } from '../disciple/DiscipleData';
import {emptyMaterials,MaterialId,MaterialStock} from './MaterialData';
export {MATERIALS,materialName,emptyMaterials} from './MaterialData';
export const RECIPES=[
 {id:'qi',name:'聚气丹',tag:'培养',subtitle:'修为 +300 / 600 / 1200 / 2400',herbs:8,stones:100,seconds:15,minSkill:0,color:'#C9AE70',materials:{}},
 {id:'break',name:'破境丹',tag:'培养',subtitle:'大境界突破成功率 +5% / 8% / 12% / 18%',herbs:20,stones:400,seconds:35,minSkill:35,color:'#C9AE70',materials:{spirit_ore:2,breakthrough_jade:1}},
 {id:'body',name:'淬体丹',tag:'培养',subtitle:'永久攻击 +2 / 4 / 7 / 10',herbs:15,stones:250,seconds:25,minSkill:20,color:'#C9AE70',materials:{spirit_fruit:2}},
 {id:'blood',name:'血元丹',tag:'培养',subtitle:'永久生命 +20 / 40 / 70 / 100',herbs:15,stones:250,seconds:25,minSkill:20,color:'#C9AE70',materials:{beast_core:2}},
 {id:'heal',name:'回春丹',tag:'秘境',subtitle:'恢复生命 20%–40%',herbs:10,stones:120,seconds:18,minSkill:0,color:'#6CA995',materials:{}},
 {id:'burst',name:'爆灵丹',tag:'秘境',subtitle:'15秒攻击 +15%–40%',herbs:16,stones:230,seconds:25,minSkill:20,color:'#6CA995',materials:{spirit_ore:2}},
 {id:'ward',name:'护元丹',tag:'秘境',subtitle:'入场生命 +10%–30%',herbs:18,stones:260,seconds:30,minSkill:30,color:'#6CA995',materials:{spirit_ore:2,spring_essence:1}},
 {id:'war',name:'战意丹',tag:'秘境',subtitle:'入场攻击 +8%–25%',herbs:18,stones:260,seconds:30,minSkill:30,color:'#6CA995',materials:{beast_core:2}},
 {id:'revive',name:'护脉丹',tag:'秘境',subtitle:'抵御一次致命伤 · 恢复15%–35%',herbs:26,stones:500,seconds:45,minSkill:55,color:'#6CA995',materials:{beast_core:2,spring_essence:2}},
 {id:'return',name:'回元丹',tag:'旧藏',subtitle:'已转为回春丹',herbs:15,stones:250,seconds:30,minSkill:50,color:'#6999B4',materials:{}},
 {id:'heart',name:'凝神丹',tag:'旧藏',subtitle:'已转为爆灵丹',herbs:24,stones:500,seconds:60,minSkill:70,color:'#AF9461',materials:{}},
] as const;
export type RecipeId=typeof RECIPES[number]['id'];
export const PILL_QUALITIES=['凡品','良品','上品','极品'] as const;
export type PillQuality=typeof PILL_QUALITIES[number];
export const CULTIVATION_PILLS:RecipeId[]=['qi','break','body','blood'];
export const DUNGEON_PILLS:RecipeId[]=['heal','burst','ward','war','revive'];
export const MAX_ALCHEMY_BATCH=20;
export interface AlchemyOutcome {quality:PillQuality;success:boolean}
export interface AlchemyJob {id:number;recipeId:RecipeId;discipleId:string;discipleName:string;startedAt:number;endsAt:number;quality:PillQuality;score:number;success?:boolean;outputMultiplier?:number;quantity?:number;outcomes?:AlchemyOutcome[]}
export interface AlchemySave {version:2;herbs:number;stones:number;materials:MaterialStock;nextId:number;job:AlchemyJob|null;inventory:Record<RecipeId,Record<PillQuality,number>>}
export function initialAlchemy():AlchemySave{return {version:2,herbs:HOME_MOCK.resources.herb,stones:HOME_MOCK.resources.spiritStone,materials:emptyMaterials(),nextId:1,job:null,inventory:Object.fromEntries(RECIPES.map(r=>[r.id,Object.fromEntries(PILL_QUALITIES.map(q=>[q,0]))])) as AlchemySave['inventory']};}
export function qualityChances(d:Disciple){const score=d.alchemy,top=Math.floor(score*.18),high=Math.floor(score*.3),fine=20+Math.floor(score*.18),ordinary=100-top-high-fine;return {score,rootBonus:0,traitBonus:0,普通:ordinary,精良:fine,凡品:ordinary,良品:fine,上品:high,极品:top,success:Math.min(1,.55+score*.004),speed:1+score*.01};}
export function remainingSeconds(job:AlchemyJob,now:number){return Math.max(0,Math.ceil((job.endsAt-now)/1000));}
export function timeLabel(seconds:number){return `${Math.floor(seconds/60).toString().padStart(2,'0')}:${Math.floor(seconds%60).toString().padStart(2,'0')}`;}
