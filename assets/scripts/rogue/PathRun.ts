import {PILL_QUALITIES} from '../alchemy/AlchemyData';
import {CombatSnapshot} from './RogueData';
import {Carry} from './RogueStore';
import {Pool,Enemy as BaseEnemy,Orb,FloatText,Pickup} from './CombatPool';
import {UpgradeCard,rollUpgradeChoices,routeLevel} from './UpgradeRoutes';
import {traitModifiers} from '../disciple/TraitData';
import {artifactDefinition,qualityIndex,ArtifactDefinition} from '../progression/ArtifactData';
import {DUNGEONS,DungeonConfig,DungeonId,dungeonBeastTides} from './DungeonConfig';
import {MOON_FOX,MoonBlade,MoonFoxCast,inMoonSweep,moonSegmentDistance} from './MoonFoxCombat';

export interface PathEnemy extends BaseEnemy {slow:number;stun:number;knockX:number;knockY:number;eliteIndex:number;eliteRole:'melee'|'ranged';waveElite:boolean;bossCooldown:number;bornAt:number;windup:number;windupTotal:number;recover:number;phasePause:number;phaseShown:boolean;poseAngle:number;pounceLeft:number;pounceQueued:boolean}
export interface PathBullet {active:boolean;id:number;kind:'sword'|'split'|'arrow';x:number;y:number;vx:number;vy:number;ttl:number;age:number;damage:number;radius:number;pierce:number;hit:Set<number>;distance:number;range:number;depth:number;homing:number;targetId:number;trail:number;auxiliary:boolean;visualCount:number}
export interface PathEffect {active:boolean;id:number;kind:string;x:number;y:number;tx:number;ty:number;radius:number;ttl:number;total:number;damage:number;fired:boolean;repeats:number;interval:number;owner:number}
export type CombatCue='sword'|'scholar'|'warning';
const dist=(a:{x:number;y:number},b:{x:number;y:number})=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const power=[0,.08,.16,.26,.38,.52,.7],health=[0,.1,.2,.32,.46,.62,.8],regen=[0,.01,.015,.02,.025,.03,.04],speed=[0,.08,.16,.24,.32,.42,.55],pickup=[0,.2,.4,.6,.85,1.1,1.5],cooldown=[0,.06,.12,.18,.24,.31,.4];
const COSMETIC_FX=new Set(['sword-hit','sword-pierce-hit','sword-trail','ink-hit','death','orbit-slash','scholar-burst','rock-impact','charge','elite-reward','heal']);

/** Combat systems are distinct; enemy attack is anchored to the dungeon, never player health. */
export class PathRun {
 readonly snapshot:CombatSnapshot;readonly id:number;readonly random:()=>number;readonly dungeonId:DungeonId;readonly dungeon:DungeonConfig;carry:Carry[];
 readonly artifact:ArtifactDefinition|undefined;readonly artifactTier:number;artifactReadyAt=0;artifactCast=0;
 time=0;x=1100;y=1100;hp:number;level=1;xp=0;kills=0;paused=false;choices:UpgradeCard[]=[];status:'playing'|'win'|'lose'='playing';
 routeLevels:Record<string,number>={};attackClock=0;attackNumber=0;spawnClock=0;regenClock=0;orbClock=0;eliteCount=0;bossSpawned=false;bossWarning=false;bossIntro=0;shake=0;upgradeAt=0;resultAt=0;revision=0;uiRevision=0;lastUiSecond=-1;
  private normalSpawned=0;private batchRemaining=0;private waveIndex=-1;private waveSpawned=0;private elitePauseUntil=0;private naturalDewClock=78;private readonly naturalDewCap=2;readonly pickups=new Pool<Pickup>(12,i=>({id:i,active:false,x:0,y:0,kind:'dew',healRatio:.25,natural:false}));readonly orbRemainder:{x:number;y:number;value:number}[]=[];
 beastWarning=false;beastSpawned=0;beastTideIndex=-1;readonly beastTideSpawned:number[]=[];readonly beastTideWarnings:boolean[]=[];private beastBatch=0;private beastClock=0;eliteWaveWarning=false;eliteWaveSpawned=false;eliteWaveDefeated=0;private cloneSpawnAt=Infinity;cloneTriggered=false;trapSlow=0;readonly trapNextAt:number[]=[];recoveryStarted=false;
 moonFoxCast:MoonFoxCast|null=null;readonly moonBlades:MoonBlade[]=[];private moonBladeId=0;
 moveX=0;moveY=0;facing=1;cast=0;castTargetX=0;castTargetY=0;hurt=0;invulnerable=0;burstUntil=0;burstBonus=0;attackBoost=0;hpBoost=0;shield=0;revived=false;extraHerbs=0;
  orbitClock=0;orbitHits=new Map<number,number>();skyboltClock=0;bookMarked=new Set<number>();private bossCharge:{id:number;fromX:number;fromY:number;toX:number;toY:number;elapsed:number;duration:number;damage:number;hit:boolean}|null=null;private queuedSwords:{at:number;x:number;y:number;angle:number;damage:number;pierce:number;trail:number;auxiliary:boolean;visualCount:number}[]=[];readonly combatCues:CombatCue[]=[];private cueAt:Record<CombatCue,number>={sword:-10,scholar:-10,warning:-10};
  enemies=new Pool<PathEnemy>(64,i=>({id:i,active:false,x:0,y:0,hp:0,maxHp:0,speed:0,attack:0,defense:0,root:'木',kind:'wolf',radius:18,cooldown:0,flash:0,death:0,bossSkill:0,bossCooldown:0,attackPulse:0,facing:1,slow:0,stun:0,knockX:0,knockY:0,eliteIndex:0,eliteRole:'melee',waveElite:false,bornAt:0,windup:0,windupTotal:0,recover:0,phasePause:0,phaseShown:false,poseAngle:0,pounceLeft:0,pounceQueued:false}));
  bullets=new Pool<PathBullet>(240,i=>({id:i,active:false,kind:'sword',x:0,y:0,vx:0,vy:0,ttl:0,age:0,damage:0,radius:9,pierce:1,hit:new Set(),distance:0,range:0,depth:0,homing:0,targetId:-1,trail:0,auxiliary:false,visualCount:1}));
  effects=new Pool<PathEffect>(180,i=>({id:i,active:false,kind:'',x:0,y:0,tx:0,ty:0,radius:0,ttl:0,total:0,damage:0,fired:false,repeats:0,interval:0,owner:0}));
  orbs=new Pool<Orb>(96,i=>({id:i,active:false,x:0,y:0,value:0,age:0,eliteReward:false}));
  floats=new Pool<FloatText>(32,i=>({id:i,active:false,x:0,y:0,text:'',ttl:0,heal:false}));
 constructor(snapshot:CombatSnapshot,carry:Carry[],id:number,random:()=>number=Math.random,dungeonId:DungeonId='qi_refining'){
  this.snapshot=Object.freeze(JSON.parse(JSON.stringify(snapshot)));this.artifact=artifactDefinition(snapshot.artifactId??'');this.artifactTier=snapshot.artifactQuality?qualityIndex(snapshot.artifactQuality):0;
  this.id=id;this.random=random;this.dungeonId=dungeonId;this.dungeon=DUNGEONS[dungeonId];this.carry=JSON.parse(JSON.stringify(carry));this.trapNextAt=this.dungeon.traps.map(()=>0);
  for(const c of this.carry){const q=PILL_QUALITIES.indexOf(c.quality);if(c.id==='ward'){this.hpBoost=[.1,.15,.2,.3][q];c.count--;}if(c.id==='war'){this.attackBoost=[.08,.12,.18,.25][q];c.count--;}}
  this.hp=this.maxHp;this.fx('arrival',this.x,this.y,110,1.1);
 }
 lv(id:string){return routeLevel(this.routeLevels,id);}
 get maxHp(){return Math.round(this.snapshot.maxHp*(1+this.hpBoost+health[this.lv('health')]));}
 get attack(){return this.snapshot.attack*(1+this.attackBoost+power[this.lv('power')]+(this.time<this.burstUntil?this.burstBonus:0));}
 get moveSpeed(){return this.snapshot.moveSpeed*(1+speed[this.lv('speed')])*(this.trapSlow>0?1-(this.dungeon.trap?.slowRatio??0):1);}
 get pickup(){return 82*(1+pickup[this.lv('pickup')]);}
 get artifactCooldown(){return Math.max(0,this.artifactReadyAt-this.time);}
 get artifactPassive(){return this.artifact?.passiveValues[this.artifactTier]??0;}
 get xpNeeded(){return 20+(this.level-1)*7;}
 get boss(){return this.enemies.items.find(e=>e.active&&e.kind==='boss'&&e.hp>0);}
 get activeBeastTide(){return dungeonBeastTides(this.dungeon).find(t=>this.time>=t.warningAt&&this.time<t.end);}
 get recoveryActive(){const rest=this.dungeon.recoveryWindow;return !!rest&&this.time>=rest.start&&this.time<rest.end;}
 get build(){return Object.keys(this.routeLevels).filter(id=>this.routeLevels[id]>0);}
 setMove(x:number,y:number){const m=Math.hypot(x,y);this.moveX=m>1?x/m:x;this.moveY=m>1?y/m:y;}
  fx(kind:string,x:number,y:number,radius:number,ttl:number,damage=0,tx=x,ty=y,repeats=0,interval=0,owner=0){if(COSMETIC_FX.has(kind)){let active=0;for(const f of this.effects.items)if(f.active&&COSMETIC_FX.has(f.kind)&&++active>=32)return;}const e=this.effects.take();if(e){Object.assign(e,{kind,x,y,radius,ttl,total:ttl,damage,tx,ty,fired:false,repeats,interval,owner});}return e;}
  number(value:number,x:number,y:number,heal=false){const f=this.floats.take();if(f)Object.assign(f,{x,y,text:(heal?'+':'−')+Math.round(value),ttl:.7,heal});}
  private cue(kind:CombatCue){const gap=kind==='warning'?1:.12;if(this.time-this.cueAt[kind]<gap)return;this.cueAt[kind]=this.time;if(this.combatCues.length<8)this.combatCues.push(kind);}
  private activeNormalCount(){let count=0;for(const e of this.enemies.items)if(e.active&&e.hp>0&&e.kind!=='elite'&&e.kind!=='boss'&&e.kind!=='clone'&&e.kind!=='minion')count++;return count;}
  private activeCombatCount(){let count=0;for(const e of this.enemies.items)if(e.active&&e.hp>0&&e.kind!=='minion')count++;return count;}
  private easeForElite(){let count=this.activeNormalCount();for(const e of [...this.enemies.items].filter(e=>e.active&&e.hp>0&&e.kind!=='elite'&&e.kind!=='boss'&&e.kind!=='minion').sort((a,b)=>dist(b,this)-dist(a,this)))if(count>18){e.hp=0;e.death=.2;count--;}}
 private activeSummonEnemies(){return this.enemies.items.filter(e=>e.active&&e.hp>0&&e.kind==='minion').length;}
 private dropDew(x:number,y:number,ratio:number,natural:boolean){const p=this.pickups.take();if(!p)return;x=clamp(x,60,2140);y=clamp(y,60,2140);for(const trap of this.dungeon.traps)if(Math.hypot(x-trap.x,y-trap.y)<trap.radius+45){const a=Math.atan2(y-trap.y,x-trap.x),r=trap.radius+65;x=clamp(trap.x+Math.cos(a)*r,60,2140);y=clamp(trap.y+Math.sin(a)*r,60,2140);}Object.assign(p,{x,y,healRatio:ratio,natural});}
  private tryNaturalDew(){if(this.pickups.items.filter(p=>p.active&&p.natural).length>=this.naturalDewCap)return;const points=[[380,420],[1820,420],[1820,1780],[380,1780],[1100,400],[1100,1800]] as const,start=Math.floor(this.random()*points.length),boss=this.boss;for(let tries=0;tries<points.length;tries++){const [px,py]=points[(start+tries)%points.length];if(Math.hypot(px-this.x,py-this.y)<125||boss&&Math.hypot(px-boss.x,py-boss.y)<150||this.pickups.items.some(p=>p.active&&Math.hypot(px-p.x,py-p.y)<100))continue;this.dropDew(px,py,.25,true);return;}}
  spawn(kind:PathEnemy['kind'],angle=this.random()*Math.PI*2){if(kind==='minion'){if(this.activeSummonEnemies()>=6)return;}else if(kind!=='boss'&&kind!=='clone'&&kind!=='elite'&&(this.activeNormalCount()>=40||this.dungeonId!=='qi_refining'&&this.activeCombatCount()>=40))return;const e=this.enemies.take();if(!e)return;const scale=1+this.time/360,base=kind==='boss'||kind==='clone'?1800:kind==='elite'?650:kind==='bear'?220:kind==='rat'?28:kind==='minion'?95:60;const attackBase=500*this.dungeon.realmAtkMultiplier,attack=attackBase*(kind==='boss'||kind==='clone'?.19:kind==='elite'?.105:kind==='minion'?.025:kind==='bear'?.027:kind==='archer'?.022:.018);let x=clamp(this.x+Math.cos(angle)*470,40,2160),y=clamp(this.y+Math.sin(angle)*470,40,2160);if(kind==='boss')for(let i=0;i<8&&this.dungeon.traps.some(t=>Math.hypot(t.x-x,t.y-y)<t.radius+90);i++){angle+=Math.PI/4;x=clamp(this.x+Math.cos(angle)*470,40,2160);y=clamp(this.y+Math.sin(angle)*470,40,2160);}const hp=base*(kind==='boss'||kind==='clone'?1:scale)*this.dungeon.realmHpMultiplier;Object.assign(e,{x,y,kind,hp,maxHp:hp,speed:kind==='boss'?62:kind==='clone'?75:kind==='rat'?108:kind==='minion'?96:kind==='bear'?42:kind==='archer'?68:70,attack,defense:kind==='boss'||kind==='clone'?45:kind==='bear'?25:5+this.time/80,root:(['木','水','金','火','土'] as const)[Math.floor(this.random()*5)],radius:kind==='boss'?48:kind==='clone'?43:kind==='elite'?30:kind==='minion'?16:kind==='bear'?26:18,cooldown:2,flash:0,death:0,bossSkill:0,bossCooldown:2,attackPulse:0,facing:1,slow:0,stun:0,knockX:0,knockY:0,eliteIndex:kind==='elite'?this.eliteCount:0,eliteRole:'melee',waveElite:false,bornAt:this.time,windup:0,windupTotal:0,recover:0,phasePause:0,phaseShown:false,poseAngle:0,pounceLeft:0,pounceQueued:false});if(kind==='boss'){if(this.dungeonId==='nascent_soul'){e.x=clamp(e.x,240,1960);e.y=clamp(e.y,240,1960);e.speed=82;}this.fx('boss-arrival',e.x,e.y,180,1.1);}return e;}
 nearest(x=this.x,y=this.y,limit=800,skip?:Set<number>){let out:PathEnemy|undefined,best=limit;for(const e of this.enemies.items)if(e.active&&e.hp>0&&!skip?.has(e.id)){const d=Math.hypot(x-e.x,y-e.y);if(d<best){out=e;best=d;}}return out;}
  private kill(e:PathEnemy){e.death=.3;this.fx('death',e.x,e.y,e.radius,.3);if(e.kind==='clone'){this.fx('clone-dissolve',e.x,e.y,75,.4);return;}this.kills++;if(e.waveElite){this.eliteWaveDefeated++;if(this.eliteWaveDefeated===2){const o=this.orbs.take(),value=this.xpNeeded*.9;if(o)Object.assign(o,{x:e.x,y:e.y,value,age:0,eliteReward:true});else this.orbRemainder.push({x:e.x,y:e.y,value});this.dropDew(e.x,e.y,.3,false);this.extraHerbs+=8;this.fx('elite-reward',e.x,e.y,140,1);this.uiRevision++;}return;}const value=e.kind==='elite'?this.xpNeeded*(e.eliteIndex===1?.35:.45):e.kind==='boss'?100:e.kind==='bear'?20:e.kind==='archer'?5:1;if(e.kind==='elite'){const o=this.orbs.take();if(o)Object.assign(o,{x:e.x,y:e.y,value,age:0,eliteReward:true});else this.orbRemainder.push({x:e.x,y:e.y,value});this.extraHerbs+=8;this.dropDew(e.x,e.y,e.eliteIndex===1?.25:.30,false);this.elitePauseUntil=this.time;this.fx('elite-reward',e.x,e.y,105,.9);}else if(e.kind!=='boss'){const base=e.kind==='bear'?20:e.kind==='archer'?5:1,orbValue=base;let merged=false;for(const o of this.orbs.items)if(o.active&&!o.eliteReward&&Math.hypot(o.x-e.x,o.y-e.y)<125){o.value+=orbValue;o.age=0;merged=true;break;}if(!merged){const active=this.orbs.items.filter(o=>o.active).length;if(active>=36){const o=this.orbs.items.find(o=>o.active&&!o.eliteReward);if(o){o.value+=orbValue;o.age=0;merged=true;}}if(!merged){const o=this.orbs.take();if(o)Object.assign(o,{x:e.x,y:e.y,value:orbValue,age:0,eliteReward:false});else this.orbRemainder.push({x:e.x,y:e.y,value:orbValue});}}}else{const o=this.orbs.take();if(o)Object.assign(o,{x:e.x,y:e.y,value,age:0,eliteReward:false});else this.orbRemainder.push({x:e.x,y:e.y,value});}
  if(e.kind==='boss'){this.cancelMoonFoxCast();for(const clone of this.enemies.items)if(clone.active&&clone.kind==='clone'){clone.hp=0;clone.active=false;this.fx('clone-dissolve',clone.x,clone.y,75,.4);}this.status='win';this.resultAt=Date.now();this.uiRevision++;}
 }
 damage(e:PathEnemy,base:number,kind:'sword'|'scholar',sourceX=this.x,sourceY=this.y){if(e.hp<=0)return false;let passive=1;if(kind==='sword'&&this.artifact?.id==='sword_qingming_sword_box')passive+=this.artifactPassive;if(e.kind==='boss'||e.kind==='elite'||e.kind==='clone')if(this.artifact?.id==='sword_zhaxian_token')passive+=this.artifactPassive;if(kind==='scholar'&&this.artifact?.id==='scholar_shanhe_scroll'&&this.artifactTier>=4&&this.effects.items.some(f=>f.active&&f.kind==='artifact-field'&&dist(e,f)<f.radius))passive*=1.15;const value=Math.max(1,Math.round(base*100/(100+e.defense)*(.95+this.random()*.1)*passive));e.hp-=value;e.flash=.16;e.knockX+=(e.x-sourceX)/Math.max(1,dist(e,{x:sourceX,y:sourceY}))*Math.min(60,value*.3);e.knockY+=(e.y-sourceY)/Math.max(1,dist(e,{x:sourceX,y:sourceY}))*Math.min(60,value*.3);this.number(value,e.x,e.y-20);this.fx(kind==='scholar'?'ink-hit':'sword-hit',e.x,e.y,Math.max(19,e.radius*.8),kind==='sword'?.11:.26);if(e.kind==='boss'){this.uiRevision++;if(!e.phaseShown&&e.hp>0&&e.hp<=e.maxHp*this.dungeon.bossClones.triggerHpRatio){e.phaseShown=true;e.phasePause=.65;e.windup=0;e.bossCooldown=Math.max(e.bossCooldown,this.dungeon.bossClones.enabled?1.6:.65);this.fx(this.dungeonId==='nascent_soul'?'moon-phase':'boss-phase',e.x,e.y,190,.72);if(this.dungeonId==='nascent_soul'){this.cancelMoonFoxCast();e.phasePause=.9;e.bossCooldown=1.2;}this.cue('warning');if(this.dungeon.bossClones.enabled&&!this.cloneTriggered){this.cloneTriggered=true;this.cloneSpawnAt=this.time+.6;this.bossCharge=null;for(const fx of this.effects.items)if(fx.active&&(fx.kind==='charge-warning'||fx.kind==='rock-warning'))fx.active=false;}}}else if((e.kind==='elite'||e.kind==='clone')&&e.hp>0)this.fx('elite-hit',e.x,e.y,e.radius*1.5,.16);if(e.hp<=0){this.kill(e);return true;}return false;}
 heal(value:number){const actual=Math.min(value,this.maxHp-this.hp);if(actual<=0)return;this.hp+=actual;this.number(actual,this.x,this.y-30,true);this.fx('heal',this.x,this.y,65,.5);this.uiRevision++;}
 hurtPlayer(amount:number,melee=true){if(this.invulnerable>0||this.status!=='playing')return;const reduction=this.snapshot.damageTaken;
  const d=Math.max(1,Math.round(amount*100/(100+this.snapshot.defense)*reduction));
  if(this.shield>0){const used=Math.min(this.shield,d);this.shield-=used;if(used>=d){this.fx('shield-hit',this.x,this.y,55,.3);this.invulnerable=.3;return;}this.hp-=d-used;}else this.hp-=d;
  this.number(d,this.x,this.y-38);this.hurt=.2;this.shake=.16;this.invulnerable=.3;this.uiRevision++;
  if(this.hp<=0){const c=this.carry.find(c=>c.id==='revive'&&c.count>0);if(c&&!this.revived){c.count--;this.revived=true;this.hp=Math.round(this.maxHp*[.15,.2,.25,.35][PILL_QUALITIES.indexOf(c.quality)]);this.invulnerable=1;this.fx('heal',this.x,this.y,95,1);}else{this.hp=0;this.status='lose';this.resultAt=Date.now();this.uiRevision++;}}
 }
 usePill(index:number){if(this.status!=='playing'||this.paused||this.choices.length)return false;const c=this.carry[index];if(!c||c.count<1)return false;const q=PILL_QUALITIES.indexOf(c.quality);if(c.id==='heal'){this.heal(this.maxHp*[.2,.25,.3,.4][q]);}else if(c.id==='burst'){this.burstBonus=[.15,.2,.3,.4][q];this.burstUntil=this.time+15;this.fx('burst',this.x,this.y,100,.8);}else return false;c.count--;this.uiRevision++;return true;}
 useArtifact(){const a=this.artifact,q=this.artifactTier;if(!a||this.status!=='playing'||this.paused||this.choices.length||this.artifactCooldown>0||this.bossIntro>0)return false;
  const living=this.enemies.items.filter(e=>e.active&&e.hp>0);if(!living.length)return false;
  this.artifactReadyAt=this.time+a.cooldown[q];this.artifactCast=this.time;this.cast=.6;this.uiRevision++;
  if(a.id==='sword_qingming_sword_box'){const n=[8,10,12,16,20,26][q],target=q>=4?(living.find(e=>e.kind==='elite'||e.kind==='boss')??this.nearest(this.x,this.y,950)??living[0]):this.nearest(this.x,this.y,950)??living[0];for(let i=0;i<n;i++){const angle=Math.atan2(target.y-this.y,target.x-this.x)+(i-(n-1)/2)*.11;this.bullet('sword',this.x,this.y,angle,this.snapshot.attack*a.power[q],{range:850,ttl:2.8,pierce:q===5?999:q>=3?3:q>=2?2:1,homing:1,targetId:q>=4?target.id:-1,depth:-1});}this.fx('artifact-sword-array',this.x,this.y,145,.7);if(q===5)this.fx('artifact-sword-array',target.x,target.y,185,.8,this.snapshot.attack*3);}
  else if(a.id==='sword_zhaxian_token'){living.sort((x,y)=>(y.kind==='boss'?2:y.kind==='elite'?1:0)-(x.kind==='boss'?2:x.kind==='elite'?1:0)||y.hp-x.hp);const target=living[0],boss=target.kind==='boss'?q===5?1.3:q>=4?1.15:1:1;this.damage(target,this.snapshot.attack*a.power[q]*boss,'sword');this.fx('artifact-zhaxian',target.x,target.y,125,.85);if(q===5)this.areaDamage(target.x,target.y,110,this.snapshot.attack*1.8,'sword');}
  else if(a.id==='scholar_shanhe_scroll'){const target=this.densest()??living[0],radius=(125+q*22)*(1+this.artifactPassive);this.fx('artifact-field',target.x,target.y,radius,[4,4,5,5,6,7][q],this.snapshot.attack*a.power[q],target.x,target.y,0,1,q);this.fx('artifact-field-open',target.x,target.y,radius,.8);}
  else if(a.id==='scholar_heavenly_book'){this.bookMarked.clear();const n=[3,4,5,6,7,8][q];for(let i=0;i<n;i++){const target=living[i%living.length],x=target.x+(this.random()-.5)*65,y=target.y+(this.random()-.5)*65;this.fx('artifact-seal',x,y,70+q*7,.3+i*.18,this.snapshot.attack*a.power[q],x,y,0,0,i);}this.fx('artifact-book',this.x,this.y,95,.7);}
  return true;
 }
 nearby(radius:number){let n=0;for(const e of this.enemies.items)if(e.active&&e.hp>0&&dist(e,this)<radius)n++;return n;}
  private bullet(kind:PathBullet['kind'],x:number,y:number,a:number,damage:number,options:Partial<PathBullet>={}){const b=this.bullets.take();if(!b)return;Object.assign(b,{kind,x,y,vx:Math.cos(a)*(kind==='arrow'?245:480),vy:Math.sin(a)*(kind==='arrow'?245:480),ttl:kind==='arrow'?3:2.3,age:0,damage,radius:kind==='arrow'?8:kind==='split'?7:10,pierce:1,distance:0,range:kind==='arrow'?700:530,depth:0,homing:0,targetId:-1,trail:0,auxiliary:kind==='split',visualCount:1,...options});b.hit.clear();return b;}
  private swordAttack(){const target=this.nearest(this.x,this.y,560);if(!target)return;this.cue('sword');const countLv=this.lv('sword-count'),count=[1,2,3,4,6,8,11][countLv]+traitModifiers(this.snapshot.traitId).startingSwordCountBonus+(this.artifact?.id==='sword_qingming_sword_box'&&this.artifactTier===5?1:0),dirLv=this.lv('sword-direction'),directions=[1,2,3,4,4,6,8][dirLv],pierceLv=this.lv('sword-pierce'),pierce=[1,2,3,5,5,7,999][pierceLv],a0=Math.atan2(target.y-this.y,target.x-this.x);
  this.cast=.38;this.castTargetX=target.x;this.castTargetY=target.y;this.facing=target.x<this.x?-1:1;this.fx(countLv>=6&&this.attackNumber%5===4?'sword-array':'sword-cast',this.x,this.y,countLv>=6?135:75,.42);this.attackNumber++;
  const volley=countLv>=6&&this.attackNumber%5===0?2:1;
   const groupSize=count>=8?3:count>=5?2:1;
   for(let v=0;v<volley;v++)for(let d=0;d<directions;d++)for(let i=0;i<count;i+=groupSize){
     const visualCount=Math.min(groupSize,count-i),center=i+(visualCount-1)/2,dir=directions===1?a0+(center-(count-1)/2)*.075:a0+d*Math.PI*2/directions+(center-(count-1)/2)*.045;
     const side=(center-(count-1)/2)*11;
     const shot={at:this.time+.1+v*.35+d*.022,x:this.x-Math.cos(dir)*36-Math.sin(dir)*side,y:this.y-Math.sin(dir)*36+Math.cos(dir)*side,angle:dir,damage:this.attack*(1+(countLv>=5?.1:0))*(v?.7:1)*visualCount,pierce,trail:pierceLv>=6?2:1,auxiliary:i>0,visualCount};
     this.queuedSwords.push(shot);
   }
 }
 private densest(){let best:PathEnemy|undefined,score=-1;for(const e of this.enemies.items)if(e.active&&e.hp>0&&dist(e,this)<500){let n=0;for(const f of this.enemies.items)if(f.active&&f.hp>0&&Math.abs(f.x-e.x)<120&&Math.abs(f.y-e.y)<120&&dist(f,e)<120)n++;if(n>score){best=e;score=n;}}return best;}
  private scholarAttack(){const target=this.densest();if(!target)return;this.cue('scholar');const multi=this.lv('scholar-multicast'),radius=96*traitModifiers(this.snapshot.traitId).scholarAreaMultiplier*(this.artifact?.id==='scholar_shanhe_scroll'?1+this.artifactPassive:1)*[1,1.15,1.3,1.48,1.7,1.9,2.45][this.lv('scholar-range')];this.cast=.6;this.castTargetX=target.x;this.castTargetY=target.y;this.fx('scholar-writing',this.x,this.y,95,.55,0,target.x,target.y);
  let count=1;const chance=[0,.15,.28,.35,.48,.56,1][multi];if(this.random()<chance)count++;if(multi>=5&&this.random()<(multi===6?.38:.16))count++;
  const echo=this.lv('scholar-echo'),repeats=echo>=6?4:echo>=5?3:echo>=3?2:echo?1:0;
  for(let i=0;i<count;i++)this.fx('scholar-seal',target.x+(i===0?0:i%2?radius*.55:-radius*.48),target.y+(i===0?0:i>1?radius*.34:-radius*.28),radius,.42+i*.19,this.attack*(i===0?2:multi>=3?1.6:1.3),0,0,repeats,1,i);
 }
  private professionAttack(){switch(this.snapshot.path){case '剑修':this.swordAttack();break;case '儒修':this.scholarAttack();break;}}
 private interval(){const base=this.snapshot.path==='剑修'?1.2:2.5,scholar=this.artifact?.id==='scholar_heavenly_book'?this.artifactPassive:this.artifact?.id==='scholar_shanhe_scroll'&&this.artifactTier>=4?(this.artifactTier===5?.08:.05):0;return Math.max(.28,base*(1-scholar-cooldown[this.lv('cooldown')]));}
 private upgrade(){this.choices=rollUpgradeChoices(this.snapshot.path,this.routeLevels,this.random);if(!this.choices.length){this.heal(this.maxHp*.2);return;}this.upgradeAt=Date.now();this.setMove(0,0);this.uiRevision++;}
 choose(index:number){const c=this.choices[index];if(!c||this.routeLevels[c.routeId]!==undefined&&this.routeLevels[c.routeId]!==c.level-1)return false;const old=this.maxHp;this.routeLevels[c.routeId]=c.level;this.hp+=this.maxHp-old;if(c.routeId==='health'&&c.level===6)this.heal(this.maxHp*.25);this.choices=[];this.fx('level',this.x,this.y,100,.75);this.uiRevision++;return true;}
  private retireSword(b:PathBullet){if(b.active&&b.kind==='sword'&&!b.auxiliary)this.fx('sword-trail',b.x,b.y,0,.14,0,b.vx,b.vy,0,0,b.trail);b.active=false;}
  private updateSwordBullets(dt:number){for(const b of this.bullets.items)if(b.active){b.ttl-=dt;b.age+=dt;b.distance+=Math.hypot(b.vx,b.vy)*dt;if(b.kind==='arrow'){b.x+=b.vx*dt;b.y+=b.vy*dt;if(dist(b,this)<b.radius+18){this.hurtPlayer(b.damage,false);b.active=false;}if(b.ttl<=0)b.active=false;continue;}
    if(b.distance>=b.range||b.ttl<=0){this.retireSword(b);continue;}
    if(b.homing>0&&(b.kind!=='split'||b.age>=.15)){const t=(b.targetId>=0?this.enemies.items.find(e=>e.id===b.targetId&&e.active&&e.hp>0):undefined)??this.nearest(b.x,b.y,b.kind==='split'?200:400);if(t){const a=Math.atan2(t.y-b.y,t.x-b.x);b.vx=b.vx*.85+Math.cos(a)*470*.15;b.vy=b.vy*.85+Math.sin(a)*470*.15;}}
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    for(const e of this.enemies.items)if(e.active&&e.hp>0&&!b.hit.has(e.id)&&dist(b,e)<e.radius+b.radius){b.hit.add(e.id);const killed=this.damage(e,b.damage,'sword',b.x,b.y);if(b.hit.size>1)this.fx('sword-pierce-hit',e.x,e.y,Math.max(18,e.radius*.8),.11);if(killed&&b.depth>=0&&this.lv('sword-split')>0&&b.depth<Math.min(2,this.lv('sword-split')>=5?2:1)){const n=this.lv('sword-split')>=6?5:this.lv('sword-split')>=2?3:2;for(let j=0;j<n;j++)this.bullet('split',e.x,e.y,j*Math.PI*2/n,b.damage*(this.lv('sword-split')>=4?.72:.45),{range:240,depth:b.depth+1,homing:this.lv('sword-split')>=3?1:0});this.fx('sword-split',e.x,e.y,55,.16);}if(!(b.depth===-1&&this.artifactTier===5&&e.kind!=='elite'&&e.kind!=='boss')&&--b.pierce<=0){this.retireSword(b);break;}if(b.depth>=0){if(this.lv('sword-pierce')<4)b.damage*=.85;else if(this.lv('sword-pierce')>=5)b.damage*=1.06;}}
  }}
  private updateOrbit(dt:number){const lv=this.lv('sword-orbit');if(this.snapshot.path!=='剑修'||!lv)return;const count=[0,1,2,2,3,3,5][lv],radius=lv>=4?115:83;this.orbitClock+=dt*(lv>=3?3.8:2.5);for(let ring=0;ring<(lv>=6?2:1);ring++)for(let i=0;i<count;i++){const a=(ring?-this.orbitClock:this.orbitClock)+i*Math.PI*2/count,x=this.x+Math.cos(a)*(ring?radius*.6:radius),y=this.y+Math.sin(a)*(ring?radius*.6:radius);for(const e of this.enemies.items)if(e.active&&e.hp>0&&dist(e,{x,y})<e.radius+16&&this.time>(this.orbitHits.get(e.id)??0)){this.damage(e,this.attack*(lv>=6?1.25:.65),'sword',x,y);this.orbitHits.set(e.id,this.time+.4);if(lv>=5)this.shield=Math.max(this.shield,this.maxHp*.04);this.fx('orbit-slash',x,y,42,.22);}}if(lv>=6&&Math.floor(this.time*2)!==Math.floor((this.time-dt)*2))this.fx('orbit-wave',this.x,this.y,155,.36,this.attack*.45);}
 private areaDamage(x:number,y:number,radius:number,damage:number,kind:'sword'|'scholar'){const hit:PathEnemy[]=[];for(const e of this.enemies.items)if(e.active&&e.hp>0&&Math.hypot(e.x-x,e.y-y)<radius+e.radius){this.damage(e,damage,kind,x,y);hit.push(e);}return hit;}
  private updateEffects(dt:number){for(const e of this.effects.items)if(e.active){e.ttl-=dt;if(e.kind==='artifact-field'&&e.ttl>0&&Math.floor(this.time)!==Math.floor(this.time-dt)){const hit=this.areaDamage(e.x,e.y,e.radius,e.damage,'scholar');if(this.artifactTier>=2)for(const m of hit)m.slow=Math.max(m.slow,1);if(this.artifactTier===5&&Math.floor(this.time)%2===0){const target=hit.find(m=>m.hp>0);if(target)this.fx('artifact-seal',target.x,target.y,80,.25,this.snapshot.attack*.8,target.x,target.y,0,0,0);}}if(e.kind==='ink-pool'&&e.ttl>0&&Math.floor(this.time*2)!==Math.floor((this.time-dt)*2)){const ink=this.lv('scholar-ink'),overlap=ink>=5?this.effects.items.filter(f=>f.active&&f.kind==='ink-pool'&&dist(f,e)<e.radius).length:1;this.areaDamage(e.x,e.y,e.radius,e.damage*(1+Math.max(0,overlap-1)*.2),'scholar');if(ink>=4&&Math.floor(this.time)!==Math.floor(this.time-dt)){const radius=ink>=6?e.radius*.85:e.radius*.45;this.fx('scholar-lotus',e.x,e.y,radius,.45);this.areaDamage(e.x,e.y,radius,e.damage*(ink>=6?3:1.5),'scholar');}}if(e.ttl>0)continue;
   if(e.kind==='artifact-seal'){const hit=this.areaDamage(e.x,e.y,e.radius,e.damage,'scholar');this.fx('scholar-burst',e.x,e.y,e.radius,.48);if(this.artifact?.id==='scholar_heavenly_book'){for(const m of hit)this.bookMarked.add(m.id);if(this.artifactTier>=2&&e.owner>=[3,4,5,6,7,8][this.artifactTier]-(this.artifactTier>=4?2:1))this.fx('artifact-echo',e.x,e.y,e.radius*.85,.35,e.damage*.45);if(this.artifactTier===5&&e.owner===[3,4,5,6,7,8][this.artifactTier]-1){for(const m of this.enemies.items)if(m.active&&m.hp>0&&this.bookMarked.has(m.id))this.damage(m,e.damage*.55,'scholar',e.x,e.y);this.fx('artifact-echo',e.x,e.y,145,.55,e.damage*.7);}}}
   if(e.kind==='artifact-echo'||e.kind==='artifact-sword-array'&&e.damage)this.areaDamage(e.x,e.y,e.radius,e.damage,e.kind==='artifact-sword-array'?'sword':'scholar');
    if(e.kind==='scholar-seal'||e.kind==='scholar-echo'){const lv=this.lv('scholar-control'),hit=this.areaDamage(e.x,e.y,e.radius,e.damage,'scholar');this.fx('scholar-burst',e.x,e.y,e.radius,.55);let marks=0;for(const m of hit){if(lv){m.slow=Math.max(m.slow,.6+lv*.2);if(lv>=6&&m.kind!=='boss'||lv>=3&&this.random()<.16+lv*.04)m.stun=Math.max(m.stun,m.kind==='boss'?.25:lv>=6?1.2:.8);if(lv>=5&&m.hp>0)this.damage(m,e.damage*.18,'scholar',e.x,e.y);if(marks++<12)this.fx('scholar-control',m.x,m.y,Math.max(30,m.radius*2),.55,0,m.x,m.y,0,0,m.stun>0?lv>=5?5:3:1);}}
    if(this.lv('scholar-chain')){const used=new Set(hit.map(m=>m.id)),count=[0,1,2,4,4,6,10][this.lv('scholar-chain')];let from=hit[0];for(let i=0;i<count&&from;i++){const to=this.nearest(from.x,from.y,210,used);if(!to)break;used.add(to.id);this.fx('scholar-chain',from.x,from.y,10,.28,0,to.x,to.y);this.damage(to,e.damage*(this.lv('scholar-chain')>=4?.55:.4),'scholar',from.x,from.y);if(this.lv('scholar-chain')>=5&&this.random()<.33){this.fx('scholar-lightning-burst',to.x,to.y,58,.28);this.areaDamage(to.x,to.y,58,e.damage*.22,'scholar');}from=to;}}
    if(this.lv('scholar-ink'))this.fx('ink-pool',e.x,e.y,e.radius*(this.lv('scholar-ink')>=3?1:.65),2+this.lv('scholar-ink')*.6,e.damage*.12);
    if(e.repeats>0)this.fx('scholar-echo',e.x+16,e.y+12,e.radius*(this.lv('scholar-echo')>=4?.95:.65),e.interval||1,e.damage*.55,0,0,e.repeats-1,e.interval,e.owner);
   }
   if(e.kind==='orbit-wave'||e.kind==='scholar-skybolt')this.areaDamage(e.x,e.y,e.radius,e.damage,e.kind==='orbit-wave'?'sword':'scholar');
    if(e.kind==='archer-warning')this.bullet('arrow',e.x,e.y,Math.atan2(e.ty-e.y,e.tx-e.x),e.damage);
    if(e.kind==='rock-warning'){this.fx('rock-impact',e.x,e.y,e.radius,.4);if(dist(e,this)<e.radius)this.hurtPlayer(e.damage,false);}
   if(e.kind==='charge-warning'){const b=this.boss;if(b)this.bossCharge={id:b.id,fromX:b.x,fromY:b.y,toX:e.tx,toY:e.ty,elapsed:0,duration:.32,damage:e.damage,hit:false};this.fx('charge',e.x,e.y,72,.4,0,e.tx,e.ty);}e.active=false;
  }}
  private cancelMoonFoxCast(){this.moonFoxCast=null;this.moonBlades.length=0;}
  private moonBlade(kind:MoonBlade['kind'],cast:MoonFoxCast,side:number,delay=0){
    const angle=kind==='orbit'?cast.startAngle+side*Math.PI/2:cast.startAngle+side*.22;
    const radius=kind==='orbit'?MOON_FOX.orbitRadius:42;
    const blade:MoonBlade={active:true,id:this.moonBladeId++,kind,x:cast.x+Math.cos(angle)*radius,y:cast.y+Math.sin(angle)*radius,angle,radius:kind==='orbit'?MOON_FOX.orbitBladeRadius:MOON_FOX.boomerangRadius,phase:cast.phase,telegraph:true,returning:false,originX:cast.x,originY:cast.y,aimAngle:angle,side,age:0,delay,range:MOON_FOX.boomerangRange,flightDuration:MOON_FOX.boomerangFlight,nextHitAt:0};
    this.moonBlades.push(blade);
  }
  private beginMoonFoxCast(boss:PathEnemy){
    const kind=(['boomerang','sweep','orbit'] as const)[boss.bossSkill%3],phase=boss.phaseShown?2:1,angle=Math.atan2(this.y-boss.y,this.x-boss.x);
    const telegraph=kind==='boomerang'?MOON_FOX.boomerangTell:kind==='sweep'?MOON_FOX.sweepTell:MOON_FOX.orbitTell;
    const orbitArc=MOON_FOX.orbitArc+(phase===2?Math.PI/6:0),orbitSpeed=MOON_FOX.orbitArc/MOON_FOX.orbitDuration*(phase===2?1.15:1);
    const duration=telegraph+(kind==='boomerang'?MOON_FOX.boomerangFlight+(phase===2?MOON_FOX.thirdBladeDelay:0):kind==='sweep'?MOON_FOX.sweepFlash+(phase===2?MOON_FOX.sweepGap:0):orbitArc/orbitSpeed);
    const cast:MoonFoxCast={kind,x:boss.x,y:boss.y,angle,radius:kind==='boomerang'?MOON_FOX.boomerangRange:kind==='sweep'?MOON_FOX.sweepRadius:MOON_FOX.orbitRadius,arc:kind==='sweep'?MOON_FOX.sweepArc:kind==='orbit'?orbitArc:0,elapsed:0,telegraph,duration,phase,sweepIndex:0,startAngle:angle};
    this.cancelMoonFoxCast();this.moonFoxCast=cast;boss.bossSkill++;boss.windup=0;boss.poseAngle=angle;
    if(kind==='orbit')for(let i=0;i<4;i++)this.moonBlade('orbit',cast,i);
    if(kind==='boomerang'){this.moonBlade('boomerang',cast,-1);this.moonBlade('boomerang',cast,1);if(phase===2)this.moonBlade('boomerang',cast,0,MOON_FOX.thirdBladeDelay);}
    this.cue('warning');this.uiRevision++;
  }
  private moonHit(damage:number,fromX:number,fromY:number){
    if(this.invulnerable>0||this.status!=='playing')return;
    this.hurtPlayer(damage,false);
    const d=Math.hypot(this.x-fromX,this.y-fromY),dx=d>1?(this.x-fromX)/d:1,dy=d>1?(this.y-fromY)/d:0;
    this.x=clamp(this.x+dx*22,30,2170);this.y=clamp(this.y+dy*22,30,2170);
  }
  private stepMoonFox(boss:PathEnemy,dt:number){
    if(boss.phasePause>0){boss.phasePause=Math.max(0,boss.phasePause-dt);return;}
    if(this.time-boss.bornAt<.8)return;
    const cast=this.moonFoxCast;
    if(cast){
      const previous=cast.elapsed;cast.elapsed=Math.min(cast.duration,cast.elapsed+dt);
      if(cast.kind==='sweep'){
        const count=cast.phase===2?2:1;
        for(let i=0;i<count;i++){const at=cast.telegraph+i*MOON_FOX.sweepGap;if(previous<at&&cast.elapsed>=at){cast.sweepIndex=i+1;boss.attackPulse=MOON_FOX.sweepFlash;if(inMoonSweep(this.x,this.y,cast))this.moonHit(boss.attack*.8,cast.x,cast.y);}}
      }else{
        const activeTime=Math.max(0,cast.elapsed-cast.telegraph),orbitProgress=activeTime/(cast.duration-cast.telegraph);
        if(cast.kind==='orbit')cast.angle=cast.startAngle+cast.arc*orbitProgress;
        for(const blade of this.moonBlades){
          if(!blade.active)continue;
          const ox=blade.x,oy=blade.y;blade.age=cast.elapsed;blade.telegraph=cast.elapsed<cast.telegraph+blade.delay;
          if(blade.kind==='orbit'){
            const angle=cast.angle+blade.side*Math.PI/2;blade.x=cast.x+Math.cos(angle)*cast.radius;blade.y=cast.y+Math.sin(angle)*cast.radius;blade.angle=angle+Math.PI/2;
          }else{
            const flight=Math.max(0,cast.elapsed-cast.telegraph-blade.delay),p=Math.min(1,flight/blade.flightDuration),travel=p<=.5?p*2:(1-p)*2;
            const distance=42+travel*blade.range,bend=Math.sin(Math.PI*travel)*blade.side*64;
            blade.x=blade.originX+Math.cos(blade.aimAngle)*distance-Math.sin(blade.aimAngle)*bend;blade.y=blade.originY+Math.sin(blade.aimAngle)*distance+Math.cos(blade.aimAngle)*bend;
            blade.returning=p>.5;blade.angle=blade.aimAngle+(blade.returning?Math.PI:0);
            if(flight>=blade.flightDuration){blade.active=false;continue;}
          }
          if(!blade.telegraph&&this.time>=blade.nextHitAt&&moonSegmentDistance(this.x,this.y,ox,oy,blade.x,blade.y)<blade.radius+MOON_FOX.playerRadius){blade.nextHitAt=this.time+MOON_FOX.bladeHitCooldown;this.moonHit(boss.attack*(blade.kind==='orbit'?.6:.7),blade.x,blade.y);}
        }
      }
      if(cast.elapsed>=cast.duration){this.cancelMoonFoxCast();boss.bossCooldown=cast.kind==='sweep'?2.5:2;this.uiRevision++;}
      return;
    }
    if(boss.stun>0)return;
    const d=dist(boss,this),dx=(this.x-boss.x)/Math.max(1,d),dy=(this.y-boss.y)/Math.max(1,d);
    // The fox deliberately closes before its next tail sweep, leaving readable movement windows.
    const nextSweep=boss.bossSkill%3===1,preferred=nextSweep?120:245;
    if(d>preferred){const v=boss.speed*(boss.slow>0?.48:1);boss.x=clamp(boss.x+dx*v*dt,240,1960);boss.y=clamp(boss.y+dy*v*dt,240,1960);}
    if(boss.bossCooldown<=0)this.beginMoonFoxCast(boss);
  }
  private enemyStep(dt:number){
    for(const e of this.enemies.items)if(e.active){
      if(e.hp<=0){e.death-=dt;if(e.death<=0)e.active=false;continue;}
      e.flash=Math.max(0,e.flash-dt);e.attackPulse=Math.max(0,e.attackPulse-dt);
      e.slow=Math.max(0,e.slow-dt);e.stun=Math.max(0,e.stun-dt);
      e.cooldown-=dt;e.bossCooldown-=dt;
      const d=dist(e,this),dx=(this.x-e.x)/Math.max(1,d),dy=(this.y-e.y)/Math.max(1,d);
      if(this.bossSpawned&&e.kind!=='elite'&&e.kind!=='boss'&&e.kind!=='clone'&&e.kind!=='minion'&&d>700&&e.id%10===Math.floor(this.time*3)%10){e.hp=0;e.death=.2;continue;}
      if(Math.abs(dx)>.08)e.facing=dx>0?-1:1;
      if(this.dungeonId==='nascent_soul'&&e.kind==='boss'){e.knockX=e.knockY=0;this.stepMoonFox(e,dt);continue;}
      e.x+=e.knockX*dt;e.y+=e.knockY*dt;e.knockX*=.75;e.knockY*=.75;
      if(e.kind==='boss'){
        if(e.phasePause>0){e.phasePause=Math.max(0,e.phasePause-dt);continue;}
        const charge=this.bossCharge;
        if(charge?.id===e.id){charge.elapsed=Math.min(charge.duration,charge.elapsed+dt);const t=charge.elapsed/charge.duration;
          const oldX=e.x,oldY=e.y;e.x=charge.fromX+(charge.toX-charge.fromX)*(t*t*(3-2*t));e.y=charge.fromY+(charge.toY-charge.fromY)*(t*t*(3-2*t));
          if(!charge.hit){const dx=e.x-oldX,dy=e.y-oldY,along=clamp(((this.x-oldX)*dx+(this.y-oldY)*dy)/(dx*dx+dy*dy||1),0,1);if(Math.hypot(this.x-oldX-dx*along,this.y-oldY-dy*along)<55){this.hurtPlayer(charge.damage,false);charge.hit=true;}}
          if(t>=1){this.bossCharge=null;e.recover=.22;}continue;}
      }
      if(this.time-e.bornAt<(e.kind==='elite'?.7:e.kind==='boss'?.8:.12))continue;
      if(e.stun>0){e.windup=0;continue;}
      if(e.kind==='clone'&&e.pounceLeft>0){e.pounceLeft=Math.max(0,e.pounceLeft-dt);e.x=clamp(e.x+Math.cos(e.poseAngle)*300*dt,40,2160);e.y=clamp(e.y+Math.sin(e.poseAngle)*300*dt,40,2160);if(dist(e,this)<e.radius+28){this.hurtPlayer(e.attack,false);e.pounceLeft=0;e.recover=.28;}continue;}
      if(e.windup>0){e.windup=Math.max(0,e.windup-dt);
        if(e.windup===0){const reach=e.kind==='elite'?e.radius+65:e.radius+29;
          if(e.kind==='clone'&&e.pounceQueued){e.pounceQueued=false;e.pounceLeft=.22;this.fx('clone-pounce',e.x,e.y,82,.3,0,this.x,this.y);}else if(dist(e,this)<reach)this.hurtPlayer(e.kind==='boss'?e.attack*.23:e.attack);
          e.attackPulse=.28;e.recover=e.kind==='bear'||e.kind==='elite'?.25:.15;e.cooldown=e.kind==='elite'?1.35:e.kind==='boss'?1.2:.9;
          if(e.kind==='elite')this.fx('elite-slam',e.x,e.y,reach,.28);
        }continue;
      }
      if(e.recover>0){e.recover=Math.max(0,e.recover-dt);continue;}
      const v=e.speed*(e.slow>0?.48:1);
      if(e.kind==='archer'||e.kind==='elite'&&e.eliteRole==='ranged'){
        if(d>290){e.x+=dx*v*dt;e.y+=dy*v*dt;}else if(d<200){e.x-=dx*v*dt;e.y-=dy*v*dt;}
        if(e.cooldown<=0){this.fx('archer-warning',e.x,e.y,e.kind==='elite'?58:36,e.kind==='elite'?.6:.42,e.attack,this.x,this.y);e.attackPulse=.42;e.cooldown=e.kind==='elite'?2.15:2.8;}
      }else{
        if(d>=e.radius+27){e.x+=dx*v*dt;e.y+=dy*v*dt;}
        if(d<e.radius+(e.kind==='elite'?70:32)&&e.cooldown<=0){e.windupTotal=e.kind==='bear'?.46:e.kind==='elite'?.5:e.kind==='boss'?.42:e.kind==='clone'?.46:e.kind==='minion'?.3:e.kind==='rat'?.25:.34;e.windup=e.windupTotal;e.poseAngle=Math.atan2(dy,dx);e.pounceQueued=e.kind==='clone'&&e.bossCooldown<=0;if(e.pounceQueued)e.bossCooldown=2.8;}
      }
      if(e.kind==='boss'&&e.bossCooldown<=0){
        const phase=e.hp<e.maxHp*.5;e.bossCooldown=phase?5/1.2:5;e.windup=0;
        if(e.bossSkill%3===0){e.poseAngle=Math.atan2(dy,dx);e.recover=1.2;this.fx('charge-warning',e.x,e.y,55,1.2,e.attack,this.x+dx*120,this.y+dy*120);}
        else if(e.bossSkill%3===1){e.recover=.65;this.fx('boss-roar',e.x,e.y,125,.65);for(let i=0;i<(phase?3:2);i++)this.fx('rock-warning',this.x+(i?this.random()*200-100:0),this.y+(i?this.random()*200-100:0),68,1.1,e.attack*.9);}
        else{e.recover=.8;this.fx('boss-summon',e.x,e.y,115,.8);for(let i=0;i<3&&this.activeSummonEnemies()<6;i++){const minion=this.spawn('minion');if(minion){minion.bornAt=this.time+.5;this.fx('boss-summon',minion.x,minion.y,48,.8);}}}
        e.bossSkill++;
      }
    }
  }
  private trapStep(dt:number){if(!this.dungeon.trap)return;this.trapSlow=Math.max(0,this.trapSlow-dt);for(const [i,trap] of this.dungeon.traps.entries())if(this.time>=this.trapNextAt[i]&&Math.hypot(this.x-trap.x,this.y-trap.y)<trap.radius+19){this.trapNextAt[i]=this.time+this.dungeon.trap.triggerCooldownPerTarget;this.hp=Math.max(0,this.hp-this.maxHp*this.dungeon.trap.damageRatio);this.trapSlow=this.dungeon.trap.slowDuration;this.hurt=.28;this.fx('trap-hit',this.x,this.y,85,.55);this.number(this.maxHp*this.dungeon.trap.damageRatio,this.x,this.y-28);this.uiRevision++;if(this.hp<=0){this.status='lose';this.resultAt=Date.now();}}}
  private clonePosition(boss:PathEnemy,index:number){const side=index?1:-1;for(const radius of [150,190,230])for(const offset of [0,-75,75,-140,140]){const x=boss.x+side*radius,y=boss.y+offset;if(x<65||x>2135||y<65||y>2135||Math.hypot(x-this.x,y-this.y)<105||this.dungeon.traps.some(t=>Math.hypot(x-t.x,y-t.y)<t.radius+65))continue;return {x,y};}for(let i=0;i<16;i++){const a=i*Math.PI/8,x=clamp(boss.x+Math.cos(a)*180,65,2135),y=clamp(boss.y+Math.sin(a)*180,65,2135);if(Math.hypot(x-this.x,y-this.y)>=105&&!this.dungeon.traps.some(t=>Math.hypot(x-t.x,y-t.y)<t.radius+65))return {x,y};}return {x:clamp(boss.x+side*180,65,2135),y:clamp(boss.y,65,2135)};}
  private spawnStep(dt:number){this.spawnClock-=dt;
   for(const [i,at] of this.dungeon.eliteTimes.entries())if(this.time>=at&&this.eliteCount===i){this.eliteCount=i+1;this.elitePauseUntil=at+10;this.easeForElite();const elite=this.spawn('elite');if(elite)this.fx('elite-intro',elite.x,elite.y,130,.8);this.uiRevision++;}
   for(const [index,tide] of dungeonBeastTides(this.dungeon).entries()){
    if(!this.beastTideWarnings[index]&&this.time>=tide.warningAt){this.beastTideWarnings[index]=true;this.beastWarning=true;this.fx('beast-tide-warning',this.x,this.y,230,1.2);this.cue('warning');this.uiRevision++;}
    if(this.time<tide.start||this.time>=tide.end)continue;
    if(this.beastTideIndex!==index){this.beastTideIndex=index;this.beastBatch=0;this.beastClock=0;this.beastTideSpawned[index]=0;this.uiRevision++;}
    const spawned=this.beastTideSpawned[index]??0;if(spawned>=tide.totalSpawnCount)continue;
    this.beastClock-=dt;
    if(this.beastBatch===0&&this.beastClock<=0){this.beastBatch=Math.min(tide.totalSpawnCount-spawned,tide.minBatchSize+Math.floor(this.random()*(tide.maxBatchSize-tide.minBatchSize+1)));this.beastClock=1.35;}
    let made=0;while(this.beastBatch>0&&made<2&&this.activeCombatCount()<tide.maxAliveEnemies&&this.activeCombatCount()<40){
     const n=this.beastTideSpawned[index],sector=n%tide.spawnDirections,angle=(sector+.5)/tide.spawnDirections*Math.PI*2+(this.random()-.5)*.55;
     const kind:PathEnemy['kind']=this.dungeonId==='nascent_soul'?(n%4===0?'archer':'wolf'):n%6===0?'bear':n%5===0?'rat':'wolf';
     const e=this.spawn(kind,angle);if(!e)break;this.fx('beast-arrival',e.x,e.y,e.radius*2,.45);this.beastTideSpawned[index]++;this.beastSpawned++;this.beastBatch--;made++;
    }
   }
   const rest=this.dungeon.recoveryWindow;if(rest&&!this.recoveryStarted&&this.time>=rest.start){this.recoveryStarted=true;this.batchRemaining=0;for(const e of this.enemies.items)if(e.active&&e.kind!=='boss'){e.hp=0;e.death=.35;}for(const b of this.bullets.items)if(b.active&&b.kind==='arrow')b.active=false;for(const f of this.effects.items)if(f.active&&f.kind==='archer-warning')f.active=false;this.dropDew(this.x+80,this.y,rest.healRatio,false);this.fx('moon-recovery',this.x,this.y,150,1.2);this.uiRevision++;}
   const eliteWave=this.dungeon.eliteWave;if(eliteWave){if(!this.eliteWaveWarning&&this.time>=eliteWave.warningAt){this.eliteWaveWarning=true;this.cue('warning');this.fx('elite-wave-warning',this.x,this.y,220,1.1);this.uiRevision++;}if(!this.eliteWaveSpawned&&this.time>=eliteWave.start){this.eliteWaveSpawned=true;this.easeForElite();for(const [i,angle] of [Math.PI*.2,Math.PI*1.2].entries()){const e=this.spawn('elite',angle);if(e){e.waveElite=true;e.eliteRole=i?'ranged':'melee';e.eliteIndex=3+i;this.fx('elite-intro',e.x,e.y,140,.9);}}this.uiRevision++;}}
   if(!this.bossSpawned&&this.time>=this.dungeon.bossWarningAt&&!this.bossWarning){this.bossWarning=true;this.batchRemaining=0;this.cue('warning');this.uiRevision++;}
   if(!this.bossSpawned&&this.time>=this.dungeon.bossAt){this.bossSpawned=true;this.batchRemaining=0;if(this.dungeonId!=='qi_refining')this.easeForElite();this.spawn('boss');this.bossIntro=1;this.shake=1;this.uiRevision++;}
   if(this.cloneSpawnAt<=this.time){this.cloneSpawnAt=Infinity;const boss=this.boss;if(boss){for(let i=0;i<this.dungeon.bossClones.cloneCount;i++){const clone=this.spawn('clone',Math.PI*(.35+i));if(clone){const pos=this.clonePosition(boss,i);clone.x=pos.x;clone.y=pos.y;clone.hp=clone.maxHp=boss.maxHp*this.dungeon.bossClones.cloneHpRatio;clone.attack=boss.attack*this.dungeon.bossClones.cloneAtkRatio;clone.pounceLeft=0;clone.pounceQueued=false;clone.bornAt=this.time+.45;this.fx('clone-arrival',clone.x,clone.y,90,.75);}}this.uiRevision++;}}
   if(this.bossSpawned&&this.time>=this.dungeon.bossTimeoutAt&&this.status==='playing'){this.status=this.boss?'lose':'win';this.resultAt=Date.now();this.uiRevision++;}
   const waves=this.dungeon.normalWaves,normalBudget=waves.reduce((sum,w)=>sum+w.waveTotalBudget,0),wave=waves.findIndex(w=>this.time>=w.start&&this.time<w.end);
   if(wave!==this.waveIndex){this.waveIndex=wave;this.waveSpawned=0;this.batchRemaining=0;this.spawnClock=0;}
   if(wave>=0&&this.time<this.elitePauseUntil&&this.enemies.items.some(e=>e.active&&e.kind==='elite'&&e.hp>0))this.batchRemaining=0;
   if(wave>=0&&this.time>=this.elitePauseUntil&&!this.bossWarning&&!(eliteWave&&this.time>=eliteWave.warningAt&&this.time<eliteWave.end&&(this.time<eliteWave.start||this.eliteWaveDefeated<2))){const w=waves[wave],active=this.activeNormalCount(),cap=this.enemies.items.some(e=>e.active&&e.kind==='elite'&&e.hp>0)?18:w.normalEnemyCap;
    if(this.batchRemaining===0&&this.spawnClock<=0&&active<cap&&active<40&&this.waveSpawned<w.waveTotalBudget&&this.normalSpawned<normalBudget){this.batchRemaining=Math.min(w.spawnBatchSize,w.waveTotalBudget-this.waveSpawned,normalBudget-this.normalSpawned);this.spawnClock=w.spawnInterval;}
    let made=0;while(this.batchRemaining>0&&made<2&&this.activeNormalCount()<cap&&this.activeNormalCount()<40){const r=this.random(),kind:PathEnemy['kind']=w.enemyMix==='wolves'?'wolf':w.enemyMix==='spirits'?'archer':w.enemyMix==='mixed'?(this.normalSpawned%3===0?'archer':'wolf'):this.normalSpawned%20<3?'bear':this.normalSpawned%10===4?'archer':r<.15?'rat':r<.62?'wolf':'bandit';if(!this.spawn(kind))break;this.normalSpawned++;this.waveSpawned++;this.batchRemaining--;made++;}
   }
   this.naturalDewClock-=dt;if(this.naturalDewClock<=0){this.tryNaturalDew();this.naturalDewClock=38;}
  }
 update(dt:number){if(this.status!=='playing'||this.paused||this.choices.length)return;dt=clamp(dt,0,.05);if(this.bossIntro>0){this.bossIntro=Math.max(0,this.bossIntro-dt);this.shake=Math.max(0,this.shake-dt);this.revision++;return;}this.time+=dt;this.invulnerable=Math.max(0,this.invulnerable-dt);this.hurt=Math.max(0,this.hurt-dt);this.cast=Math.max(0,this.cast-dt);this.shake=Math.max(0,this.shake-dt);if(Math.abs(this.moveX)>.15)this.facing=this.moveX<0?-1:1;this.x=clamp(this.x+this.moveX*this.moveSpeed*dt,30,2170);this.y=clamp(this.y+this.moveY*this.moveSpeed*dt,30,2170);this.trapStep(dt);if(this.status!=='playing')return;
  if(Math.floor(this.time)!==this.lastUiSecond){this.lastUiSecond=Math.floor(this.time);this.uiRevision++;}
   this.spawnStep(dt);if(this.status!=='playing')return;this.attackClock-=dt;if(this.attackClock<=0){this.professionAttack();this.attackClock=this.interval();}
   for(let i=this.queuedSwords.length-1;i>=0;i--)if(this.queuedSwords[i].at<=this.time){const shot=this.queuedSwords.splice(i,1)[0];this.bullet('sword',shot.x,shot.y,shot.angle,shot.damage,{pierce:shot.pierce,range:530,trail:shot.trail,auxiliary:shot.auxiliary,visualCount:shot.visualCount});}
  if(this.snapshot.path==='儒修'&&this.lv('scholar-chain')>=6&&this.time-this.skyboltClock>=6){this.skyboltClock=this.time;const target=this.densest();if(target)this.fx('scholar-skybolt',target.x,target.y,105,.5,this.attack*1.8);}
  this.enemyStep(dt);this.updateSwordBullets(dt);this.updateOrbit(dt);this.updateEffects(dt);
   for(const o of this.orbs.items)if(o.active){const d=dist(o,this);if(d<this.pickup*(o.eliteReward?1.8:1)){const step=(o.eliteReward?560:350)*dt;o.x+=(this.x-o.x)/Math.max(1,d)*step;o.y+=(this.y-o.y)/Math.max(1,d)*step;if(d<25){this.xp+=o.value;if(o.eliteReward)this.fx('elite-orb-pickup',this.x,this.y,96,.6);o.active=false;this.uiRevision++;}}}
   if(this.orbRemainder.length){const merged=this.orbRemainder.shift()!,nearby=this.orbs.items.find(v=>v.active&&!v.eliteReward&&Math.hypot(v.x-merged.x,v.y-merged.y)<160),o=nearby??this.orbs.take();if(o)Object.assign(o,{x:merged.x,y:merged.y,value:(nearby?o.value:0)+merged.value,age:0,eliteReward:false});else this.xp+=merged.value;}
  for(const p of this.pickups.items)if(p.active&&dist(p,this)<38){p.active=false;this.heal(this.maxHp*p.healRatio);this.fx('dew-pickup',this.x,this.y,85,.55);}
  for(const f of this.floats.items)if(f.active){f.ttl-=dt;f.y-=dt*35;if(f.ttl<=0)f.active=false;}
  this.regenClock+=dt;if(this.regenClock>=5){this.regenClock=0;let amount=regen[this.lv('regen')];if(this.hp/this.maxHp<.3&&this.lv('regen')>=6)amount*=1.8;if(amount>0)this.heal(this.maxHp*amount);}
  if(this.level===1&&this.time>=12&&this.xp<this.xpNeeded)this.xp=this.xpNeeded;
  if(this.level<7&&this.time>=this.level*23&&this.xp<this.xpNeeded)this.xp=this.xpNeeded;
  if(this.xp>=this.xpNeeded&&this.status==='playing'){this.xp-=this.xpNeeded;this.level++;this.upgrade();}
  this.revision++;
 }
}






