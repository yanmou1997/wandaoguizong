import type {DaoPath} from '../disciple/DiscipleData';
import type {ArtifactQuality} from './ArtifactData';
import type {MaterialId,MaterialStock} from '../alchemy/MaterialData';

export const EXPLORATION_AREAS=[
 {name:'青云山外',subtitle:'山门以外，云路初开',realm:'练气',realmIndex:0,xp:780,stones:180,herbs:24,artifactChance:.07,breakthroughChance:.10,color:'#648D7D',drops:[['spirit_fruit',70,1,2],['spirit_ore',25,1,1],['spring_essence',5,1,1]]},
 {name:'云竹山林',subtitle:'竹海深处，灵泉生辉',realm:'筑基',realmIndex:1,xp:1550,stones:330,herbs:42,artifactChance:.11,breakthroughChance:.13,color:'#638F86',drops:[['spirit_fruit',45,2,4],['spirit_ore',30,1,3],['beast_core',15,1,2],['spring_essence',10,1,2]]},
 {name:'古修遗迹',subtitle:'断碑残卷，古意未绝',realm:'金丹',realmIndex:2,xp:3600,stones:720,herbs:78,artifactChance:.16,breakthroughChance:.18,color:'#8A807A',drops:[['spirit_ore',30,2,4],['beast_core',25,2,3],['spring_essence',25,2,3],['breakthrough_jade',20,1,2]]},
 {name:'天渊禁地',subtitle:'云海尽处，天道留痕',realm:'化神',realmIndex:4,xp:8200,stones:1450,herbs:150,artifactChance:.24,breakthroughChance:.25,color:'#655D80',drops:[['spirit_ore',20,3,5],['beast_core',22,3,5],['spring_essence',30,3,5],['breakthrough_jade',28,2,3]]},
 {name:'幽月古林',subtitle:'月华入林，古径通幽',realm:'元婴',realmIndex:3,xp:5400,stones:1050,herbs:110,artifactChance:.20,breakthroughChance:.21,color:'#66769A',drops:[['spirit_ore',26,2,4],['beast_core',24,2,4],['spring_essence',30,2,4],['breakthrough_jade',20,1,2]]},
 {name:'天绝古阵',subtitle:'九重阵眼，藏尽天机',realm:'合体',realmIndex:5,xp:11200,stones:2100,herbs:215,artifactChance:.28,breakthroughChance:.28,color:'#668F83',drops:[['spirit_ore',18,4,6],['beast_core',22,4,6],['spring_essence',32,4,6],['breakthrough_jade',28,2,4]]},
 {name:'劫海天渊',subtitle:'雷海浮岛，问劫寻道',realm:'渡劫',realmIndex:6,xp:15000,stones:3000,herbs:285,artifactChance:.32,breakthroughChance:.31,color:'#667898',drops:[['spirit_ore',16,5,7],['beast_core',20,5,7],['spring_essence',32,5,7],['breakthrough_jade',32,3,5]]},
 {name:'归墟天门',subtitle:'云外天门，大道将成',realm:'大乘',realmIndex:7,xp:19500,stones:4200,herbs:390,artifactChance:.36,breakthroughChance:.34,color:'#B49A6B',drops:[['spirit_ore',14,6,9],['beast_core',18,6,9],['spring_essence',32,6,9],['breakthrough_jade',36,4,6]]},
] as const;
/** Keep saved destination indices stable while presenting maps in realm order. */
export const EXPLORATION_DISPLAY_ORDER=[0,1,2,4,3,5,6,7] as const;
export const explorationMapPage=(map:number)=>Math.max(0,Math.floor(EXPLORATION_DISPLAY_ORDER.indexOf(map as typeof EXPLORATION_DISPLAY_ORDER[number])/4));
export const EXPLORATION_ROUTES=[
 {name:'稳妥路线',minutes:1,nodes:3,rewardMultiplier:.8,rareMultiplier:.75,risk:.08,summary:'循山路而行，风险较低'},
 {name:'深入路线',minutes:2,nodes:5,rewardMultiplier:1,rareMultiplier:1,risk:.16,summary:'访灵泉古迹，收获均衡'},
 {name:'险地路线',minutes:3,nodes:7,rewardMultiplier:1.3,rareMultiplier:1.5,risk:.27,summary:'踏险求缘，奇遇更盛'},
] as const;
export type ExplorationEventType='gather'|'cultivation'|'rare'|'path'|'danger'|'artifact'|'breakthrough';
export interface ExplorationEvent {node:number;at:number;type:ExplorationEventType;title:string;detail:string;stones:number;herbs:number;xp:number;materials:Partial<MaterialStock>;artifact?:{id:string;quality:ArtifactQuality};dangerFailure?:boolean}
export interface Expedition {map:number;route:number;ids:[string];startedAt:number;endsAt:number;events:ExplorationEvent[];reward:{stones:number;herbs:number;xp:number;materials:MaterialStock};event:string}
export function rollMaterial(area:number,random:()=>number):{id:MaterialId;count:number}{const drops=EXPLORATION_AREAS[Math.max(0,Math.min(EXPLORATION_AREAS.length-1,area))].drops;let roll=Math.max(0,Math.min(.999999999,random()))*drops.reduce((n,v)=>n+v[1],0),entry=drops[drops.length-1];for(const d of drops){roll-=d[1];if(roll<0){entry=d;break;}}return {id:entry[0] as MaterialId,count:entry[2]+Math.floor(Math.max(0,Math.min(.999999999,random()))*(entry[3]-entry[2]+1))};}
const EVENT_TITLES:Record<Exclude<ExplorationEventType,'artifact'|'breakthrough'>,string[]>={
 gather:['发现灵草','寻得灵矿','采得灵果','清泉洗尘'],cultivation:['灵泉悟道','古碑参悟','山巅观云','洞府静修'],rare:['古修遗赠','仙鹤引路','紫霞映天'],path:['残破剑冢','上古石碑'],danger:['迷雾险途','妖影拦路','山崖风暴'],
};
export function eventTitle(type:Exclude<ExplorationEventType,'artifact'|'breakthrough'>,path:DaoPath,random:()=>number){if(type==='path')return EVENT_TITLES.path[path==='剑修'?0:1];const list=EVENT_TITLES[type];return list[Math.floor(Math.max(0,Math.min(.999999999,random()))*list.length)];}
export const luckOpportunityMultiplier=(luck:number)=>.7+(Math.max(1,Math.min(100,luck))-1)/99;
export const luckArtifactMultiplier=(luck:number)=>.8+(Math.max(1,Math.min(100,luck))-1)/99*.8;
