import { HOME_MOCK } from '../data/HomeMockData';
import {disciplePortrait,DisciplePortrait} from './DiscipleAppearance';
import {rollTrait,TRAITS,TraitId} from './TraitData';
export {TRAITS} from './TraitData';
export const ROOTS = ['金', '木', '水', '火', '土', '五行'] as const;
export type SpiritRoot = typeof ROOTS[number];
export const PATHS=['剑修','儒修','御兽'] as const;
export type DaoPath=typeof PATHS[number];
export const PATH_CODES:Record<DaoPath,'sword'|'scholar'|'beast'>={剑修:'sword',儒修:'scholar',御兽:'beast'};
export const QUALITIES = ['凡品', '良品', '上品', '极品'] as const;
export type Quality = typeof QUALITIES[number];
export enum ProtectionState { NORMAL='NORMAL', PROTECTED='PROTECTED' }
export enum ActivityState { IDLE='IDLE', ALCHEMY='ALCHEMY', EXPLORING='EXPLORING', DUNGEON='DUNGEON' }
export const QUALITY_COLORS: Record<Quality,string> = { 凡品:'#607D77', 良品:'#2D6F68', 上品:'#537EAB', 极品:'#987134' };
export const RECRUIT_RULES = {
  cost: 1, capacity: HOME_MOCK.discipleCapacity,
  weights: [55,30,12,3],
  ranges: [[25,55],[45,72],[65,88],[82,100]],
  startingTokens: HOME_MOCK.resources.recruitToken,
};
export interface Disciple {
  id: string; name: string; root: SpiritRoot; path:DaoPath; quality: Quality;
  talent: number; alchemy: number; luck: number;
  trait: TraitId; locked: boolean; order: number;
  artifactId:string|null;
  appearanceId?:DisciplePortrait;
}
export const protectionState=(disciple:Disciple)=>disciple.locked?ProtectionState.PROTECTED:ProtectionState.NORMAL;
export interface SectSave { version: 3; tokens: number; nextId: number; disciples: Disciple[] }
/** Initial companions are fixed, so reloading never rerolls their attributes. */
export function initialSect(): SectSave {
  return { version:3,tokens:RECRUIT_RULES.startingTokens,nextId:5,disciples:[
    {id:'d1',name:'云衡',root:'金',path:'剑修',quality:'上品',talent:82,alchemy:46,luck:72,trait:'sword_heart',locked:true,order:1,artifactId:null,appearanceId:'disciplePortrait1'},
    {id:'d2',name:'沈知微',root:'木',path:'儒修',quality:'良品',talent:66,alchemy:78,luck:58,trait:'alchemy_genius',locked:false,order:2,artifactId:null,appearanceId:'disciplePortrait2'},
    {id:'d3',name:'陆听澜',root:'水',path:'御兽',quality:'良品',talent:62,alchemy:55,luck:81,trait:'fortune_child',locked:false,order:3,artifactId:null,appearanceId:'disciplePortrait3'},
    {id:'d4',name:'岳凌川',root:'土',path:'剑修',quality:'良品',talent:71,alchemy:35,luck:63,trait:'plain',locked:false,order:4,artifactId:null,appearanceId:'disciplePortrait4'},
  ]};
}
export function generateDisciple(order: number, random: () => number = Math.random): Disciple {
  const unit = () => Math.min(0.999999999,Math.max(0,random()));
  const pick = (n:number) => Math.floor(unit()*n);
  let roll=unit()*100, tier=0;
  while(tier<3 && roll>=RECRUIT_RULES.weights[tier]) roll-=RECRUIT_RULES.weights[tier++];
  const [min,max]=RECRUIT_RULES.ranges[tier];
  const surnames=['苏','林','顾','沈','陆','叶','白','温','柳','江','楚','萧'];
  const names=['清和','望舒','长宁','知远','映雪','听风','星晚','怀瑾','照影','云舟','若溪','景行'];
  const path=PATHS[pick(PATHS.length)];
  return { id:`d${order}`,order,appearanceId:disciplePortrait({order}),name:surnames[pick(surnames.length)]+names[pick(names.length)],root:ROOTS[pick(5)],path,quality:QUALITIES[tier],
    talent:min+pick(max-min+1),alchemy:20+pick(81),luck:20+pick(81),trait:rollTrait(path,unit),locked:false,artifactId:null };
}
