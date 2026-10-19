import {MajorRealm,realmIndex} from '../progression/RealmData';

export type DungeonId='qi_refining'|'foundation'|'golden_core'|'nascent_soul';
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
];

export const DUNGEONS:Record<DungeonId,DungeonConfig>={
 qi_refining:{id:'qi_refining',name:'青云山外',realm:'qi_refining',duration:180,realmHpMultiplier:1,realmAtkMultiplier:1,normalWaves:qiWaves,eliteTimes:[45,105],bossWarningAt:145,bossAt:150,bossTimeoutAt:190,traps:[],bossClones:cloneOff,phases:[{startTime:0,endTime:145,type:'NORMAL'},{startTime:45,type:'ELITE'},{startTime:105,type:'ELITE'},{startTime:145,endTime:150,type:'BOSS_WARNING'},{startTime:150,endTime:190,type:'BOSS'}]},
 foundation:{id:'foundation',name:'黑风山谷',realm:'foundation',duration:240,realmHpMultiplier:1.6,realmAtkMultiplier:1.6,normalWaves:[
  {start:0,end:45,waveTotalBudget:30,spawnBatchSize:5,normalEnemyCap:24,spawnInterval:2.7},
  {start:60,end:85,waveTotalBudget:22,spawnBatchSize:5,normalEnemyCap:26,spawnInterval:2.3},
  {start:115,end:145,waveTotalBudget:27,spawnBatchSize:6,normalEnemyCap:28,spawnInterval:2},
  {start:155,end:190,waveTotalBudget:38,spawnBatchSize:7,normalEnemyCap:30,spawnInterval:1.8},
 ],eliteTimes:[50,145],beastTide:{warningAt:85,start:90,end:115,totalSpawnCount:32,minBatchSize:5,maxBatchSize:7,maxAliveEnemies:32,spawnDirections:3},bossWarningAt:190,bossAt:195,bossTimeoutAt:240,traps:[],bossClones:cloneOff,phases:[{startTime:0,endTime:85,type:'NORMAL'},{startTime:50,type:'ELITE'},{startTime:85,endTime:90,type:'BEAST_TIDE'},{startTime:90,endTime:115,type:'BEAST_TIDE'},{startTime:115,endTime:190,type:'NORMAL'},{startTime:145,type:'ELITE'},{startTime:190,endTime:195,type:'BOSS_WARNING'},{startTime:195,endTime:240,type:'BOSS'}]},
 golden_core:{id:'golden_core',name:'古修遗迹',realm:'golden_core',duration:300,realmHpMultiplier:2.5,realmAtkMultiplier:2.5,normalWaves:[
  {start:0,end:50,waveTotalBudget:36,spawnBatchSize:5,normalEnemyCap:25,spawnInterval:2.5},
  {start:65,end:100,waveTotalBudget:32,spawnBatchSize:6,normalEnemyCap:28,spawnInterval:2.1},
  {start:135,end:170,waveTotalBudget:32,spawnBatchSize:6,normalEnemyCap:30,spawnInterval:1.9},
  {start:180,end:200,waveTotalBudget:19,spawnBatchSize:6,normalEnemyCap:28,spawnInterval:1.8},
  {start:205,end:235,waveTotalBudget:18,spawnBatchSize:5,normalEnemyCap:24,spawnInterval:2.2},
 ],eliteTimes:[55,170],beastTide:{warningAt:100,start:105,end:135,totalSpawnCount:40,minBatchSize:5,maxBatchSize:8,maxAliveEnemies:36,spawnDirections:4},eliteWave:{warningAt:200,start:205,end:235},bossWarningAt:235,bossAt:240,bossTimeoutAt:300,
  traps:[{x:750,y:520,radius:56},{x:1460,y:650,radius:56},{x:570,y:1270,radius:56},{x:1610,y:1440,radius:56},{x:930,y:1660,radius:56}],trap:ancientTrap,bossClones:{enabled:true,triggerHpRatio:.5,triggerOnce:true,cloneCount:2,cloneHpRatio:.5,cloneAtkRatio:1,cloneScale:.9},
  phases:[{startTime:0,endTime:100,type:'NORMAL'},{startTime:55,type:'ELITE'},{startTime:100,endTime:135,type:'BEAST_TIDE'},{startTime:135,endTime:200,type:'NORMAL'},{startTime:170,type:'ELITE'},{startTime:200,endTime:235,type:'ELITE_WAVE'},{startTime:235,endTime:240,type:'BOSS_WARNING'},{startTime:240,endTime:300,type:'BOSS'}]},
 nascent_soul:{id:'nascent_soul',name:'幽月古林',realm:'nascent_soul',duration:270,realmHpMultiplier:3.8,realmAtkMultiplier:3.8,normalWaves:[
  {start:0,end:35,waveTotalBudget:28,spawnBatchSize:4,normalEnemyCap:22,spawnInterval:2.7,enemyMix:'wolves'},
  {start:35,end:65,waveTotalBudget:22,spawnBatchSize:4,normalEnemyCap:24,spawnInterval:2.7,enemyMix:'spirits'},
  {start:90,end:125,waveTotalBudget:34,spawnBatchSize:5,normalEnemyCap:28,spawnInterval:2.3,enemyMix:'mixed'},
 ],eliteTimes:[125],beastTide:moonTides[0],beastTides:moonTides,recoveryWindow:{start:185,end:205,healRatio:.3},bossWarningAt:205,bossAt:210,bossTimeoutAt:270,traps:[],bossClones:cloneOff,
  phases:[{startTime:0,endTime:35,type:'NORMAL'},{startTime:35,endTime:65,type:'NORMAL'},{startTime:65,endTime:90,type:'BEAST_TIDE'},{startTime:90,endTime:125,type:'NORMAL'},{startTime:125,endTime:150,type:'ELITE'},{startTime:150,endTime:185,type:'BEAST_TIDE'},{startTime:185,endTime:205,type:'RECOVERY'},{startTime:205,endTime:210,type:'BOSS_WARNING'},{startTime:210,endTime:270,type:'BOSS'}]},
};
export const DUNGEON_IDS:readonly DungeonId[]=['qi_refining','foundation','golden_core','nascent_soul'];
/** The singular field remains an alias for old consumers and saved integrations. */
export const dungeonBeastTides=(dungeon:DungeonConfig):readonly BeastTideConfig[]=>dungeon.beastTides??(dungeon.beastTide?[dungeon.beastTide]:[]);
export const dungeonUnlocked=(realm:MajorRealm,id:DungeonId)=>realmIndex(realm)>=realmIndex(DUNGEONS[id].realm);
