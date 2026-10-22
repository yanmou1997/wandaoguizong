import {MajorRealm,realmIndex} from '../progression/RealmData';

export type DungeonId='qi_refining'|'foundation'|'golden_core'|'nascent_soul'|'spirit_transformation'|'integration'|'tribulation'|'mahayana';
export type DungeonPhaseType='NORMAL'|'ELITE'|'BEAST_TIDE'|'ELITE_WAVE'|'RECOVERY'|'BOSS_WARNING'|'BOSS';
export interface NormalWave {start:number;end:number;waveTotalBudget:number;spawnBatchSize:number;normalEnemyCap:number;spawnInterval:number;enemyMix?:'wolves'|'spirits'|'mixed'}
export interface BeastTideConfig {warningAt:number;start:number;end:number;totalSpawnCount:number;minBatchSize:number;maxBatchSize:number;maxAliveEnemies:number;spawnDirections:number}
export interface EliteWaveConfig {warningAt:number;start:number;end:number}
export interface TrapConfig {id:string;damageRatio:number;slowRatio:number;slowDuration:number;triggerCooldownPerTarget:number;affectPlayer:boolean;affectEnemy:boolean}
export interface BossCloneConfig {enabled:boolean;triggerHpRatio:number;triggerOnce:boolean;cloneCount:number;cloneHpRatio:number;cloneAtkRatio:number;cloneScale:number}
export interface DungeonConfig {id:DungeonId;name:string;realm:MajorRealm;duration:number;realmHpMultiplier:number;realmAtkMultiplier:number;normalWaves:readonly NormalWave[];eliteTimes:readonly number[];beastTide?:BeastTideConfig;beastTides?:readonly BeastTideConfig[];eliteWave?:EliteWaveConfig;recoveryWindow?:{start:number;end:number;healRatio:number};bossWarningAt:number;bossAt:number;bossTimeoutAt:number;traps:readonly {x:number;y:number;radius:number}[];trap?:TrapConfig;bossClones:BossCloneConfig;phases:readonly {startTime:number;endTime?:number;type:DungeonPhaseType}[]}

const qiWaves:readonly NormalWave[]=[
 {start:0,end:20,waveTotalBudget:12,spawnBatchSize:4,normalEnemyCap:20,spawnInterval:3.2},
 {start:20,end:40,waveTotalBudget:22,spawnBatchSize:5,normalEnemyCap:25,spawnInterval:2.5},
 {start:55,end:80,waveTotalBudget:26,spawnBatchSize:5,normalEnemyCap:26,spawnInterval:2.3},
 {start:80,end:100,waveTotalBudget:25,spawnBatchSize:6,normalEnemyCap:28,spawnInterval:2.1},
 {start:115,end:120,waveTotalBudget:10,spawnBatchSize:5,normalEnemyCap:25,spawnInterval:1.8},
 {start:120,end:145,waveTotalBudget:43,spawnBatchSize:8,normalEnemyCap:30,spawnInterval:1.6},
];
const cloneOff:BossCloneConfig={enabled:false,triggerHpRatio:.5,triggerOnce:true,cloneCount:0,cloneHpRatio:.5,cloneAtkRatio:1,cloneScale:.9};
const ancientTrap:TrapConfig={id:'ancient_array_trap',damageRatio:.08,slowRatio:.30,slowDuration:2,triggerCooldownPerTarget:2.5,affectPlayer:true,affectEnemy:false};
const moonTides:readonly BeastTideConfig[]=[
 {warningAt:60,start:65,end:90,totalSpawnCount:34,minBatchSize:5,maxBatchSize:7,maxAliveEnemies:32,spawnDirections:4},
 {warningAt:145,start:150,end:185,totalSpawnCount:44,minBatchSize:6,maxBatchSize:8,maxAliveEnemies:36,spawnDirections:4},
 {warningAt:215,start:220,end:245,totalSpawnCount:36,minBatchSize:6,maxBatchSize:8,maxAliveEnemies:36,spawnDirections:4},
];

export const DUNGEONS:Record<DungeonId,DungeonConfig>={
 qi_refining:{id:'qi_refining',name:'青云山外',realm:'qi_refining',duration:180,realmHpMultiplier:1,realmAtkMultiplier:1,normalWaves:qiWaves,eliteTimes:[45,105],bossWarningAt:145,bossAt:150,bossTimeoutAt:190,traps:[],bossClones:cloneOff,phases:[{startTime:0,endTime:145,type:'NORMAL'},{startTime:45,type:'ELITE'},{startTime:105,type:'ELITE'},{startTime:145,endTime:150,type:'BOSS_WARNING'},{startTime:150,endTime:190,type:'BOSS'}]},
 foundation:{id:'foundation',name:'黑风山谷',realm:'foundation',duration:240,realmHpMultiplier:1.6,realmAtkMultiplier:1.6,normalWaves:[
  {start:0,end:45,waveTotalBudget:30,spawnBatchSize:5,normalEnemyCap:24,spawnInterval:2.7},
  {start:60,end:85,waveTotalBudget:22,spawnBatchSize:5,normalEnemyCap:26,spawnInterval:2.3},
  {start:115,end:145,waveTotalBudget:27,spawnBatchSize:6,normalEnemyCap:28,spawnInterval:2},
  {start:155,end:190,waveTotalBudget:38,spawnBatchSize:7,normalEnemyCap:30,spawnInterval:1.8},
 ],eliteTimes:[50,145],beastTide:{warningAt:85,start:90,end:115,totalSpawnCount:32,minBatchSize:5,maxBatchSize:7,maxAliveEnemies:32,spawnDirections:3},bossWarningAt:190,bossAt:195,bossTimeoutAt:240,traps:[],bossClones:{enabled:true,triggerHpRatio:.5,triggerOnce:true,cloneCount:2,cloneHpRatio:.24,cloneAtkRatio:.45,cloneScale:.75},phases:[{startTime:0,endTime:85,type:'NORMAL'},{startTime:50,type:'ELITE'},{startTime:85,endTime:90,type:'BEAST_TIDE'},{startTime:90,endTime:115,type:'BEAST_TIDE'},{startTime:115,endTime:190,type:'NORMAL'},{startTime:145,type:'ELITE'},{startTime:190,endTime:195,type:'BOSS_WARNING'},{startTime:195,endTime:240,type:'BOSS'}]},
 golden_core:{id:'golden_core',name:'落霞洞天',realm:'golden_core',duration:300,realmHpMultiplier:2.5,realmAtkMultiplier:2.5,normalWaves:[
  {start:0,end:50,waveTotalBudget:36,spawnBatchSize:5,normalEnemyCap:25,spawnInterval:2.5},
  {start:65,end:100,waveTotalBudget:32,spawnBatchSize:6,normalEnemyCap:28,spawnInterval:2.1},
  {start:135,end:170,waveTotalBudget:32,spawnBatchSize:6,normalEnemyCap:30,spawnInterval:1.9},
  {start:180,end:200,waveTotalBudget:19,spawnBatchSize:6,normalEnemyCap:28,spawnInterval:1.8},
  {start:205,end:235,waveTotalBudget:18,spawnBatchSize:5,normalEnemyCap:24,spawnInterval:2.2},
 ],eliteTimes:[55,170],beastTide:{warningAt:100,start:105,end:135,totalSpawnCount:40,minBatchSize:5,maxBatchSize:8,maxAliveEnemies:36,spawnDirections:4},eliteWave:{warningAt:200,start:205,end:235},bossWarningAt:235,bossAt:240,bossTimeoutAt:300,
  traps:[{x:750,y:520,radius:56},{x:1460,y:650,radius:56},{x:570,y:1270,radius:56},{x:1610,y:1440,radius:56},{x:930,y:1660,radius:56}],trap:{...ancientTrap,id:'chixiao_lava_rift',damageRatio:.06,slowRatio:.18},bossClones:{...cloneOff},
  phases:[{startTime:0,endTime:100,type:'NORMAL'},{startTime:55,type:'ELITE'},{startTime:100,endTime:135,type:'BEAST_TIDE'},{startTime:135,endTime:200,type:'NORMAL'},{startTime:170,type:'ELITE'},{startTime:200,endTime:235,type:'ELITE_WAVE'},{startTime:235,endTime:240,type:'BOSS_WARNING'},{startTime:240,endTime:300,type:'BOSS'}]},
 nascent_soul:{id:'nascent_soul',name:'幽月古林',realm:'nascent_soul',duration:320,realmHpMultiplier:3.8,realmAtkMultiplier:3.8,normalWaves:[
  {start:0,end:35,waveTotalBudget:28,spawnBatchSize:4,normalEnemyCap:22,spawnInterval:2.7,enemyMix:'wolves'},
  {start:35,end:65,waveTotalBudget:22,spawnBatchSize:4,normalEnemyCap:24,spawnInterval:2.7,enemyMix:'spirits'},
  {start:90,end:125,waveTotalBudget:34,spawnBatchSize:5,normalEnemyCap:28,spawnInterval:2.3,enemyMix:'mixed'},
  {start:125,end:150,waveTotalBudget:24,spawnBatchSize:5,normalEnemyCap:26,spawnInterval:2.3,enemyMix:'mixed'},
  {start:185,end:220,waveTotalBudget:34,spawnBatchSize:6,normalEnemyCap:30,spawnInterval:2.1,enemyMix:'mixed'},
 ],eliteTimes:[125],beastTide:moonTides[0],beastTides:moonTides,eliteWave:{warningAt:215,start:220,end:245},recoveryWindow:{start:245,end:255,healRatio:.3},bossWarningAt:255,bossAt:260,bossTimeoutAt:320,traps:[],bossClones:cloneOff,
  phases:[{startTime:0,endTime:35,type:'NORMAL'},{startTime:35,endTime:65,type:'NORMAL'},{startTime:65,endTime:90,type:'BEAST_TIDE'},{startTime:90,endTime:125,type:'NORMAL'},{startTime:125,endTime:150,type:'ELITE'},{startTime:150,endTime:185,type:'BEAST_TIDE'},{startTime:185,endTime:215,type:'NORMAL'},{startTime:215,endTime:245,type:'ELITE_WAVE'},{startTime:245,endTime:255,type:'RECOVERY'},{startTime:255,endTime:260,type:'BOSS_WARNING'},{startTime:260,endTime:320,type:'BOSS'}]},
 spirit_transformation:{id:'spirit_transformation',name:'赤霞魔窟',realm:'spirit_transformation',duration:300,realmHpMultiplier:5.4,realmAtkMultiplier:5.4,normalWaves:[
  {start:0,end:50,waveTotalBudget:43,spawnBatchSize:6,normalEnemyCap:28,spawnInterval:2.15,enemyMix:'mixed'},
  {start:50,end:105,waveTotalBudget:47,spawnBatchSize:7,normalEnemyCap:30,spawnInterval:1.95,enemyMix:'mixed'},
  {start:135,end:185,waveTotalBudget:50,spawnBatchSize:7,normalEnemyCap:32,spawnInterval:1.85,enemyMix:'mixed'},
 ],eliteTimes:[105],beastTide:{warningAt:105,start:110,end:135,totalSpawnCount:42,minBatchSize:6,maxBatchSize:8,maxAliveEnemies:36,spawnDirections:4},eliteWave:{warningAt:185,start:190,end:215},recoveryWindow:{start:215,end:225,healRatio:.3},bossWarningAt:225,bossAt:230,bossTimeoutAt:300,
  traps:[{x:500,y:480,radius:55},{x:1690,y:590,radius:55},{x:590,y:1670,radius:55},{x:1710,y:1580,radius:55}],trap:{...ancientTrap,id:'chixia_lava_fissure',damageRatio:.065,slowRatio:.16},bossClones:cloneOff,
  phases:[{startTime:0,endTime:105,type:'NORMAL'},{startTime:105,endTime:135,type:'BEAST_TIDE'},{startTime:135,endTime:185,type:'NORMAL'},{startTime:185,endTime:215,type:'ELITE_WAVE'},{startTime:215,endTime:225,type:'RECOVERY'},{startTime:225,endTime:230,type:'BOSS_WARNING'},{startTime:230,endTime:300,type:'BOSS'}]},
 integration:{id:'integration',name:'天绝古阵',realm:'integration',duration:325,realmHpMultiplier:7.2,realmAtkMultiplier:7.2,normalWaves:[
  {start:0,end:55,waveTotalBudget:48,spawnBatchSize:6,normalEnemyCap:28,spawnInterval:2.1,enemyMix:'mixed'},
  {start:55,end:110,waveTotalBudget:48,spawnBatchSize:7,normalEnemyCap:30,spawnInterval:1.9,enemyMix:'mixed'},
  {start:145,end:200,waveTotalBudget:54,spawnBatchSize:7,normalEnemyCap:32,spawnInterval:1.8,enemyMix:'mixed'},
 ],eliteTimes:[65,170],beastTide:{warningAt:110,start:115,end:145,totalSpawnCount:46,minBatchSize:6,maxBatchSize:9,maxAliveEnemies:36,spawnDirections:4},eliteWave:{warningAt:200,start:205,end:230},recoveryWindow:{start:230,end:240,healRatio:.3},bossWarningAt:240,bossAt:245,bossTimeoutAt:325,traps:[],bossClones:cloneOff,
  phases:[{startTime:0,endTime:110,type:'NORMAL'},{startTime:65,type:'ELITE'},{startTime:110,endTime:145,type:'BEAST_TIDE'},{startTime:145,endTime:200,type:'NORMAL'},{startTime:170,type:'ELITE'},{startTime:200,endTime:230,type:'ELITE_WAVE'},{startTime:230,endTime:240,type:'RECOVERY'},{startTime:240,endTime:245,type:'BOSS_WARNING'},{startTime:245,endTime:325,type:'BOSS'}]},
 tribulation:{id:'tribulation',name:'劫海天渊',realm:'tribulation',duration:400,realmHpMultiplier:9.4,realmAtkMultiplier:9.4,normalWaves:[
  {start:0,end:65,waveTotalBudget:54,spawnBatchSize:7,normalEnemyCap:30,spawnInterval:2,enemyMix:'mixed'},
  {start:65,end:125,waveTotalBudget:52,spawnBatchSize:7,normalEnemyCap:32,spawnInterval:1.85,enemyMix:'mixed'},
  {start:160,end:225,waveTotalBudget:62,spawnBatchSize:8,normalEnemyCap:32,spawnInterval:1.75,enemyMix:'mixed'},
  {start:225,end:260,waveTotalBudget:38,spawnBatchSize:7,normalEnemyCap:30,spawnInterval:1.7,enemyMix:'mixed'},
 ],eliteTimes:[80,205],beastTide:{warningAt:125,start:130,end:160,totalSpawnCount:50,minBatchSize:7,maxBatchSize:9,maxAliveEnemies:36,spawnDirections:4},eliteWave:{warningAt:260,start:265,end:290},recoveryWindow:{start:290,end:300,healRatio:.3},bossWarningAt:300,bossAt:305,bossTimeoutAt:400,traps:[],bossClones:{...cloneOff,triggerHpRatio:.6},
  phases:[{startTime:0,endTime:125,type:'NORMAL'},{startTime:80,type:'ELITE'},{startTime:125,endTime:160,type:'BEAST_TIDE'},{startTime:160,endTime:260,type:'NORMAL'},{startTime:205,type:'ELITE'},{startTime:260,endTime:290,type:'ELITE_WAVE'},{startTime:290,endTime:300,type:'RECOVERY'},{startTime:300,endTime:305,type:'BOSS_WARNING'},{startTime:305,endTime:400,type:'BOSS'}]},
 mahayana:{id:'mahayana',name:'归墟天门',realm:'mahayana',duration:435,realmHpMultiplier:11.8,realmAtkMultiplier:11.8,normalWaves:[
  {start:0,end:90,waveTotalBudget:90,spawnBatchSize:7,normalEnemyCap:31,spawnInterval:1.85,enemyMix:'mixed'},
  {start:125,end:185,waveTotalBudget:66,spawnBatchSize:8,normalEnemyCap:32,spawnInterval:1.7,enemyMix:'mixed'},
  {start:185,end:240,waveTotalBudget:62,spawnBatchSize:8,normalEnemyCap:33,spawnInterval:1.65,enemyMix:'mixed'},
  {start:270,end:300,waveTotalBudget:32,spawnBatchSize:7,normalEnemyCap:28,spawnInterval:1.8,enemyMix:'mixed'},
 ],eliteTimes:[160,215],beastTide:{warningAt:90,start:95,end:125,totalSpawnCount:54,minBatchSize:7,maxBatchSize:9,maxAliveEnemies:36,spawnDirections:4},eliteWave:{warningAt:240,start:245,end:270},recoveryWindow:{start:300,end:310,healRatio:.3},bossWarningAt:310,bossAt:315,bossTimeoutAt:435,traps:[],bossClones:{...cloneOff,triggerHpRatio:.5},
  phases:[{startTime:0,endTime:90,type:'NORMAL'},{startTime:90,endTime:125,type:'BEAST_TIDE'},{startTime:125,endTime:240,type:'NORMAL'},{startTime:160,type:'ELITE'},{startTime:215,type:'ELITE'},{startTime:240,endTime:270,type:'ELITE_WAVE'},{startTime:270,endTime:300,type:'NORMAL'},{startTime:300,endTime:310,type:'RECOVERY'},{startTime:310,endTime:315,type:'BOSS_WARNING'},{startTime:315,endTime:435,type:'BOSS'}]},
};
export const DUNGEON_IDS:readonly DungeonId[]=['qi_refining','foundation','golden_core','nascent_soul','spirit_transformation','integration','tribulation','mahayana'];
/** The singular field remains an alias for old consumers and saved integrations. */
export const dungeonBeastTides=(dungeon:DungeonConfig):readonly BeastTideConfig[]=>dungeon.beastTides??(dungeon.beastTide?[dungeon.beastTide]:[]);
export const dungeonUnlocked=(realm:MajorRealm,id:DungeonId)=>realmIndex(realm)>=realmIndex(DUNGEONS[id].realm);
