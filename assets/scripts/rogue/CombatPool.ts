import {SpiritRoot} from '../disciple/DiscipleData';
export class Pool<T extends {active:boolean}>{items:T[];constructor(size:number,create:(i:number)=>T){this.items=Array.from({length:size},(_,i)=>create(i));}take(){const item=this.items.find(e=>!e.active);if(item)item.active=true;return item;}}
export interface Enemy {active:boolean;id:number;x:number;y:number;hp:number;maxHp:number;speed:number;attack:number;defense:number;root:Exclude<SpiritRoot,'五行'>;kind:'wolf'|'rat'|'bandit'|'archer'|'bear'|'elite'|'boss'|'clone'|'minion';radius:number;cooldown:number;flash:number;death:number;bossSkill:number;attackPulse:number;facing:number}
export interface Orb {active:boolean;id:number;x:number;y:number;value:number;age:number;eliteReward:boolean}
export interface Pickup {active:boolean;id:number;x:number;y:number;kind:'dew';healRatio:number;natural:boolean}
export interface FloatText {active:boolean;id:number;x:number;y:number;text:string;ttl:number;heal:boolean}
