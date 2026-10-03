import type {DaoPath} from './DiscipleData';

export type TraitId='plain'|'sword_heart'|'scholar_heart'|'beast_affinity'|'alchemy_genius'|'fortune_child'|'innate_dao_seed'|'tribulationless_body';
export type TraitRarity='normal'|'gold'|'red';
export interface TraitConfig {id:TraitId;name:string;rarity:TraitRarity;description:string;iconId:string}
export const TRAITS:Record<TraitId,TraitConfig>={
 plain:{id:'plain',name:'平平无奇',rarity:'normal',description:'无额外加成。',iconId:'jade'},
 sword_heart:{id:'sword_heart',name:'剑心通明',rarity:'gold',description:'进入副本时基础飞剑 +1。',iconId:'sword'},
 scholar_heart:{id:'scholar_heart',name:'文心通明',rarity:'gold',description:'儒修职业法术基础范围 +20%。',iconId:'script'},
 beast_affinity:{id:'beast_affinity',name:'万兽亲和',rarity:'gold',description:'召唤兽上限永久 +1。',iconId:'paw'},
 alchemy_genius:{id:'alchemy_genius',name:'炼丹奇才',rarity:'gold',description:'炼丹成功后最终产量 ×2。',iconId:'furnace'},
 fortune_child:{id:'fortune_child',name:'气运之子',rarity:'gold',description:'探索最终奖励 ×2。',iconId:'cloud'},
 innate_dao_seed:{id:'innate_dao_seed',name:'天生道种',rarity:'red',description:'修炼速度 +100%。',iconId:'dao'},
 tribulationless_body:{id:'tribulationless_body',name:'无劫之体',rarity:'red',description:'所有大境界突破必定成功。',iconId:'tribulation'},
};
export const TRAIT_WEIGHTS={plain:60,profession:10,alchemyGenius:10,fortuneChild:10,innateDaoSeed:5,tribulationlessBody:5} as const;
export const TRAIT_IDS=Object.keys(TRAITS) as TraitId[];
export const TRAIT_GLYPHS:Record<TraitId,string>={plain:'玉',sword_heart:'剑',scholar_heart:'文',beast_affinity:'兽',alchemy_genius:'丹',fortune_child:'云',innate_dao_seed:'道',tribulationless_body:'劫'};
export const TRAIT_COLORS:Record<TraitRarity,{edge:string;ink:string;wash:string}>={normal:{edge:'#7DA99C',ink:'#48786D',wash:'#DDECE5'},gold:{edge:'#E7C879',ink:'#8E672A',wash:'#F9EDC9'},red:{edge:'#D47B67',ink:'#9A4338',wash:'#F8E1CB'}};
export const professionTrait=(path:DaoPath):TraitId=>path==='剑修'?'sword_heart':path==='儒修'?'scholar_heart':'beast_affinity';
export function rollTrait(path:DaoPath,random:()=>number):TraitId{
 let value=Math.max(0,Math.min(.999999999,random()))*100;
 const entries:[number,TraitId][]=[
  [TRAIT_WEIGHTS.plain,'plain'],[TRAIT_WEIGHTS.profession,professionTrait(path)],
  [TRAIT_WEIGHTS.alchemyGenius,'alchemy_genius'],[TRAIT_WEIGHTS.fortuneChild,'fortune_child'],
  [TRAIT_WEIGHTS.innateDaoSeed,'innate_dao_seed'],[TRAIT_WEIGHTS.tribulationlessBody,'tribulationless_body'],
 ];
 for(const [weight,id] of entries){if(value<weight)return id;value-=weight;}
 return 'tribulationless_body';
}
export interface TraitRuntimeModifiers {startingSwordCountBonus:number;scholarAreaMultiplier:number;summonCapBonus:number;alchemyOutputMultiplier:number;explorationRewardMultiplier:number;cultivationMultiplier:number;forceBreakthroughSuccess:boolean}
export function traitModifiers(id:TraitId):TraitRuntimeModifiers{return {
 startingSwordCountBonus:id==='sword_heart'?1:0,
 scholarAreaMultiplier:id==='scholar_heart'?1.2:1,
 summonCapBonus:id==='beast_affinity'?1:0,
 alchemyOutputMultiplier:id==='alchemy_genius'?2:1,
 explorationRewardMultiplier:id==='fortune_child'?2:1,
 cultivationMultiplier:id==='innate_dao_seed'?2:1,
 forceBreakthroughSuccess:id==='tribulationless_body',
};}
export function migrateTrait(value:unknown,path:DaoPath):TraitId{
 if(value==='sword_heart'||value==='剑心通明')return path==='剑修'?'sword_heart':'plain';
 if(value==='scholar_heart'||value==='文心通明')return path==='儒修'?'scholar_heart':'plain';
 if(value==='beast_affinity'||value==='万兽亲和')return path==='御兽'?'beast_affinity':'plain';
 if(value==='innate_dao_seed'||value==='天生道种'||value===3)return 'innate_dao_seed';
 if(value==='alchemy_genius'||value==='炼丹奇才')return 'alchemy_genius';
 if(value==='fortune_child'||value==='气运之子')return 'fortune_child';
 if(value==='tribulationless_body'||value==='无劫之体')return 'tribulationless_body';
 if(value===5)return path==='剑修'?'sword_heart':'plain';
 return 'plain';
}
