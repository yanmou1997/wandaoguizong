import {CultivationState,cultivationFromLevel,realmStats} from '../progression/RealmData';
import {Disciple,Quality} from './DiscipleData';
import type {ArtifactInstance} from '../progression/ArtifactData';
import type {EquipmentLoadout} from '../progression/EquipmentData';
export const QUALITY_THEMES:Record<Quality,{paper:string;wash:string;accent:string;dark:string;glow:string;mark:string}>={
 凡品:{paper:'#E0E7E4',wash:'#E2EAE5F4',accent:'#7B9288',dark:'#405C51',glow:'#BDCFC5',mark:'○'},
 良品:{paper:'#CCDDEB',wash:'#DEEAF2FA',accent:'#5C91B8',dark:'#345E7B',glow:'#A8DEFA',mark:'❖'},
 上品:{paper:'#E1D8EC',wash:'#EAE1F2FA',accent:'#9674B5',dark:'#64507C',glow:'#D9BBF5',mark:'✧'},
 极品:{paper:'#F3D798',wash:'#F8E5B9FA',accent:'#BC8B38',dark:'#845A23',glow:'#FFE3A2',mark:'✦'},
};
/** Shared by battle snapshots and dossier; base stats exclude artifacts. */
export function combatStats(d:Disciple,level:number|CultivationState){return {...realmStats(typeof level==='number'?cultivationFromLevel(level):level,d.talent),maxMp:5};}
/** Attack is the main contributor; maximum HP adds a smaller survival bonus. */
export function combatPower(stats:{attack:number;maxHp:number}):number{
 return Math.max(0,Math.round(stats.attack*10+stats.maxHp*.2))*100;
}
export interface DetailInfo {
 level:number;xp:number;cultivation:CultivationState;hp:number;maxHp:number;attack:number;defense:number;mp:number;status:string;position:number;count:number;
 power?:number;
 equipment?:EquipmentLoadout;artifact?:ArtifactInstance|null;baseStats?:{maxHp:number;attack:number};
 equipmentBonuses?:{bonusHp:number;bonusAttack:number;hpPercent:number;attackPercent:number};
 spiritStones?:number;spiritCrystals?:number;busy?:boolean;
}
