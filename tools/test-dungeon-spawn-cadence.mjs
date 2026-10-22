import {build} from 'esbuild';
import assert from 'node:assert/strict';

const out=await build({stdin:{contents:"export * from './assets/scripts/rogue/PathRun';export * from './assets/scripts/rogue/DungeonConfig';",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const {PathRun,DUNGEONS,DUNGEON_IDS,dungeonBeastTides}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const snapshot={discipleId:'audit',name:'试炼弟子',path:'剑修',majorRealm:'mahayana',stage:'early',talent:50,maxHp:1e7,attack:250,defense:100,moveSpeed:190,artifactId:null,artifactQuality:null,traitId:'steady',permanentAttackBonus:0,permanentHpBonus:0,luck:0,damageTaken:1,rareDrop:0};

for(const id of DUNGEON_IDS){
 const cfg=DUNGEONS[id],run=new PathRun(snapshot,[],1,()=>.5,id);
 assert.ok(cfg.bossAt<cfg.duration&&cfg.duration<=cfg.bossTimeoutAt,`${id}: boss is outside the displayed timeline`);
 assert.equal(cfg.bossWarningAt,cfg.bossAt-5,`${id}: boss warning must last five seconds`);
 if(cfg.recoveryWindow)assert.equal(cfg.recoveryWindow.end,cfg.bossWarningAt,`${id}: recovery and boss warning are disconnected`);
 for(const wave of cfg.normalWaves)assert.ok(wave.start<wave.end&&wave.end<=cfg.bossWarningAt,`${id}: wave outside combat time`);
 for(const tide of dungeonBeastTides(cfg))assert.ok(tide.warningAt<tide.start&&tide.start<tide.end&&tide.end<=cfg.bossWarningAt,`${id}: tide outside combat time`);
 run.attackClock=Infinity;run.invulnerable=Infinity;
 let lastKill=0,empty=0,sparse=0,longestEmpty=0,longestSparse=0,peak=0;
 for(let frame=0;frame<Math.ceil(cfg.bossAt/.05)+5&&run.time<cfg.bossAt;frame++){
  while(run.choices.length)run.choose(0);
  run.update(.05);
  // Remove every enemy twice per second to stress budget exhaustion and phase gaps.
  if(run.time-lastKill>=.5){lastKill=run.time;for(const enemy of run.enemies.items)if(enemy.active&&enemy.hp>0&&enemy.kind!=='boss')run.damage(enemy,1e8,'sword');}
  const rest=cfg.recoveryWindow&&run.time>=cfg.recoveryWindow.start&&run.time<cfg.recoveryWindow.end;
  const warning=run.time>=cfg.bossWarningAt||dungeonBeastTides(cfg).some(tide=>run.time>=tide.warningAt&&run.time<tide.start);
  if(rest||warning){empty=0;sparse=0;continue;}
  const living=run.enemies.items.filter(enemy=>enemy.active&&enemy.hp>0&&enemy.kind!=='minion').length;
  peak=Math.max(peak,living);
  empty=living===0?empty+.05:0;sparse=living<=2?sparse+.05:0;
  longestEmpty=Math.max(longestEmpty,empty);longestSparse=Math.max(longestSparse,sparse);
 }
 assert.ok(longestEmpty<1.25,`${id}: arena empty for ${longestEmpty.toFixed(2)}s`);
 assert.ok(longestSparse<1.25,`${id}: only one or two enemies for ${longestSparse.toFixed(2)}s`);
 assert.ok(peak>=6&&peak<=40,`${id}: group size ${peak}`);
 assert.ok(run.bossSpawned,`${id}: boss never spawned`);
 console.log(`${id}: longest empty ${longestEmpty.toFixed(2)}s, sparse ${longestSparse.toFixed(2)}s, peak ${peak}`);
}
console.log('PASS dungeon spawn cadence: all eight timelines stay populated under rapid kills.');
