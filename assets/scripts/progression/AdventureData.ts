import { SpiritRoot } from '../disciple/DiscipleData';
import {CultivationState,MAJOR_REALMS,REALM_STAGES,stageRequirement} from './RealmData';
import {EXPLORATION_AREAS,Expedition} from './ExplorationData';
import {ExplorationChances,initialExplorationChances} from './ExplorationChances';
export const MAPS=EXPLORATION_AREAS;
export const DUNGEONS=[{name:'试剑石林',level:1,stones:600,herbs:25},{name:'寒潭古阵',level:4,stones:1200,herbs:45},{name:'玄霄天门',level:8,stones:2200,herbs:80}] as const;
export interface Reward {stones:number;herbs:number;tokens:number;xp:number}
export type {Expedition} from './ExplorationData';
export interface Fighter {id:string;name:string;root:SpiritRoot;hp:number;maxHp:number;mp:number;attack:number;defense:number;guard:boolean}
export interface Battle {stage:number;round:number;friends:Fighter[];enemies:Fighter[];acted:string[];log:string[];result:'playing'|'win'|'lose'}
export interface AdventureSave {
 version:3;expedition:Expedition|null;explored:number;formation:string[];squad:string[];
 training:Record<string,CultivationState>;battle:Battle|null;cleared:number;
 incomeAt:number;music:boolean;sound:boolean;artifacts:import('./ArtifactData').ArtifactInstance[];nextArtifactSerial:number;
 explorationChances:ExplorationChances;
}
export const initialAdventure=(now:number):AdventureSave=>({version:3,expedition:null,explored:0,formation:[],squad:[],training:{},battle:null,cleared:0,incomeAt:now,music:true,sound:true,artifacts:[],nextArtifactSerial:1,explorationChances:initialExplorationChances()});
export const overcomes:Record<SpiritRoot,SpiritRoot>={金:'木',木:'土',土:'水',水:'火',火:'金',五行:'五行'};
export const xpNeeded=(level:number)=>{const index=Math.max(0,Math.min(24,level-1)),major=MAJOR_REALMS[Math.floor(index/3)],stage=REALM_STAGES[index%3];return major==='immortal'?0:stageRequirement(major,stage);};
export const income=(at:number,now:number)=>Math.max(0,Math.min(480,Math.floor((now-at)/60000)));
