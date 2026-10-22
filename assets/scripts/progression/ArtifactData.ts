import type {DaoPath} from '../disciple/DiscipleData';
import {EXPLORATION_AREAS} from './ExplorationData';

export const ARTIFACT_QUALITIES=['白','绿','蓝','紫','金','红'] as const;
export type ArtifactQuality=typeof ARTIFACT_QUALITIES[number];
export const ARTIFACT_COLORS=['#DFE6DF','#71BA83','#6AA7D6','#AB79D4','#E8BE64','#E67870'] as const;
export const ARTIFACT_QUALITY_NAMES:Record<ArtifactQuality,string>={白:'凡品',绿:'良品',蓝:'上品',紫:'极品',金:'灵宝',红:'至宝'};
export interface ArtifactDefinition {id:string;name:string;path:DaoPath;active:string;passive:string;icon:string;cooldown:number[];power:number[];passiveValues:number[]}
export interface ArtifactInstance {uid:string;id:string;quality:ArtifactQuality;obtainedAt:number}
export const ARTIFACTS:ArtifactDefinition[]=[
 {id:'sword_qingming_sword_box',name:'青冥剑匣',path:'剑修',active:'万剑出匣',passive:'养剑',icon:'⚔',cooldown:[50,49,48,47,46,45],power:[1.2,1.3,1.4,1.5,1.65,1.8],passiveValues:[.05,.08,.12,.16,.22,.30]},
 {id:'sword_zhaxian_token',name:'斩仙剑令',path:'剑修',active:'斩仙',passive:'破军',icon:'令',cooldown:[45,45,45,45,45,45],power:[6,7.5,9,11,14,18],passiveValues:[.04,.06,.09,.12,.16,.22]},
 {id:'scholar_shanhe_scroll',name:'山河社稷图',path:'儒修',active:'山河镇世',passive:'文气长存',icon:'卷',cooldown:[50,50,49,48,47,46],power:[1.3,1.5,1.65,1.85,2.1,2.4],passiveValues:[.05,.08,.12,.16,.20,.25]},
 {id:'scholar_heavenly_book',name:'天书玉册',path:'儒修',active:'天书敕令',passive:'经义通玄',icon:'书',cooldown:[45,45,45,45,45,45],power:[2.2,2.3,2.45,2.6,2.8,3.1],passiveValues:[.03,.05,.07,.09,.12,.15]},
];
export const artifactDefinition=(id:string)=>ARTIFACTS.find(a=>a.id===id);
/** Generated artifact art retains its original cells in the shared 3 × 2 atlas. */
export function artifactArtCrop(id:string){
 const index=ARTIFACTS.findIndex(a=>a.id===id);
 if(index<0)return undefined;
 return {x:(index%3)/3,y:Math.floor(index/3)/2,w:1/3,h:1/2};
}
export const qualityIndex=(quality:ArtifactQuality)=>ARTIFACT_QUALITIES.indexOf(quality);
export const ARTIFACT_WEIGHTS=[[65,25,9,1,0,0],[40,35,20,4.5,.5,0],[20,30,30,16,3.8,.2],[12,24,31,23,8.5,1.5],[8,20,32,28,10.8,1.2],[5,14,26,32,19,4],[2,8,20,32,29,9],[1,4,13,27,39,16]] as const;
/** Weight changes are continuous: luck and danger never directly promote a rolled item. */
export function rollArtifactQuality(area:number,luck:number,route:number,random:()=>number):ArtifactQuality{
 const realm=EXPLORATION_AREAS[Math.max(0,Math.min(EXPLORATION_AREAS.length-1,area))].realmIndex,base=ARTIFACT_WEIGHTS[realm],weights=base.map((w,i)=>w*(i===0?1:1+(Math.max(0,luck-50)/100+route*.08)*i/3));
 let roll=Math.max(0,Math.min(.999999999,random()))*weights.reduce((a,b)=>a+b,0);
 for(let i=0;i<weights.length;i++){roll-=weights[i];if(roll<0)return ARTIFACT_QUALITIES[i];}return '白';
}
export function rollArtifact(path:DaoPath,area:number,route:number,luck:number,random:()=>number):Omit<ArtifactInstance,'uid'|'obtainedAt'>{
 const weights=ARTIFACTS.map(a=>a.path===path?1.5:1),total=weights.reduce((a,b)=>a+b,0);let roll=Math.max(0,Math.min(.999999999,random()))*total;let index=0;for(;index<weights.length-1;index++){roll-=weights[index];if(roll<0)break;}
 return {id:ARTIFACTS[index].id,quality:rollArtifactQuality(area,luck,route,random)};
}
export function artifactDescriptions(a:ArtifactDefinition,q:ArtifactQuality){const i=qualityIndex(q),v=Math.round(a.passiveValues[i]*100);
 const active=a.id==='sword_qingming_sword_box'?`${[8,10,12,16,20,26][i]} 柄飞剑，每柄 ${Math.round(a.power[i]*100)}% 攻击伤害`:
  a.id==='sword_zhaxian_token'?`锁定强敌，造成 ${Math.round(a.power[i]*100)}% 攻击伤害`:
  a.id==='scholar_shanhe_scroll'?`展开 ${[4,4,5,5,6,7][i]} 秒领域，每秒 ${Math.round(a.power[i]*100)}% 攻击伤害`:
  `落下 ${[3,4,5,6,7,8][i]} 道敕令，每道 ${Math.round(a.power[i]*100)}% 攻击伤害`;
 const passive=a.path==='剑修'?a.id==='sword_qingming_sword_box'?`剑气伤害 +${v}%${i===5?'，飞剑数量 +1':''}`:`对精英及首领伤害 +${v}%`:
  a.id==='scholar_shanhe_scroll'?`儒修范围 +${v}%${i>=4?`，技能冷却 -${i===5?8:5}%`:''}`:`儒修技能冷却 -${v}%`;
 return {active,passive};
}
