import {DaoPath} from '../disciple/DiscipleData';
export type UpgradeColor='white'|'green'|'blue'|'purple'|'gold'|'red';
export interface UpgradeStage {level:number;color:UpgradeColor;name:string;description:string}
export interface UpgradeRoute {id:string;path:DaoPath|'通用';name:string;stages:UpgradeStage[]}
export interface UpgradeCard {routeId:string;path:DaoPath|'通用';routeName:string;level:number;color:UpgradeColor;stageName:string;description:string;previous:string}
const palettes:Record<number,UpgradeColor[]>={4:['white','blue','gold','red'],5:['white','green','blue','gold','red'],6:['white','green','blue','purple','gold','red']};
const route=(id:string,path:UpgradeRoute['path'],name:string,names:string,effects:string):UpgradeRoute=>{
  const n=names.split('|'),e=effects.split('|');if(n.length!==e.length||n.length<4||n.length>6)throw Error('升级路线阶段配置错误 '+id);
  return {id,path,name,stages:n.map((stage,i)=>({level:i+1,color:palettes[n.length][i],name:stage,description:e[i]}))};
};
export const UPGRADE_ROUTES:UpgradeRoute[]=[
 route('sword-count','剑修','万剑诀','一剑化二|剑影重重|三才剑势|千剑齐发|万剑随心|万剑归宗','飞剑 +1|再增1柄飞剑|再增1柄，散射展开|额外增加2柄飞剑|额外增加2柄，剑伤 +10%|额外增加3柄，每第5次攻击展开金色剑阵'),
 route('sword-pierce','剑修','破军剑意','剑势无阻|破甲剑锋|一剑三敌|势如破竹|贯日剑芒|剑贯长虹','每柄飞剑穿透1敌|穿透目标再 +1|穿透目标再 +2|穿透衰减降低|穿透后剑伤递增|无限贯穿整条弹道，形成长剑芒'),
 route('sword-direction','剑修','八荒剑势','分光剑|三方剑势|两仪剑阵|四象剑阵|六合剑势|八荒剑阵','增加偏角方向|向3方向同时御剑|补充反方向剑势|向4方向御剑|向6方向御剑|向8方向齐射'),
 route('sword-split','剑修','分光剑诀','剑影分光|一化三清|灵剑寻敌|剑生万象|生生不息|万剑生灭','击杀时分裂2柄小剑|分裂数量 +1|小剑自动追踪敌人|分裂剑伤害提高|分裂剑击杀可再次分裂|击杀必生大量追踪剑影，最多2层分裂'),
 route('sword-orbit','剑修','周天剑阵','护体剑|双剑护身|周天剑轮|剑域展开|剑气护体|周天万剑阵','1柄飞剑环绕弟子|环绕剑 +1|环绕速度提高|范围扩大且环绕剑 +1|环绕命中时短暂减伤|大型剑影高速环绕并周期斩出剑气'),
 route('scholar-range','儒修','浩然天章','文气扩散|浩然盈野|一字镇域|文镇八方|天地文章|浩然天地','法印范围 +15%|范围再 +15%|范围继续扩大|大幅扩大镇域|边缘伤害不再衰减|核心法印覆盖大半屏幕'),
 route('scholar-multicast','儒修','言出法随','再书一笔|一言双法|文气回响|一字双生|法随心动|言出法随','15%概率额外施法|额外施法概率提高|第二法印伤害提高|再次提高双重施法率|有机会触发第三法印|每次必定复制一次，并可能第三次回响'),
 route('scholar-chain','儒修','笔落惊雷','笔走雷霆|雷走群邪|惊雷连文|雷文相生|天雷正法|笔落九霄','法印命中后雷链弹射1敌|雷链弹射 +1|雷链弹射再 +2|雷链衰减降低|雷链有概率产生雷爆|大量高速连锁并周期召下天雷'),
 route('scholar-ink','儒修','墨海生莲','墨痕|墨池|墨海|墨中生莲|文墨不绝|墨海莲华','法印留下持续伤害墨痕|墨痕持续更久|墨海范围扩大|墨海周期绽放小莲纹|重叠墨海伤害提高|大面积墨海与文气莲华爆发'),
 route('scholar-control','儒修','字镇山河','定字诀|缚字诀|镇字诀|封字诀|镇邪文章|一字镇山河','法印使命中敌人减速|减速效果增强|有概率定身|控制时间提高|被控制的敌人额外受伤|普通怪大范围暂停，妖王受到较弱控制'),
 route('scholar-echo','儒修','诗成天地','余韵|回文|诗意未绝|文气长存|一诗三叠|诗成天地','1秒后产生小型余波|余波伤害提高|增加第二次余波|余波范围扩大|法印多次回响|数秒内连续产生多轮大型回响'),
 route('beast-count','御兽','百兽诀','双兽同行|三兽成群|群兽相随|百兽初成|兽群奔袭|百兽奔腾','灵狼上限 +1|灵狼再 +1|灵狼再 +2|灵狼再 +2，移速提高|兽群集火伤害提高|周期性召唤临时兽群冲锋'),
 route('beast-blood','御兽','血脉返祖','血脉觉醒|妖血沸腾|灵兽化形|古兽血脉|神兽遗血|返祖神兽','灵兽伤害 +15%，体型增大|灵兽伤害和生命提高|获得额外攻击动作|灵兽特殊技能增强|兽群品质提升|核心灵兽最终形态，巨大兽魂显现'),
 route('beast-codex','御兽','万兽谱','灵鹰|灵狐|玄龟|灵鹿|异兽齐聚|万兽朝宗','召唤远程俯冲灵鹰|召唤法术灵狐|召唤护盾玄龟|召唤治疗灵鹿|已解锁灵兽全部强化|各类灵兽触发终极协同'),
 route('beast-fury','御兽','狂兽战意','野性|狂性|嗜战|群兽狂暴|血战不休|万兽狂潮','灵兽攻速 +15%|攻速再 +15%|击杀后短暂加速|集火同一目标更强|攻击可能追加一次|周期性全体狂暴，攻速移速大幅提升'),
 route('beast-guard','御兽','灵兽护主','护主|共生|玄甲护体|生机共享|主兽同心|万灵同命','有灵兽时弟子减伤|灵兽伤害治疗弟子|周期性护盾|灵兽死亡时治疗弟子|弟子与灵兽互相强化|致命伤由灵兽牺牲抵挡并回复生命'),
 route('beast-breed','御兽','兽魂繁衍','幼兽降生|兽群繁衍|灵兽孵化|群兽生生|兽魂不灭|生生不息','击杀概率召唤临时幼兽|繁衍概率提高|幼兽存在更久|精英死亡必生幼兽|幼兽死亡可留下兽魂|击杀不断生成临时兽群，受硬上限保护'),
 route('power','通用','强攻','初窥锋芒|灵力凝锋|锋芒外放|攻势如潮|破敌无双|攻伐无极','攻击 +8%|累计攻击 +16%|累计攻击 +26%|累计攻击 +38%|累计攻击 +52%|累计攻击 +70%，攻击附加鎏金光'),
 route('health','通用','强体','培元|壮骨|炼血|凝魄|金身之基|命元如海','最大生命 +10%|累计最大生命 +20%|累计最大生命 +32%|累计最大生命 +46%|累计最大生命 +62%|累计最大生命 +80%，立即回血'),
 route('regen','通用','回元','吐纳|养息|回春|生机|不息|长生源流','每5秒恢复1%生命|每5秒恢复1.5%|每5秒恢复2%|每5秒恢复2.5%|每5秒恢复3%|每5秒恢复4%，重伤时加快'),
 route('speed','通用','身法','轻身|御风|踏云|乘虚|飘渺|遁光','移速 +8%|移速 +16%|移速 +24%|移速 +32%|移速 +42%|移速 +55%且身后留下长云痕'),
 route('cooldown','通用','凝神','静念|入定|凝元|一心|通明|神游','职业攻击间隔 -6%|-12%|-18%|-24%|-31%|-40%并强化施法光效'),
 route('pickup','通用','聚灵','纳气|引灵|吞光|聚元|灵潮|万灵归宗','灵气吸取范围 +20%|+40%|+60%|+85%|+110%|+150%，灵气飞行留下金青长尾迹'),
];
export const routeById=(id:string)=>UPGRADE_ROUTES.find(r=>r.id===id)!;
export const routeLevel=(levels:Record<string,number>,id:string)=>levels[id]??0;
export function nextCard(r:UpgradeRoute,levels:Record<string,number>):UpgradeCard|null{
  const current=routeLevel(levels,r.id),stage=r.stages[current];if(!stage)return null;
  return {routeId:r.id,path:r.path,routeName:r.name,level:stage.level,color:stage.color,stageName:stage.name,description:stage.description,previous:current?r.stages[current-1].description:'尚未获得'};
}
export function rollUpgradeChoices(path:DaoPath,levels:Record<string,number>,random:()=>number):UpgradeCard[]{
  const legal=UPGRADE_ROUTES.map(r=>nextCard(r,levels)).filter((c):c is UpgradeCard=>!!c&&(c.path===path||c.path==='通用'));
  const own=legal.filter(c=>c.path===path);if(!legal.length)return [];
  const pick=(pool:UpgradeCard[])=>{const weights=pool.map(c=>c.path===path&&c.level>1?1.25:1),sum=weights.reduce((a,b)=>a+b,0);let roll=Math.min(.999999,Math.max(0,random()))*sum;let index=0;for(;index<pool.length-1;index++){roll-=weights[index];if(roll<0)break;}return pool.splice(index,1)[0];};
  const first=pick(own.length?own:legal),remaining=legal.filter(c=>c.routeId!==first.routeId),cards=[first];
  while(cards.length<3&&remaining.length)cards.push(pick(remaining));
  for(let i=cards.length-1;i>0;i--){const j=Math.floor(Math.min(.999999,Math.max(0,random()))*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]];}
  return cards;
}
export const UPGRADE_PALETTE:Record<UpgradeColor,string>={white:'#EDE9DC',green:'#83C8A2',blue:'#80BED9',purple:'#B292D9',gold:'#E0C77A',red:'#D66B5D'};
