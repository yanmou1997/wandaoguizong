import type {DaoPath} from '../disciple/DiscipleData';
import {ARTIFACT_QUALITIES,ArtifactQuality,qualityIndex} from './ArtifactData';

export const EQUIPMENT_SLOTS=['weapon','robe','trousers','shoulders','gloves','boots'] as const;
export type EquipmentSlot=typeof EQUIPMENT_SLOTS[number];
export interface EquipmentItem {quality:ArtifactQuality;level:number}
export type EquipmentLoadout=Record<EquipmentSlot,EquipmentItem>;
export interface EquipmentDefinition {slot:EquipmentSlot;name:string;label:string;icon:string;path?:DaoPath}
const ARMOR:Record<Exclude<EquipmentSlot,'weapon'>,{name:string;label:string;icon:string}>={
 robe:{name:'云纹道袍',label:'上衣',icon:'衣'},trousers:{name:'流云下装',label:'下装',icon:'裳'},
 shoulders:{name:'玄玉护肩',label:'护肩',icon:'肩'},gloves:{name:'灵丝手套',label:'手套',icon:'掌'},boots:{name:'踏云履',label:'鞋',icon:'履'},
};
export function equipmentDefinition(slot:EquipmentSlot,path:DaoPath):EquipmentDefinition {
 if(slot!=='weapon')return {slot,...ARMOR[slot]};
 const weapon=path==='剑修'?{name:'青锋剑',icon:'剑'}:path==='儒修'?{name:'问道灵笔',icon:'笔'}:{name:'御灵笛',icon:'笛'};
 return {slot,label:'武器',path,...weapon};
}
export function validEquipmentItem(item:unknown):item is EquipmentItem {
 const v=item as EquipmentItem;return !!v&&ARTIFACT_QUALITIES.includes(v.quality)&&Number.isInteger(v.level)&&v.level>=1&&v.level<=10;
}
export function validEquipmentLoadout(value:unknown):value is EquipmentLoadout {
 return !!value&&typeof value==='object'&&!Array.isArray(value)&&EQUIPMENT_SLOTS.every(slot=>validEquipmentItem((value as EquipmentLoadout)[slot]))&&Object.keys(value).every(slot=>EQUIPMENT_SLOTS.includes(slot as EquipmentSlot));
}
export function createEquipmentLoadout():EquipmentLoadout {
 return Object.fromEntries(EQUIPMENT_SLOTS.map(slot=>[slot,{quality:'白',level:1}])) as EquipmentLoadout;
}
/** Each rarity has ten levels; a breakthrough adds ten percentage points. */
export function equipmentPercent(quality:ArtifactQuality|number,level:number):number {
 const rank=typeof quality==='number'?quality:qualityIndex(quality);
 if(!Number.isInteger(rank)||rank<0||rank>=ARTIFACT_QUALITIES.length||!Number.isInteger(level)||level<1||level>10)throw Error('装备品阶或等级无效。');
 return 10+19*rank+level-1;
}
/** Sum percentages against the supplied unequipped base and round once, never compound. */
export function equipmentStats(loadout:EquipmentLoadout,base:{maxHp:number;attack:number}) {
 const attackPercent=equipmentPercent(loadout.weapon.quality,loadout.weapon.level);
 const hpPercent=EQUIPMENT_SLOTS.filter(slot=>slot!=='weapon').reduce((n,slot)=>n+equipmentPercent(loadout[slot].quality,loadout[slot].level),0);
 return {bonusHp:Math.round(base.maxHp*hpPercent/100),bonusAttack:Math.round(base.attack*attackPercent/100),hpPercent,attackPercent};
}
export function equipmentUpgradeCost(item:EquipmentItem,slot:EquipmentSlot):number {
 if(!validEquipmentItem(item)||!EQUIPMENT_SLOTS.includes(slot)||item.level===10)return 0;
 return Math.round([20,50,100,200,400,800][qualityIndex(item.quality)]*(1+.25*(item.level-1))*(slot==='weapon'?3:1));
}
export function equipmentBreakthroughCost(item:EquipmentItem):number {
 if(!validEquipmentItem(item)||item.level!==10)return 0;
 return [5,12,25,50,100,0][qualityIndex(item.quality)];
}
