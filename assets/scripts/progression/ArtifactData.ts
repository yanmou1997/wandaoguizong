import type {DaoPath} from '../disciple/DiscipleData';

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
 {id:'beast_wanshou_bell',name:'万兽御灵铃',path:'御兽',active:'万兽奔腾',passive:'万灵亲和',icon:'铃',cooldown:[50,50,49,48,47,46],power:[1.8,1.95,2.1,2.25,2.5,2.8],passiveValues:[.05,.08,.12,.16,.22,.30]},
 {id:'beast_shanhai_codex',name:'山海异兽录',path:'御兽',active:'异兽降临',passive:'血脉共鸣',icon:'兽',cooldown:[55,54,53,52,51,50],power:[2.5,2.85,3.2,3.6,4.1,4.7],passiveValues:[.08,.12,.16,.20,.25,.30]},
];
export const artifactDefinition=(id:string)=>ARTIFACTS.find(a=>a.id===id);
/** The six generated artifact models occupy a stable 3 × 2 atlas in ARTIFACTS order. */
export function artifactArtCrop(id:string){
 const index=ARTIFACTS.findIndex(a=>a.id===id);
 if(index<0)return undefined;
 return {x:(index%3)/3,y:Math.floor(index/3)/2,w:1/3,h:1/2};
}
export const qualityIndex=(quality:ArtifactQuality)=>ARTIFACT_QUALITIES.indexOf(quality);
export const ARTIFACT_WEIGHTS=[[65,25,9,1,0,0],[40,35,20,4.5,.5,0],[20,30,30,16,3.8,.2],[8,20,32,28,10.8,1.2]] as const;
/** Weight changes are continuous: luck and danger never directly promote a rolled item. */
export function rollArtifactQuality(area:number,luck:number,route:number,random:()=>number):ArtifactQuality{
 const base=ARTIFACT_WEIGHTS[Math.max(0,Math.min(3,area))],weights=base.map((w,i)=>w*(i===0?1:1+(Math.max(0,luck-50)/100+route*.08)*i/3));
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
  a.id==='scholar_heavenly_book'?`落下 ${[3,4,5,6,7,8][i]} 道敕令，每道 ${Math.round(a.power[i]*100)}% 攻击伤害`:
  a.id==='beast_wanshou_bell'?`召来 ${[4,5,6,8,10,12][i]} 头灵兽，每头 ${Math.round(a.power[i]*100)}% 攻击伤害`:
  `异兽降临 ${[8,8,9,10,11,12][i]} 秒，每次命中 ${Math.round(a.power[i]*100)}% 攻击伤害`;
 const passive=a.path==='剑修'?a.id==='sword_qingming_sword_box'?`剑气伤害 +${v}%${i===5?'，飞剑数量 +1':''}`:`对精英及首领伤害 +${v}%`:
  a.path==='儒修'?a.id==='scholar_shanhe_scroll'?`儒修范围 +${v}%${i>=4?`，技能冷却 -${i===5?8:5}%`:''}`:`儒修技能冷却 -${v}%`:
  a.id==='beast_wanshou_bell'?`召唤物伤害 +${v}%${i===5?'，上限 +1':''}`:`召唤物生命 +${v}%${i>=4?`，攻速 +${i===5?12:6}%`:''}`;
 return {active,passive};
}
