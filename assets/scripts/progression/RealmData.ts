import type {TraitId} from '../disciple/TraitData';
import {traitModifiers} from '../disciple/TraitData';

export const MAJOR_REALMS=['qi_refining','foundation','golden_core','nascent_soul','spirit_transformation','integration','tribulation','mahayana','immortal'] as const;
export type MajorRealm=typeof MAJOR_REALMS[number];
export const REALM_STAGES=['early','middle','late'] as const;
export type RealmStage=typeof REALM_STAGES[number];
export interface CultivationState {majorRealm:MajorRealm;stage?:RealmStage;cultivationExp:number;cultivationExpRequired:number;cultivationOverflow:number;breakthroughInsightBonus:number}
export const REALM_NAMES:Record<MajorRealm,string>={qi_refining:'练气',foundation:'筑基',golden_core:'金丹',nascent_soul:'元婴',spirit_transformation:'化神',integration:'合体',tribulation:'渡劫',mahayana:'大乘',immortal:'飞升成仙'};
export const STAGE_NAMES:Record<RealmStage,string>={early:'初期',middle:'中期',late:'后期'};
export const REALM_HP=[500,800,1250,1900,2850,4200,6200,9000,13000];
export const REALM_ATTACK=[50,80,125,190,285,420,620,900,1300];
export const REALM_DEFENSE=[20,35,55,80,115,160,225,310,430];
export const STAGE_MULTIPLIERS=[1,1.12,1.25];
export const initialCultivation=():CultivationState=>({majorRealm:'qi_refining',stage:'early',cultivationExp:0,cultivationExpRequired:stageRequirement('qi_refining','early'),cultivationOverflow:0,breakthroughInsightBonus:0});
export const realmIndex=(r:MajorRealm)=>MAJOR_REALMS.indexOf(r);
export const stageIndex=(stage?:RealmStage)=>stage?REALM_STAGES.indexOf(stage):0;
export const realmLevel=(state:CultivationState)=>state.majorRealm==='immortal'?25:realmIndex(state.majorRealm)*3+stageIndex(state.stage)+1;
export const realmName=(state:CultivationState)=>REALM_NAMES[state.majorRealm]+(state.stage?STAGE_NAMES[state.stage]:'');
export function cultivationFromLevel(level:number):CultivationState{const index=Math.max(0,Math.min(24,Math.floor(level)-1)),majorRealm=MAJOR_REALMS[Math.floor(index/3)],stage=majorRealm==='immortal'?undefined:REALM_STAGES[index%3];return {majorRealm,stage,cultivationExp:0,cultivationExpRequired:stage?stageRequirement(majorRealm,stage):0,cultivationOverflow:0,breakthroughInsightBonus:0};}
// Three old layers are aggregated per stage, preserving each major realm's old total XP.
export function stageRequirement(realm:MajorRealm,stage:RealmStage):number{
 const major=realmIndex(realm),phase=stageIndex(stage);
 return major===8?0:300*(9*major+3*phase+2);
}
export const talentCultivationMultiplier=(talent:number)=>.5+talent/100;
export const talentCombatMultiplier=(talent:number)=>Math.max(.95,Math.min(1.05,1+(talent-50)*.001));
export function realmStats(state:CultivationState,talent:number){const index=realmIndex(state.majorRealm),stage=state.majorRealm==='immortal'?1:STAGE_MULTIPLIERS[stageIndex(state.stage)],talentScale=talentCombatMultiplier(talent);return {maxHp:Math.round(REALM_HP[index]*stage*talentScale),attack:Math.round(REALM_ATTACK[index]*stage*talentScale),defense:Math.round(REALM_DEFENSE[index]*stage),moveSpeed:190};}
export function readyToBreakthrough(state:CultivationState){return state.majorRealm!=='immortal'&&state.stage==='late'&&state.cultivationExp>=state.cultivationExpRequired;}
export function gainCultivation(state:CultivationState,amount:number){
 if(state.majorRealm==='immortal')return;
 state.cultivationExp=Math.min(1e9,state.cultivationExp+Math.max(0,Math.floor(amount)));
 while(state.stage!=='late'&&state.cultivationExp>=state.cultivationExpRequired){state.cultivationExp-=state.cultivationExpRequired;state.stage=REALM_STAGES[stageIndex(state.stage)+1];state.cultivationExpRequired=stageRequirement(state.majorRealm,state.stage);}
 if(state.stage==='late'&&state.cultivationExp>state.cultivationExpRequired){state.cultivationOverflow=Math.min(1e9,state.cultivationOverflow+state.cultivationExp-state.cultivationExpRequired);}
 state.cultivationExp=Math.min(state.cultivationExp,state.cultivationExpRequired);
}
const BREAKTHROUGH_CONFIG=[null,null,{base:.60,coefficient:.01,cap:.95},{base:.52,coefficient:.008,cap:.90},{base:.45,coefficient:.007,cap:.85},{base:.38,coefficient:.006,cap:.80},{base:.30,coefficient:.0055,cap:.75},{base:.22,coefficient:.005,cap:.70}] as const;
export const BREAKTHROUGH_PILL_BONUS=[.05,.08,.12,.18] as const;
export const nextRealm=(state:CultivationState)=>MAJOR_REALMS[realmIndex(state.majorRealm)+1];
export function breakthroughBaseChance(state:CultivationState,talent:number){const index=realmIndex(state.majorRealm);if(index<2)return 1;const config=BREAKTHROUGH_CONFIG[index];return config?Math.min(config.cap,Math.max(.05,config.base+(talent-50)*config.coefficient)):0;}
export function breakthroughChance(state:CultivationState,talent:number,trait:TraitId,pillBonus=0){if(traitModifiers(trait).forceBreakthroughSuccess)return 1;return Math.min(1,breakthroughBaseChance(state,talent)+state.breakthroughInsightBonus+pillBonus);}
export function resolveBreakthrough(state:CultivationState,talent:number,trait:TraitId,random:()=>number,pillBonus=0){
 if(!readyToBreakthrough(state))return false;
 const success=Math.max(0,Math.min(.999999999,random()))<breakthroughChance(state,talent,trait,pillBonus);
 if(success){state.majorRealm=nextRealm(state);state.stage=state.majorRealm==='immortal'?undefined:'early';state.cultivationExp=0;state.cultivationExpRequired=state.stage?stageRequirement(state.majorRealm,state.stage):0;state.breakthroughInsightBonus=0;const overflow=state.cultivationOverflow;state.cultivationOverflow=0;if(overflow)gainCultivation(state,overflow);}
 else state.breakthroughInsightBonus=Math.min(.25,Math.round((state.breakthroughInsightBonus+.05)*100)/100);
 return success;
}
export function migrateLegacyLevel(level:number,xp:number):CultivationState{
 const safeLevel=Math.max(1,Math.min(36,Math.floor(level||1))),major=Math.floor((safeLevel-1)/9),withinMajor=(safeLevel-1)%9,phase=Math.floor(withinMajor/3),withinPhase=withinMajor%3;
 const realm=MAJOR_REALMS[major],stage=REALM_STAGES[phase],firstLevel=major*9+phase*3+1;
 const completed=Array.from({length:withinPhase},(_,i)=>(firstLevel+i)*100).reduce((a,b)=>a+b,0);
 const required=stageRequirement(realm,stage);
 return {majorRealm:realm,stage,cultivationExp:Math.min(required,completed+Math.max(0,Math.floor(xp||0))),cultivationExpRequired:required,cultivationOverflow:0,breakthroughInsightBonus:0};
}
