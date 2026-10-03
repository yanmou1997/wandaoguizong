import {presentation,envelope,smooth,damageLabels,animalSprite} from './CombatPresentation';
import {Element} from '../ui/HomeView';
import {RECIPES,timeLabel} from '../alchemy/AlchemyData';
import {alchemyIconCrop} from '../alchemy/AlchemyIcons';
import {PathRun,PathEnemy,Summon,PathEffect} from './PathRun';
import {RogueUI} from './RogueView';
import {pathIcon,PATH_COLORS,PATH_TITLES} from './PathArt';
import {UPGRADE_PALETTE,routeById} from './UpgradeRoutes';
import {SWORD_VFX,swordElements,swordTrail,routeIcon} from './SwordVfx';
import {scholarEffect,beastEffect,scholarBeastRouteIcon} from './ScholarBeastVfx';
const clamp=(v:number,min=0,max=1)=>Math.max(min,Math.min(max,v));
const tt=(seconds:number)=>timeLabel(Math.max(0,Math.ceil(seconds)));
const qiEvents:[string,number][]=[['第一波怪群',20],['精英来袭',45],['第二阶段怪群',80],['第二精英',105],['最后兽潮',120],['妖王预警',145],['妖王降临',150],['结算',180]];
function milestones(run:PathRun):[string,number][]{if(run.dungeonId==='qi_refining')return qiEvents;const d=run.dungeon,events:[string,number][]=d.eliteTimes.map((t,i)=>[i?'第二精英':'精英来袭',t]);if(d.beastTide)events.push(['兽潮预警',d.beastTide.warningAt],['兽潮来袭',d.beastTide.start]);if(d.eliteWave)events.push(['精英潮预警',d.eliteWave.warningAt],['双精英来袭',d.eliteWave.start]);events.push(['妖王预警',d.bossWarningAt],['妖王降临',d.bossAt],['结算',d.duration]);return events.sort((a,b)=>a[1]-b[1]);}
export function progress(run:PathRun){const next=milestones(run).find(([,s])=>run.time<s);return {fraction:clamp(run.time/run.dungeon.duration),remaining:Math.max(0,run.dungeon.duration-run.time),next:next?.[0]??'击败妖王',nextIn:next?next[1]-run.time:0};}

export function combatHud(run:PathRun,height:number,top:number,selected=-1):Element[]{
 const ui=new RogueUI(),path=run.snapshot.path,color=PATH_COLORS[path],p=progress(run);
 ui.panel('hud-back',10,top,730,119,path==='儒修'?'#27251FE8':path==='御兽'?'#263026E8':'#202D35E8',undefined,'#B6A579');
 ui.items.push({id:'hud-portrait',kind:'image',image:'spriteAtlas',x:18,y:top+8,w:69,h:78,crop:{x:Number(run.snapshot.discipleId.slice(1))%2===0?.32:.10,y:.025,w:.105,h:.20},fit:'cover',clip:true});
 ui.text('hud-name',run.snapshot.name,90,top+5,170,31,23,'#F9F2DD');
 ui.text('hud-path',path,90,top+35,170,22,18,color);
 ui.panel('hud-hp-track',91,top+67,170,11,'#385152');ui.panel('hud-hp-fill',91,top+67,170*clamp(run.hp/run.maxHp),11,run.hp/run.maxHp<.3?'#CC6F62':'#7AC39B');
 ui.text('hud-hp-value',`${Math.ceil(run.hp)} / ${run.maxHp}`,92,top+78,169,23,17,'#DDEADA');
 ui.text('hud-level',`灵气 Lv.${run.level}`,275,top+8,153,31,22,'#F2DCA7');
 ui.text('hud-clock',timeLabel(run.time),424,top+8,96,31,25,'#FFF5E1');
 ui.text('hud-kills',`斩妖 ${run.kills}`,525,top+8,94,31,20,'#D7E5D7');
 ui.panel('hud-xp-track',280,top+50,333,9,'#31504F');ui.panel('hud-xp-fill',280,top+50,333*clamp(run.xp/run.xpNeeded),9,'#A9DBCB');
 ui.text('hud-goal',run.bossSpawned?'击败妖王即可通关':`距结算 ${tt(p.remaining)} · 下一事件 ${p.next} ${tt(p.nextIn)}`,273,top+65,351,26,17,'#DED6B8');
 ui.button('rogue-pause',run.paused?'继续':'暂停',641,top+17,87,68,'rogue:pause');
 ui.panel('hud-progress-track',18,top+101,710,7,'#2F5351');ui.panel('hud-progress-fill',18,top+101,710*p.fraction,7,'#77C0AC');
 for(const [i,[,t]] of milestones(run).entries())ui.panel('hud-progress-mark-'+i,18+710*t/run.dungeon.duration-2,top+98,4,13,run.time>=t?'#EBD39A':'#668B87');
 ui.text('hud-condition',`通关：生存至 ${timeLabel(run.dungeon.bossAt)} → 击败妖王`,171,top+114,408,27,17,'#F6E2B2');
 ui.items.push(...pathIcon('hud-path-icon',path,28,top+126,51));
 const owned=Object.entries(run.routeLevels).filter(([id,lv])=>lv>0&&routeById(id).path===path);
 owned.slice(0,6).forEach(([id,lv],i)=>{const y=top+190+i*65,r=routeById(id),stage=r.stages[lv-1],c=UPGRADE_PALETTE[stage.color];ui.panel('route-medallion-'+id,680,y,53,57,'#1725239C',undefined,c);ui.items.push(...(scholarBeastRouteIcon('route-symbol-'+id,id,686,y+4,36,c)??routeIcon('route-symbol-'+id,id,686,y+4,36,c)));ui.text('route-level-'+id,'Ⅵ'.slice(0,0)+String(lv),681,y+39,48,18,17,'#EFE6D3');});
 if(run.artifact){const a=run.artifact,x=302,y=height-140,remaining=run.artifactCooldown,full=a.cooldown[run.artifactTier],ready=remaining<=0;ui.panel('artifact-action',x,y,112,105,ready?'#315E61':'#263A41','rogue:artifact',ready?'#E9D39A':'#9FA8A4');ui.text('artifact-icon',a.icon,x+24,y+2,64,57,39,ready?'#F7E5A9':'#9DAEAC');ui.text('artifact-name',a.active,x+2,y+58,108,25,17,'#FFF4DB');if(!ready){ui.panel('artifact-cool-mask',x+4,y+4,104,97*clamp(remaining/full),'#071A22A9');ui.text('artifact-cooldown',String(Math.ceil(remaining))+'秒',x+15,y+28,82,42,24,'#FFF4DB');}else ui.text('artifact-ready','可施放',x+10,y+79,92,20,16,'#CFF4D5');}
 run.carry.forEach((c,i)=>{const x=428+i*103,y=height-137;ui.panel('combat-pill-'+i,x,y,94,100,'#18383BDF','rogue:pill:'+i);ui.items.push({id:'pill-art-'+i,kind:'image',image:'alchemyItems',x:x+16,y:y+4,w:62,h:55,crop:alchemyIconCrop(c.id),fit:'contain'});ui.text('pill-name-'+i,RECIPES.find(r=>r.id===c.id)!.name,x+2,y+55,90,25,19);ui.text('pill-count-'+i,String(c.count),x,y+79,94,19,18);});
 if(run.paused){const btn=ui.items.find(e=>e.id==='rogue-pause');if(btn)btn.action=undefined;}
 const boss=run.boss;if(boss){ui.panel('boss-hud',171,top+148,472,69,'#352629E8',undefined,'#C48D62');ui.text('boss-name','青云妖王'+(boss.hp<boss.maxHp/2?' · 狂暴':''),184,top+151,442,31,25,'#FCE0AC');ui.text('boss-numeric',`${Math.ceil(boss.hp)} / ${Math.ceil(boss.maxHp)}`,184,top+181,442,19,18,'#FDE9D3');ui.panel('boss-track',184,top+201,442,8,'#533B39');ui.panel('boss-fill',184,top+201,442*clamp(boss.hp/boss.maxHp),8,'#C96B58');}
 else if(run.bossWarning){ui.panel('boss-edge-warning',0,top+137,750,58,'#8D493844','妖王预警','#D8A35E');ui.text('boss-warning','妖王气息降临',174,top+145,472,44,25,'#FFD19E');}
 else if(run.dungeon.eliteWave&&run.time>=run.dungeon.eliteWave.warningAt&&run.time<run.dungeon.eliteWave.start){ui.panel('elite-warning-back',181,top+138,388,47,'#6E332B99',undefined,'#E7CD91');ui.text('elite-warning','双 精 英 来 袭',192,top+141,366,40,25,'#FFE4AD');}
 else if(run.dungeon.beastTide&&run.time>=run.dungeon.beastTide.warningAt&&run.time<run.dungeon.beastTide.start){ui.panel('tide-warning-back',181,top+138,388,47,'#643C2999',undefined,'#E7CD91');ui.text('tide-warning','兽 潮 将 至',192,top+141,366,40,25,'#FFE4AD');}
 else if(run.dungeon.eliteTimes.some(t=>run.time>=t-5&&run.time<t+10)){ui.panel('elite-warning-back',211,top+138,328,47,'#6E533E88',undefined,'#E7CD91');ui.text('elite-warning','精 英 来 袭',222,top+141,306,40,25,'#FFE4AD');}
 if(run.bossIntro>0){ui.panel('intro-scrim',0,0,750,height,'#2A151A88','blocked');ui.text('intro-name','青 云 妖 王',71,height*.34,608,104,62,'#FFE3AE');ui.text('intro-sub','山外绝境 · 杀妖归宗',124,height*.34+100,502,53,27,'#F7E5C5');}
 if(run.choices.length){
  ui.panel('upgrade-scrim',0,0,750,height,'#071F25D9','blocked');ui.text('upgrade-title','修 为 提 升',82,height*.225,586,58,40,'#F4E7C4');ui.text('upgrade-subtitle','选择一条道途，所有已得路线同时生效',80,height*.274,590,38,21,'#D1E3D7');
  run.choices.forEach((c,i)=>{const x=17+i*245,y=height*.334,h=405,accent=UPGRADE_PALETTE[c.color],chosen=selected===i,dim=selected>=0&&!chosen;ui.panel('upgrade-shadow-'+i,x+3,y+8,229,h,'#081C21C9',undefined,accent);ui.panel('upgrade-'+i,x,y,229,h,'#16383BEF',selected<0?'rogue:upgrade:'+i:undefined,chosen?'#FFE5AB':accent);ui.items[ui.items.length-1].strokeWidth=chosen?4:2;ui.panel('upgrade-inner-'+i,x+7,y+8,215,h-16,'#F2EDDB15',undefined,'#D7C6A174');ui.panel('upgrade-band-'+i,x+12,y+13,205,8,accent);ui.items.push(...(scholarBeastRouteIcon('upgrade-icon-'+i,c.routeId,x+78,y+32,73,accent)??routeIcon('upgrade-icon-'+i,c.routeId,x+78,y+32,73,accent)));ui.text('upgrade-path-label-'+i,c.path,x+23,y+110,183,27,20,accent);ui.text('upgrade-route-'+i,c.routeName,x+8,y+145,213,44,28,'#FFF7E5');ui.text('upgrade-stage-'+i,c.stageName,x+9,y+194,211,38,24,accent);ui.text('upgrade-level-'+i,`${c.level-1} → ${c.level} 阶`,x+18,y+235,193,28,21,'#DED6C3');ui.panel('upgrade-rule-'+i,x+28,y+275,173,2,accent);ui.text('upgrade-current-'+i,'当前：'+c.previous,x+13,y+283,203,36,17,'#C8D6CC');ui.text('upgrade-effect-'+i,'升级后：'+c.description,x+13,y+317,203,53,19,'#F7EED9');ui.text('upgrade-choice-'+i,chosen?'已选定':'点选修习',x+24,y+372,181,27,18,accent);if(dim)for(const v of ui.items.filter(v=>v.id.endsWith('-'+i)&&v.y>=y))v.opacity=.36;});
 }
 if(run.paused&&!run.choices.length){ui.panel('pause-scrim',0,0,750,height,'#102C30D0','blocked');ui.panel('pause-paper',90,height/2-170,570,340,'#18383B');ui.text('pause-title','秘 境 暂 停',125,height/2-135,500,60,37);ui.button('resume','继续修行',139,height/2-45,472,72,'rogue:pause',true);ui.button('retreat','结束本次秘境',139,height/2+52,472,65,'rogue:exit');}
 if(run.status!=='playing'){ui.panel('result-scrim',0,0,750,height,'#102C30D0','blocked');ui.panel('result-paper',77,height/2-235,596,470,'#18383B');ui.text('result-title',run.status==='win'?'青 云 告 捷':'重 整 道 心',95,height/2-197,560,70,40,'#F3D89B');ui.text('result-info',`${path} · ${PATH_TITLES[path]}\n生存 ${timeLabel(run.time)} · 击杀 ${run.kills}\n修为 Lv.${run.level} · 已成 ${run.build.length} 条路线`,104,height/2-112,542,142,26);ui.text('result-loot',run.status==='win'?'灵石 · 少量灵草 · 招募令':'带回部分资源，未使用丹药归还',103,height/2+45,544,59,23);ui.button('result-claim','结 算 归 宗',133,height/2+132,484,74,'rogue:settle',true);}
 for(const v of ui.items)if(v.id.startsWith('upgrade-')&&v.id!=='upgrade-scrim')v.transition={at:run.upgradeAt,duration:230,dy:18,scale:selected>=0&&v.id.endsWith('-'+selected)?1.05:.97,fade:true};else if(v.id.startsWith('result-')&&v.id!=='result-scrim')v.transition={at:run.resultAt,duration:280,dy:16,fade:true};
 return ui.items;
}

const monsterArt:Record<PathEnemy['kind'],{cell:number;size:number;name:string}>={wolf:{cell:0,size:94,name:'山狼'},rat:{cell:1,size:62,name:'灵鼠'},bandit:{cell:2,size:99,name:'山匪'},archer:{cell:3,size:96,name:'弓手'},bear:{cell:4,size:125,name:'巨熊'},elite:{cell:2,size:121,name:'精英'},boss:{cell:5,size:225,name:'青云妖王'},clone:{cell:5,size:202,name:'妖王分身'},minion:{cell:0,size:66,name:'妖王小怪'}};
const diamond=[.5,0,1,.5,.5,1,0,.5],slash=[.5,0,.77,.66,1,.85,.5,1,0,.85,.23,.66];
export function combatWorld(run:PathRun,height:number,options:{hideNumbers?:boolean;hideLabels?:boolean}={}):Element[]{
 const e:Element[]=[{id:'arena-fallback',kind:'panel',x:0,y:0,w:750,h:height,fill:'#244B4C'}];
 const visual=presentation(run);
 const shake=run.shake>0?Math.sin(run.time*89)*run.shake*10:0,cameraX=clamp(run.x,375,1825),cameraY=clamp(run.y,height*.51,2200-height*.49),cx=clamp(375-cameraX+shake,750-2200,0),cy=clamp(height*.51-cameraY+shake*.45,Math.min(0,height-2200),0),now=run.time,path=run.snapshot.path;
 const near=(x:number,y:number,pad=110)=>Math.abs(x-cameraX)<375+pad&&Math.abs(y-cameraY)<height*.51+pad;
 const panel=(id:string,x:number,y:number,w:number,h:number,fill:string,stroke?:string,opacity=1,rotation=0,radius=0,points?:number[])=>e.push({id,kind:'panel',x,y,w,h,fill,stroke,opacity,rotation,radius,points});
 const text=(id:string,value:string,x:number,y:number,w:number,h:number,size:number,color:string)=>e.push({id,kind:'text',text:value,x,y,w,h,size,color,align:'center'});
 const image=(id:string,atlas:'spriteAtlas'|'enemyAtlas'|'summonAtlas',cell:number,x:number,y:number,w:number,h:number,opacity=1,rotation=0,flipX=false)=>e.push({id,kind:'image',image:atlas,x,y,w,h,crop:atlas==='enemyAtlas'?{x:cell%3/3,y:Math.floor(cell/3)/2,w:1/3,h:1/2}:atlas==='summonAtlas'?{x:cell%2/2,y:Math.floor(cell/2)/2,w:.5,h:.5}:{x:cell%4/4,y:cell<4?0:.5,w:.25,h:.5},fit:'contain',clip:true,opacity,rotation,flipX});
 const glyph=(id:string,cell:number,x:number,y:number,size:number,opacity=1,rotation=0)=>e.push({id,kind:'image',image:'battleCalligraphy',x,y,w:size,h:size,crop:{x:cell%2/2,y:Math.floor(cell/2)/3,w:.5,h:1/3},fit:'contain',clip:true,opacity,rotation});
 e.push({id:'arena',kind:'image',image:'arenaGround',x:cx,y:cy,w:2200,h:Math.max(2200,height),fit:'cover',clip:true});
 for(const [i,t] of run.dungeon.traps.entries())if(near(t.x,t.y,t.radius+80)){const x=t.x+cx,y=t.y+cy,pulse=.7+Math.sin(now*2.5+i)*.12;panel('trap-outer-'+i,x-t.radius,y-t.radius,t.radius*2,t.radius*2,'#461D2866','#D2A363',pulse,0,t.radius);panel('trap-inner-'+i,x-t.radius*.72,y-t.radius*.72,t.radius*1.44,t.radius*1.44,'#6E263744','#B87954',pulse*.8,0,t.radius*.72);for(let k=0;k<4;k++){const a=k*Math.PI/2+Math.PI/4;panel('trap-rune-'+i+'-'+k,x+Math.cos(a)*t.radius*.62-6,y+Math.sin(a)*t.radius*.62-6,12,12,'#E2B16B','#F5D19A',pulse,45,2,diamond);}}
 // The arena art carries its own landmarks; floating development labels obscure combat.
 for(const p of run.pickups.items)if(p.active&&near(p.x,p.y,70)){const y=p.y+cy+Math.sin(now*3+p.id)*4;panel('dew-column-'+p.id,p.x+cx-8,y-67,16,78,'#7DF3C244','#B6F6CE',.7,0,8);panel('dew-halo-'+p.id,p.x+cx-24,y-24,48,48,'#45B98D66','#C0F6CE',.84,0,24);panel('dew-core-'+p.id,p.x+cx-10,y-13,20,27,'#B6F6D3','#F1FFE4',1,0,9);}
 for(const orb of run.orbs.items)if(orb.active&&near(orb.x,orb.y,50)){const large=orb.eliteReward||orb.value>=20,medium=orb.value>=5,bob=Math.sin(now*5+orb.id)*3,s=large?26:medium?16:10;panel('orb-tail-'+orb.id,orb.x+cx-3,orb.y+cy+4+bob,6,large?27:16,large?'#F1DB9E99':'#7CD7C399',undefined,.6,0,4);panel('orb-'+orb.id,orb.x+cx-s/2,orb.y+cy-s/2+bob,s,s,large?'#D8ECC5':'#98E9D0',large?'#F2D894':'#D7FFE8',1,0,2,diamond);}
 const warning=(kind:string)=>kind==='archer-warning'||kind==='charge-warning'||kind==='rock-warning'||kind==='boss-summon';
 const foreground=(kind:string)=>/hit|claw|burst|lightning|chain|skybolt|control|dive|sacrifice/.test(kind);
 for(const fx of run.effects.items)if(fx.active&&!warning(fx.kind)&&!foreground(fx.kind)&&(near(fx.x,fx.y,fx.radius)||fx.kind==='eagle-dive'&&near(fx.tx,fx.ty,fx.radius)))drawEffect(fx,run,cx,cy,panel,text,image,glyph,e);
 const actors:{y:number;enemy?:PathEnemy;summon?:Summon}[]=[];
 for(const m of run.enemies.items)if(m.active&&near(m.x,m.y,monsterArt[m.kind].size))actors.push({y:m.y,enemy:m});
 for(const s of run.summons.items)if(s.active&&near(s.x,s.y,110))actors.push({y:visual.pets[s.id].y,summon:s});actors.push({y:run.y});actors.sort((a,b)=>a.y-b.y);
 for(const actor of actors){
  if(actor.enemy){const m=actor.enemy,art=monsterArt[m.kind],size=art.size,x=m.x+cx,y=m.y+cy,bob=m.hp>0?Math.sin(now*(m.kind==='rat'?13:8)+m.id*1.7)*3:0;
   const important=m.kind==='boss'||m.kind==='elite'||m.kind==='clone',entrance=clamp((now-m.bornAt)/(important?.72:.16)),dying=m.hp<=0,death=clamp(m.death/.3);
   if(important)panel('enemy-aura-'+m.id,x-size*.46,y-size*.53,size*.92,size*.92,m.kind==='boss'?'#A9513A55':'#D7B36A55',m.kind==='boss'?'#EC8765':'#EBD49A',.5*entrance,0,size*.46);
   if(m.kind==='elite'){panel('elite-foot-ring-'+m.id,x-size*.58,y-size*.15,size*1.16,32,m.eliteRole==='ranged'?'#6F446B44':'#8C684433',m.eliteRole==='ranged'?'#DBA2D1':'#EBC985',.84*entrance,0,size*.52);for(let i=0;i<3;i++){const a=i*Math.PI*2/3+now*.6;panel('elite-sigil-'+m.id+'-'+i,x+Math.cos(a)*size*.48-5,y-size*.53+Math.sin(a)*size*.18,10,16,m.eliteRole==='ranged'?'#B989BC':'#DAB96F','#FFF0B5',.7*entrance,a*180/Math.PI,3,diamond);}if(m.waveElite)text('elite-role-'+m.id,m.eliteRole==='ranged'?'远程精英':'近战精英',x-65,y-size*1.08,130,27,18,m.eliteRole==='ranged'?'#E6B8DF':'#FFE1A6');}
   if(m.kind==='minion'){panel('minion-curse-'+m.id,x-size*.4,y-size*.33,size*.8,15,'#8D537A66','#E0ADD1',.72*entrance,0,8);panel('minion-horn-'+m.id,x-9,y-size*.75,18,22,'#C985A9','#F3D4C7',.8*entrance,0,3,diamond);}
   if(m.kind==='clone'){panel('clone-foot-'+m.id,x-size*.52,y-size*.13,size*1.04,30,'#521D3866','#C17683',.8*entrance,0,size*.5);panel('clone-sigil-'+m.id,x-26,y-size*.88,52,21,'#A94F6888','#F7C0B4',.8*entrance,0,6);}
   if(m.kind==='boss'&&m.phaseShown){panel('boss-phase-aura-'+m.id,x-size*.58,y-size*.54,size*1.16,size*.9,'#9E3E3D44','#EAA46F',.36+Math.sin(now*8)*.1,0,size*.46);if(m.phasePause>0)panel('boss-roar-pose-'+m.id,x-size*.43,y-size*.96,size*.86,24,'#D77466','#FFE2B1',.7,0,12);}
   if(m.windup>0){const a=m.poseAngle*180/Math.PI,anticipation=1-m.windup/Math.max(.01,m.windupTotal);if(m.kind==='elite')panel('elite-slam-warning-'+m.id,x-95,y-29,190,58,'#99664733','#F3CF93',.4+anticipation*.4,0,29);panel('enemy-windup-'+m.id,x-17,y-size*.67,34,34,m.kind==='elite'?'#E0A05B':'#D16F60','#FFE3B8',.32+anticipation*.53,a,5,slash);panel('enemy-aim-'+m.id,x+Math.cos(m.poseAngle)*size*.34-21,y-size*.44+Math.sin(m.poseAngle)*size*.18-3,42,6,'#F0A27A','#FFE3B8',.45+anticipation*.4,a,2,slash);}
   if(m.attackPulse>0)panel('enemy-strike-'+m.id,x+(run.x-m.x)*.1-22,y-size*.55,44,12,'#DF876C','#FBE0B5',m.attackPulse/.35,Math.atan2(run.y-m.y,run.x-m.x)*180/Math.PI,3,slash);
   const tilt=dying?(1-death)*30*m.facing:Math.sin(now*7+m.id)*2+(m.windup>0?-9*m.facing:0);
   image('mob-'+m.id,'enemyAtlas',art.cell,x-size/2,y-size*.86+bob+(dying?(1-death)*size*.19:0),size,size,entrance*(dying?death:1)*(m.kind==='clone'?.78:1),tilt,m.facing<0);
   if(m.kind==='clone'){panel('clone-heart-'+m.id,x-17,y-size*.58,34,35,'#68243AA9','#F2ADA1',.72*entrance,45,4,diamond);panel('clone-crown-'+m.id,x-31,y-size*.94,62,8,'#B4657F','#F5C1B0',.8*entrance,0,3,slash);}
   if(m.flash>0){panel('mob-hit-'+m.id,x-size*.3,y-size*.75,size*.6,size*.55,'#FFF6D680',undefined,clamp(m.flash/.16)*.42,0,size*.2);panel('mob-hit-edge-'+m.id,x-size*.43,y-size*.86,size*.86,size*.82,'#00000000','#FFE6B0',clamp(m.flash/.16)*.5,0,size*.3);}
   if(m.hp>0&&(important||m.flash>0)){const w=m.kind==='boss'?148:m.kind==='elite'?110:m.kind==='clone'?120:m.kind==='bear'?95:m.kind==='rat'?56:78,by=y-size*.9-20;panel('mob-hp-back-'+m.id,x-w/2-3,by-3,w+6,14,'#132B2DDC','#D2C5AA',.94,0,4);panel('mob-hp-fill-'+m.id,x-w/2,by,w*clamp(m.hp/m.maxHp),8,m.kind==='boss'?'#CF6E58':m.kind==='clone'?'#B76585':m.kind==='elite'?'#D5B270':'#CC826C',undefined,1,0,3);if(m.kind==='elite'||m.kind==='clone'||m.flash>0&&m.kind!=='boss'&&Math.hypot(m.x-run.x,m.y-run.y)<240)text('mob-hp-text-'+m.id,`${art.name} ${Math.ceil(m.hp)}/${Math.ceil(m.maxHp)}`,x-w/2-18,by-28,w+36,22,17,'#FFF0D2');}
  }else if(actor.summon){const petStart=e.length;const s=actor.summon,blood=run.lv('beast-blood'),formScale=s.form==='juvenile'?.6:s.form==='soul'?.72:1,size=(s.kind==='mythic'?158:s.kind==='turtle'?108:s.kind==='eagle'?90:s.kind==='deer'?95:82)*(1+(blood>=6?.35:blood*.035))*formScale,x=visual.pets[s.id].x+cx,y=visual.pets[s.id].y+cy,moving=s.state==='run'||s.state==='follow',bob=s.kind==='eagle'?Math.sin(now*5+s.id)*8-22:moving?Math.sin(now*11+s.id)*5:Math.sin(now*3+s.id)*2;
   panel('pet-shadow-'+s.id,x-size*.34,y-9,size*.68,14,'#12232288',undefined,s.kind==='eagle'?.2:.47,0,8);
   const pose=visual.pets[s.id],petX=x,petY=y-pose.lift,alpha=pose.alpha;
   {const mix=smooth((now-pose.frameAt)/.055),lite=s.temp||visual.fidelity==='Lite';
    if(!lite&&mix<1)e.push(animalSprite('pet-blend-'+s.id,s.kind,pose.previousFrame,petX,petY,size,alpha*(1-mix),pose.pitch,pose.facing<0));
    e.push(animalSprite('pet-'+s.id,s.kind,pose.frame,petX,petY,size,alpha*(lite?1:mix),pose.pitch,pose.facing<0));
   }
   const body=e[e.length-1];body.w*=.88+.12*pose.turn;body.x+=(size-body.w)/2;
   if(pose.state==='Hit')panel('pet-hit-flash-'+s.id,petX-size*.2,petY-size*.6,size*.4,size*.25,'#F9E9C3',undefined,.22*alpha,pose.pitch,8);
   if(pose.state==='AttackWindup'||pose.state==='Pounce'){const a=pose.facing<0?180:0;panel('pet-lock-'+s.id,petX+pose.facing*size*.28-13,petY-size*.47-4,26,8,s.kind==='fox'?'#DDAF89':s.kind==='turtle'?'#B9C797':'#D9C18D','#FFF0C7',.7*alpha,a,3,slash);}
   if(blood>=3){panel('beast-blood-mark-'+s.id,x-5,y-size*.45,10,14,'#D3B478','#F4E6B5',.63,0,4,diamond);if(s.kind==='wolf'||s.kind==='fox')panel('beast-blood-mane-'+s.id,x-size*.24,y-size*.65,16,28,'#CEBE98AA',undefined,.62,-18,2,slash);}
   if(blood>=6){for(let i=0;i<2;i++)panel('beast-ancestor-horn-'+s.id+'-'+i,x-size*.15+i*size*.23,y-size*.87,11,25,'#E0C892','#F6E9C1',.78,i?-22:22,2,slash);panel('beast-ancestor-ring-'+s.id,x-size*.45,y-size*.22,size*.9,size*.32,'#00000000','#D9B97D',.46,0,size*.17);}
   if(run.lv('beast-fury')>=3&&s.state==='attack')for(let i=0;i<2;i++)panel('fury-eye-'+s.id+'-'+i,x-11+i*16,y-size*.55,6,5,'#EEC48A','#FFE8AC',.85,0,3);
   if(run.lv('beast-fury')>=6&&run.warUntil>run.time)for(let i=0;i<2;i++)panel('fury-stream-'+s.id+'-'+i,x-size*.55-i*10,y-size*.45+i*18,size*.4,6,'#C2A778AA','#E8D49C',.65,s.facing<0?180:0,3,slash);

   if(s.hp<s.maxHp)panel('pet-hp-'+s.id,x-31,y-size*.86-8,62*clamp(s.hp/s.maxHp),5,'#91D4B0');
   for(let i=petStart;i<e.length;i++)if(!e[i].id.startsWith('pet-')||e[i].id.startsWith('pet-shadow'))e[i].opacity=(e[i].opacity??1)*pose.alpha;
  }else{const x=run.x+cx,y=run.y+cy,moving=Math.hypot(run.moveX,run.moveY)>.1,bob=moving?Math.sin(now*16)*4:Math.sin(now*2.5)*1.5;
   panel('player-locator',x-24,y-7,48,10,'#F5E7C330',PATH_COLORS[path],.7,0,5);
   panel('player-shadow',x-40,y-14,80,21,'#102B2B88',undefined,.6,0,11);
   if(path==='御兽'&&run.lv('beast-guard')>0){panel('guard-foot-ring',x-48,y-19,96,27,'#5AB69644','#C9E2B0',.6,0,14);for(let i=0;i<3;i++)panel('guard-paw-'+i,x-17+i*13,y-15,8,12,'#A1D7B0',undefined,.65,0,4);if(run.shield>0&&run.lv('beast-guard')>=3)for(let i=0;i<6;i++){const a=i*Math.PI/3;panel('guard-shell-'+i,x+Math.cos(a)*60-11,y-53+Math.sin(a)*35,22,29,'#94CDB899','#E7E8BD',.55,a*180/Math.PI,2,diamond);}}
   if(path==='剑修'&&run.cast>.38-SWORD_VFX.windup&&run.lv('sword-direction')>0){const count=[1,2,3,4,4,6,8][run.lv('sword-direction')],pulse=1-(run.cast-(.38-SWORD_VFX.windup))/SWORD_VFX.windup;for(let i=0;i<count;i++){const a=i*Math.PI*2/count;panel('eight-path-'+i,x+Math.cos(a)*66-25,y+Math.sin(a)*66-3,50,6,'#B9E5E9','#EADAA8',.22+pulse*.34,a*180/Math.PI,2,slash);}}
   if(path==='剑修'&&run.cast>.38-SWORD_VFX.windup){const aim=Math.atan2(run.castTargetY-run.y,run.castTargetX-run.x),a=aim*180/Math.PI,progress=1-(run.cast-(.38-SWORD_VFX.windup))/SWORD_VFX.windup,n=Math.min(5,[1,2,3,4,6,8,11][run.lv('sword-count')]);for(let i=0;i<n;i++){const side=(i-(n-1)/2)*16,xx=x-Math.cos(aim)*43-Math.sin(aim)*side,yy=y-Math.sin(aim)*43+Math.cos(aim)*side;e.push(...swordElements('windup-sword-'+i,xx,yy,a,.68,i>2,false,smooth(progress)*.86));}panel('windup-sigil',x-38,y-56,76,76,'#00000000','#B4DBE4',.12+progress*.24,0,38);}
   if(moving)for(let i=2;i>=1;i--){const a=i===1?.24:.12,ox=run.moveX*i*20,oy=run.moveY*i*20;image('player-after-'+i,'spriteAtlas',Number(run.snapshot.discipleId.slice(1))%2===0?1:0,x-52-ox,y-111-oy+bob,104,126,a,run.moveX*4,run.facing<0);panel('step-wisp-'+i,x-16-ox,y-9-oy,32+i*11,8,PATH_COLORS[path]+'99',undefined,a*2,0,5);}
   if(run.cast>0){const a=Math.atan2(run.castTargetY-run.y,run.castTargetX-run.x)*180/Math.PI;if(path==='剑修'&&run.cast>.38-SWORD_VFX.windup){panel('cast-sword-light',x+Math.cos(a*Math.PI/180)*50-34,y-50+Math.sin(a*Math.PI/180)*50-4,68,8,'#D9F9F4','#FFF5D8',(run.cast-.38+SWORD_VFX.windup)/SWORD_VFX.windup,a,3,slash);}if(path==='儒修'){const q=1-run.cast/.6;panel('cast-ink',x+run.facing*(16+q*28)-28,y-57-q*12,56,5,'#E8D3A2',undefined,envelope(.6-run.cast,run.cast,.08,.18),run.facing*(-35+q*70),0,slash);}}
   image('rogue-player','spriteAtlas',Number(run.snapshot.discipleId.slice(1))%2===0?1:0,x-53,y-112+bob+(run.hurt>0?4:0),106,127,run.hurt>0?.6:1,moving?run.moveX*4:run.cast>0?run.facing*6:0,run.facing<0);
   if(run.trapSlow>0){panel('trap-slow-ring',x-54,y-19,108,33,'#7B425555','#E9B587',.7+Math.sin(now*9)*.16,0,17);text('trap-slow-label','迟缓',x-43,y-148,86,29,19,'#FFC6A3');}
   if(run.hurt>0)panel('player-hurt',x-45,y-102,90,107,'#E36F7077',undefined,run.hurt/.2*.24,0,45);
   if(path==='剑修'&&run.lv('sword-orbit')){const lv=run.lv('sword-orbit'),count=[0,1,2,2,3,3,5][lv],radius=lv>=4?115:83;for(let ring=0;ring<(lv>=6?2:1);ring++)for(let i=0;i<count;i++){const a=(ring?-run.orbitClock:run.orbitClock)+i*Math.PI*2/count,xx=x+Math.cos(a)*(ring?radius*.6:radius),yy=y+Math.sin(a)*(ring?radius*.6:radius),angle=a*180/Math.PI+(ring?-90:90);e.push(...swordTrail('orbit-'+ring+'-'+i,xx,yy,angle,ring?.65:.72,true,!!ring,.45));e.push(...swordElements('orbit-'+ring+'-'+i,xx,yy,angle,ring?.65:.72,false,!!ring));}}
  }
 }
 for(let i=0;i<visual.pets.length;i++){const p=visual.pets[i];if(p.active&&!run.summons.items[i].active)e.push(animalSprite('pet-retire-'+i,p.kind,5,p.x+cx,p.y+cy-p.lift,p.form==='juvenile'?52:85,p.alpha,p.pitch,p.facing<0));}
 let highFidelity=0;
 for(const b of run.bullets.items)if(b.active&&near(b.x,b.y,95)){
  const x=b.x+cx,y=b.y+cy,a=Math.atan2(b.vy,b.vx)*180/Math.PI;
  if(b.kind==='arrow'){panel('arrow-tail-'+b.id,x-35,y-4,54,7,'#E6AA7A88',undefined,.7,a,3);panel('arrow-head-'+b.id,x-9,y-8,18,16,'#D88A64','#FFE0BA',1,a,2,slash);continue;}
  const split=b.kind==='split',scale=split?SWORD_VFX.splitScale:1,gold=b.trail>=2;
  const lite=b.auxiliary||highFidelity>=SWORD_VFX.highFidelityCap;
  if(!lite)highFidelity++;
  const visible=Math.min(b.visualCount,lite?1:2);
  for(let i=0;i<visible;i++){
   const side=(i-(visible-1)/2)*(split?10:15),perp=a*Math.PI/180+Math.PI/2,xx=x+Math.cos(perp)*side,yy=y+Math.sin(perp)*side,id='flying-sword-'+b.id+'-'+i;
   const priority=(lite?.48:i?.65:1)*(Math.hypot(xx-(run.x+cx),yy-(run.y+cy))<85?.45:1),trailAlpha=Math.min(1,b.age/SWORD_VFX.trailFade)*priority;
   e.push(...swordTrail(id,xx,yy,a,scale,lite,gold,trailAlpha));
   e.push(...swordElements(id,xx,yy,a,scale,lite,gold,envelope(b.age,b.ttl,.035,.10)*(split?.65:1)*priority)); 
  }
 }
 for(const fx of run.effects.items)if(fx.active&&foreground(fx.kind)&&!warning(fx.kind)&&near(fx.x,fx.y,fx.radius))drawEffect(fx,run,cx,cy,panel,text,image,glyph,e);
 const playerIndex=e.findIndex(item=>item.id==='rogue-player');if(playerIndex>=0){const player=e.splice(playerIndex,1)[0];e.push(player);}
 for(const fx of run.effects.items)if(fx.active&&warning(fx.kind)&&(near(fx.x,fx.y,fx.radius)||near(fx.tx,fx.ty,fx.radius)))drawEffect(fx,run,cx,cy,panel,text,image,glyph,e);
 if(!options.hideNumbers)e.push(...damageLabels(run,cx,cy));
 panel('joystick-hint-ring',35,height-188,126,126,'#143A4266','#C5D9BC',.55,0,63);panel('joystick-hint-core',72,height-151,52,52,'#7CB8AA77','#E8E4BC',.65,0,26);text('joystick-hint-label','拖动移动',30,height-63,140,30,20,'#E3E5D4');
 return options.hideLabels?e.filter(item=>item.kind!=='text'):e;
}

function drawEffect(f:PathEffect,run:PathRun,cx:number,cy:number,panel:Panel,text:Label,image:Image,glyph:Glyph,e:Element[]){
 const first=e.length;rawEffect(f,run,cx,cy,panel,text,image,glyph,e);
 const warning=/warning|boss-summon/.test(f.kind),age=f.total-f.ttl;
 const ground=f.kind==='ink-pool',seal=f.kind==='scholar-seal',echo=f.kind==='scholar-echo';
 const a=warning?1:envelope(age,f.ttl,ground?.16:seal?.10:Math.min(.025,f.total*.16),ground?.25:seal?.045:Math.min(.12,f.total*.35));
 const secondary=seal&&f.owner>0||echo;
 const overlap=ground?run.effects.items.reduce((n,other)=>n+Number(other.active&&other.kind==='ink-pool'&&Math.hypot(other.x-f.x,other.y-f.y)<f.radius*.7),0):1;
 for(let i=first;i<e.length;i++){const item=e[i];item.opacity=(item.opacity??1)*a*(secondary?.65:ground?.58/Math.sqrt(Math.max(1,overlap)):1);}
}

type Panel=(id:string,x:number,y:number,w:number,h:number,fill:string,stroke?:string,opacity?:number,rotation?:number,radius?:number,points?:number[])=>void;
type Label=(id:string,value:string,x:number,y:number,w:number,h:number,size:number,color:string)=>void;
type Image=(id:string,atlas:'spriteAtlas'|'enemyAtlas'|'summonAtlas',cell:number,x:number,y:number,w:number,h:number,opacity?:number,rotation?:number,flipX?:boolean)=>void;
type Glyph=(id:string,cell:number,x:number,y:number,size:number,opacity?:number,rotation?:number)=>void;
function rawEffect(f:PathEffect,run:PathRun,cx:number,cy:number,panel:Panel,text:Label,image:Image,glyph:Glyph,e:Element[]){const x=f.x+cx,y=f.y+cy,r=f.radius,p=clamp(f.ttl/f.total),kind=f.kind;
 if(kind==='beast-tide-warning'||kind==='elite-wave-warning'){const tide=kind==='beast-tide-warning',c=tide?'#BD7D4E':'#C77278';panel('wave-warning-ring-'+f.id,x-r,y-r*.4,r*2,r*.8,'#793B3055',c,.38+.28*p,0,r*.4);for(let i=0;i<8;i++){const a=i*Math.PI/4+run.time*.4;panel('wave-warning-rune-'+f.id+'-'+i,x+Math.cos(a)*r*.75-7,y+Math.sin(a)*r*.3-13,14,26,c,'#FFE7B4',p,a*180/Math.PI,3,diamond);}text('wave-warning-word-'+f.id,tide?'兽 潮 将 至':'双 精 英 来 袭',x-r*.8,y-r*.16,r*1.6,58,32,'#FFE4B1');return;}
 if(kind==='beast-arrival'||kind==='clone-arrival'||kind==='clone-dissolve'){const clone=kind!=='beast-arrival',c=clone?'#B55F7D':'#C8A66E';panel('spawn-ring-'+f.id,x-r*.7,y-r*.3,r*1.4,r*.6,c+'55',c,p*.68,0,r*.3);for(let i=0;i<5;i++){const a=i*Math.PI*2/5+run.time;panel('spawn-shard-'+f.id+'-'+i,x+Math.cos(a)*r*.52-5,y+Math.sin(a)*r*.28-9,10,18,c,'#FFE4C2',p,a*180/Math.PI,3,diamond);}return;}
 if(kind==='trap-hit'){panel('trap-hit-ring-'+f.id,x-r,y-r*.45,r*2,r*.9,'#9B3C4E66','#FFD29C',p*.75,0,r*.45);for(let i=0;i<6;i++){const a=i*Math.PI/3;panel('trap-hit-spark-'+f.id+'-'+i,x+Math.cos(a)*r*.5-6,y+Math.sin(a)*r*.35-12,12,24,'#EAB17B','#FFE5B2',p,a*180/Math.PI,3,slash);}return;}
 if(kind==='clone-pounce'){const a=Math.atan2(f.ty-f.y,f.tx-f.x)*180/Math.PI;panel('clone-pounce-trail-'+f.id,x-r*.6,y-r*.13,r*1.2,r*.26,'#AA536B88','#F5BAAC',p*.75,a,13,slash);panel('clone-pounce-impact-'+f.id,f.tx+cx-35,f.ty+cy-35,70,70,'#9C435966','#FFD0AE',p*.55,0,35);return;}
 if(scholarEffect(f,run,cx,cy,panel,glyph,e))return;
 if(beastEffect(f,run,cx,cy,panel,e))return;
 if(kind==='sword-trail'){e.push(...swordTrail('retired-trail-'+f.id,x,y,Math.atan2(f.ty,f.tx)*180/Math.PI,1,false,f.owner>=2,p*.55));return;}
 if(kind==='artifact-field'||kind==='artifact-field-open'){panel('artifact-field-'+f.id,x-r,y-r,r*2,r*2,'#365C7270','#E7D5A3',kind==='artifact-field'?.24:.6,0,r);panel('artifact-field-core-'+f.id,x-r*.68,y-r*.68,r*1.36,r*1.36,'#B4D4C833','#F8E9C1',.35*p,0,r*.68);text('artifact-field-word-'+f.id,'山 河',x-r*.55,y-25,r*1.1,50,36,'#F7E5AD');return;}
 if(kind==='artifact-seal'||kind==='artifact-book'||kind==='artifact-echo'){panel('artifact-script-'+f.id,x-r,y-r,r*2,r*2,'#34455477','#F4DDA7',.45*p,0,r);text('artifact-script-word-'+f.id,kind==='artifact-book'?'天书':kind==='artifact-echo'?'回响':'敕',x-r*.65,y-r*.52,r*1.3,r,kind==='artifact-book'?38:52,'#FFF0B9');return;}
 if(kind==='artifact-zhaxian'||kind==='artifact-sword-array'){panel('artifact-sword-halo-'+f.id,x-r,y-r,r*2,r*2,'#6DC2B055','#F8E7AE',.6*p,0,r);for(let i=0;i<6;i++){const a=i*Math.PI/3+run.time*3;panel('artifact-sword-'+f.id+'-'+i,x+Math.cos(a)*r*.58-8,y+Math.sin(a)*r*.58-35,16,70,'#CBF3E8','#FFF8D5',p,a*180/Math.PI,3,slash);}return;}
 if(kind==='artifact-stampede'||kind==='artifact-bell'||kind==='artifact-mythic'||kind==='artifact-mythic-strike'){panel('artifact-beast-halo-'+f.id,x-r,y-r,r*2,r*2,'#5DAA8688','#F3D69C',.55*p,0,r);text('artifact-beast-word-'+f.id,kind==='artifact-bell'?'万兽':kind==='artifact-mythic'?'山海':kind==='artifact-stampede'?['狼','鹰','狐','鹿'][f.owner%4]:'灵兽',x-r*.7,y-r*.35,r*1.4,r*.7,36,'#FFF0B5');return;}
 if(kind==='elite-intro'){const spread=1-p;panel('elite-intro-ring-'+f.id,x-r*(.4+spread*.6),y-r*.35*(.4+spread*.6),r*2*(.4+spread*.6),r*.7*(.4+spread*.6),'#93704233','#F0D391',p*.7,0,r*.4);for(let i=0;i<4;i++){const a=i*Math.PI/2+run.time;panel('elite-entry-seal-'+f.id+'-'+i,x+Math.cos(a)*r*.58-9,y+Math.sin(a)*r*.3-14,18,28,'#D7B76A','#FFE6AA',p,a*180/Math.PI,3,diamond);}text('elite-intro-label-'+f.id,'精 英 来 袭',x-r,y-r*.32,r*2,r*.6,31,'#FFE2A8');return;}
 if(kind==='elite-hit'){for(let i=0;i<3;i++){const a=i*Math.PI/3-.5;panel('elite-hit-mark-'+f.id+'-'+i,x+Math.cos(a)*r*.35-20,y+Math.sin(a)*r*.32-2,40,4,'#FBE7BD','#FFF7DE',p*.85,a*180/Math.PI,2,slash);}return;}
 if(kind==='elite-slam'){panel('elite-slam-wave-'+f.id,x-r,y-r*.32,r*2,r*.64,'#A5764733','#F1CC8C',p*.8,0,r*.32);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;panel('elite-slam-chip-'+f.id+'-'+i,x+Math.cos(a)*r*(1-p*.4)-5,y+Math.sin(a)*r*.35*(1-p*.4)-9,10,18,'#BB9965','#F6DCA2',p,a*180/Math.PI,2,diamond);}return;}
 if(kind==='archer-warning'){const dx=f.tx-f.x,dy=f.ty-f.y,len=Math.min(300,Math.hypot(dx,dy)),a=Math.atan2(dy,dx)*180/Math.PI;panel('archer-aim-'+f.id,x,y-3,len,6,'#D89B7888','#F6D1A9',p*.7,a,3,slash);panel('archer-point-'+f.id,x-12,y-12,24,24,'#E4A77599','#FDE2BB',p,0,12);return;}
 if(kind==='dew-pickup'||kind==='elite-reward'||kind==='elite-orb-pickup'){for(let i=0;i<7;i++){const a=i*Math.PI*2/7+run.time*3;panel('reward-particle-'+f.id+'-'+i,x+Math.cos(a)*r*(1-p*.35)-4,y+Math.sin(a)*r*(1-p*.35)-7,8,14,kind==='dew-pickup'?'#9BE8B4':'#E9D790','#F4F4C9',p,a*180/Math.PI,4);}panel('reward-wave-'+f.id,x-r*(1-p),y-r*(1-p),r*2*(1-p),r*2*(1-p),'#69DCA644',kind==='dew-pickup'?'#B8F5C7':'#E9CF83',p*.8,0,r*(1-p));return;}
 if(kind.startsWith('beast-')||kind==='pet-hit'||kind==='wolf-claw'||kind==='fox-spell'||kind==='eagle-dive'||kind==='turtle-guard'||kind==='deer-heal'||kind==='claw-hit'){for(let i=0;i<4;i++){const a=i*Math.PI/2+run.time*2;panel('beast-rune-'+f.id+'-'+i,x+Math.cos(a)*r*.55-8,y+Math.sin(a)*r*.55-15,16,30,'#9DDCC3','#F8E7BA',p,a*180/Math.PI,4,slash);}panel('beast-ring-'+f.id,x-r,y-r,r*2,r*2,'#58B79E44','#D5E8B9',p*.37,0,r);if(kind==='beast-stampede')text('stampede-word-'+f.id,'万兽',x-75,y-37,150,74,43,'#F7E9BE');return;}
 if(kind==='charge-warning'){const dx=f.tx-f.x,dy=f.ty-f.y,len=Math.hypot(dx,dy),a=Math.atan2(dy,dx)*180/Math.PI,midX=(f.x+f.tx)/2+cx,midY=(f.y+f.ty)/2+cy,urgency=1-p,pulse=.67+Math.sin(run.time*18)*.12;panel('charge-lane-'+f.id,midX-len/2,midY-55,len,110,'#8F302F44','#FFB993',pulse, a,14);panel('charge-edge-a-'+f.id,midX-len/2,midY-55,len,6,'#E5735C','#FFE0AE',.65+urgency*.3,a,2);panel('charge-edge-b-'+f.id,midX-len/2,midY+49,len,6,'#E5735C','#FFE0AE',.65+urgency*.3,a,2);for(let i=0;i<4;i++){const t=(i+.5)/4;panel('charge-chevron-'+f.id+'-'+i,f.x+cx+dx*t-13,f.y+cy+dy*t-12,26,24,'#EBA484','#FFE7BE',.55+urgency*.38,a,3,slash);}panel('charge-start-'+f.id,x-r,y-r,r*2,r*2,'#6D292F33','#FFD29B',.4+urgency*.4,0,r);panel('charge-target-'+f.id,f.tx+cx-36,f.ty+cy-36,72,72,'#9D413844','#FFF0B8',.45+urgency*.4,0,36);return;}
 if(kind==='rock-warning'){const urgency=1-p,inner=r*(.18+.82*p);panel('rock-warning-'+f.id,x-r,y-r,r*2,r*2,'#8A343944','#FFCA9A',.5+urgency*.35,0,r);panel('rock-countdown-'+f.id,x-inner,y-inner,inner*2,inner*2,'#A4514544','#FFF0BC',.55+urgency*.35,0,inner);for(let i=0;i<5;i++){const a=i*Math.PI*2/5+f.id,dx=Math.cos(a)*r*.47,dy=Math.sin(a)*r*.47;panel('rock-crack-'+f.id+'-'+i,x+dx-3,y+dy-14,6,28,'#DB9B76','#FFE0AA',.55+urgency*.35,a*180/Math.PI,2,slash);}panel('rock-center-'+f.id,x-7,y-7,14,14,'#F1BF8B','#FFF2CA',.68+urgency*.3,0,7,diamond);return;}
 if(kind==='boss-summon'){const size=r*(.55+.45*p);panel('summon-warning-'+f.id,x-size,y-size*.55,size*2,size*1.1,'#804C7366','#E7B9DE',.35+.35*p,0,size*.55);panel('summon-core-'+f.id,x-r*.22,y-r*.22,r*.44,r*.44,'#C994D099','#FFE4D9',p,0,r*.22);for(let i=0;i<4;i++){const a=i*Math.PI/2+run.time*3;panel('summon-rune-'+f.id+'-'+i,x+Math.cos(a)*r*.7-6,y+Math.sin(a)*r*.38-9,12,18,'#E4B9DD','#FFF2DA',p,a*180/Math.PI,4,diamond);}text('summon-label-'+f.id,'召',x-r*.35,y-r*.36,r*.7,r*.7,Math.max(24,r*.48),'#FFF0D4');return;}
 if(kind==='sword-hit'||kind==='sword-pierce-hit'||kind==='orbit-slash'){
  const hitScale=kind==='orbit-slash'?1:r>29?1.28:1,alpha=1,reach=r*hitScale;
  for(let i=0;i<2;i++)panel('cross-slash-'+f.id+'-'+i,x-reach*.78,y-2.5,reach*1.56,5,i?'#A9F3EA':'#F8F6E8',undefined,alpha,i?52:-52,2,slash);
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3+f.id;panel('sword-spark-'+f.id+'-'+i,x+Math.cos(a)*reach*.62-2,y+Math.sin(a)*reach*.62-2,4,4,kind==='sword-pierce-hit'?'#EAD99E':'#C9FFF2',undefined,alpha,0,2,diamond);}return;
 }
 if(kind==='sword-cast'||kind==='sword-array'){
  const count=kind==='sword-array'?12:Math.max(1,Math.min(5,[1,2,3,4,5,5,5][run.lv('sword-count')])),a0=Math.atan2(run.castTargetY-run.y,run.castTargetX-run.x),show=Math.min(1,(1-p)*7)*Math.min(1,p*5);
  for(let i=0;i<count;i++){const a=a0+(i-(count-1)/2)*(kind==='sword-array'?.45:.28),ring=kind==='sword-array'?r*.62:r*.35,xx=x-Math.cos(a0)*ring+Math.cos(a+Math.PI/2)*(i-(count-1)/2)*12,yy=y-Math.sin(a0)*ring+Math.sin(a+Math.PI/2)*(i-(count-1)/2)*12;e.push(...swordElements('array-sword-'+f.id+'-'+i,xx,yy,a*180/Math.PI,.6,kind!=='sword-array',kind==='sword-array',show));}
  panel('array-ring-'+f.id,x-r*.65,y-r*.65,r*1.3,r*1.3,'#00000000',kind==='sword-array'?'#E8D6A1':'#86CBC5',show*.45,0,r*.65);return;
 }
 if(kind==='sword-split'){for(let i=0;i<6;i++){const a=i*Math.PI/3;panel('split-lotus-'+f.id+'-'+i,x+Math.cos(a)*r*.38-14,y+Math.sin(a)*r*.38-2,28,4,'#E8FCF5',undefined,p*.7,a*180/Math.PI,2,slash);}return;}
 if(kind==='arrival'||kind==='level'){const gold=kind==='level';panel('arrival-ring-'+f.id,x-r*(1-p*.3),y-r*.35,r*2*(1-p*.3),r*.7,'#72BBA344',gold?'#F4D993':'#C1EED0',p*.65,0,r*.35);for(let i=0;i<8;i++){const a=i*Math.PI/4+run.time;panel('arrival-spirit-'+f.id+'-'+i,x+Math.cos(a)*r*.68-4,y+Math.sin(a)*r*.44-12,8,24,gold?'#EDCC8E':'#93DDC0','#F8F1CD',p,a*180/Math.PI,3,diamond);}return;}
 if(kind==='death'){for(let i=0;i<5;i++){const a=i*Math.PI*2/5+f.id;panel('death-dust-'+f.id+'-'+i,x+Math.cos(a)*r*(1-p)-9,y+Math.sin(a)*r*(1-p)-6,18,12,'#839E8B88','#D3C8A4',p*.6,a*180/Math.PI,6);}return;}
 if(kind==='heal'||kind==='shield-hit'||kind==='burst'){const base=kind==='burst'?'#D3A46A':kind==='shield-hit'?'#9ACBBE':'#89D7A1';panel('life-ring-'+f.id,x-r*.65,y-r*.65,r*1.3,r*1.3,base+'44','#E6F0C2',p*.55,0,r*.65);for(let i=0;i<6;i++){const a=i*Math.PI/3+run.time*2;panel('life-shard-'+f.id+'-'+i,x+Math.cos(a)*r*.52-5,y+Math.sin(a)*r*.52-9,10,18,base,'#F4E9C0',p,a*180/Math.PI,3,diamond);}return;}
 if(kind==='boss-arrival'){panel('boss-arrival-ring-'+f.id,x-r,y-r*.52,r*2,r*1.04,'#482B3099','#D99A6D',p*.7,0,r*.55);for(let i=0;i<8;i++){const a=i*Math.PI/4+run.time;panel('boss-sigil-'+f.id+'-'+i,x+Math.cos(a)*r*.78-11,y+Math.sin(a)*r*.44-21,22,42,'#9A554A','#E6BA85',p,a*180/Math.PI,3,slash);}return;}
 if(kind==='boss-phase'||kind==='boss-roar'){const phase=kind==='boss-phase',spread=1-p;panel('boss-roar-ring-'+f.id,x-r*(.55+spread*.65),y-r*.38*(.55+spread*.65),r*2*(.55+spread*.65),r*.76*(.55+spread*.65),phase?'#8C343B66':'#874F4044','#F2BD88',p*.8,0,r*.48);for(let i=0;i<6;i++){const a=i*Math.PI/3+run.time*.6;panel('boss-roar-shard-'+f.id+'-'+i,x+Math.cos(a)*r*.57-7,y+Math.sin(a)*r*.34-19,14,38,'#D47864','#FFE0AA',p*.8,a*180/Math.PI,3,slash);}if(phase)text('boss-phase-name-'+f.id,'妖 气 狂 涌',x-r,y-r*.75,r*2,46,30,'#FFE0AA');return;}
 if(kind==='charge'){const tx=f.tx+cx,ty=f.ty+cy,dx=tx-x,dy=ty-y,len=Math.hypot(dx,dy),a=Math.atan2(dy,dx)*180/Math.PI;panel('charge-trail-'+f.id,(x+tx)/2-len/2,(y+ty)/2-20,len,40,'#E0A47788','#FFE3A6',p*.75,a,14);for(let i=0;i<4;i++){const t=(i+1)/5,px=x+dx*t,py=y+dy*t;panel('charge-afterimage-'+f.id+'-'+i,px-25,py-34,50,68,'#B35B5066','#F3C992',p*(.3+i*.14),a,20);}panel('charge-impact-'+f.id,tx-r*.7,ty-r*.7,r*1.4,r*1.4,'#DC8A6866','#FFE5AC',p*.8,0,r*.7);return;}
 if(kind==='rock-impact'){for(let i=0;i<7;i++){const a=i*Math.PI*2/7+f.id;panel('impact-shard-'+f.id+'-'+i,x+Math.cos(a)*r*(1-p)-10,y+Math.sin(a)*r*(1-p)-15,20,30,'#98816A','#D8C49B',p,a*180/Math.PI,3,diamond);}panel('impact-ground-'+f.id,x-r*.7,y-r*.22,r*1.4,r*.44,'#845E4966','#CE9D79',p*.44,0,r*.22);return;}
 if(kind==='sword-cast'||kind==='sword-array'||kind==='sword-split'||kind==='sword-hit'||kind==='orbit-slash'||kind==='orbit-wave'){const n=kind==='sword-array'?9:5;for(let i=0;i<n;i++){const a=i*Math.PI*2/n+run.time*2;panel('sword-flare-'+f.id+'-'+i,x+Math.cos(a)*r*.7-5,y+Math.sin(a)*r*.7-21,10,42,'#C1F4E8','#FFF3CE',p,a*180/Math.PI,2,slash);}panel('sword-ring-'+f.id,x-r,y-r,r*2,r*2,'#77CBBE22','#D9EFE2',p*.4,0,r);return;}
 panel('fx-'+f.id,x-r,y-r,r*2,r*2,'#9BD7BB44','#EEE2B3',p*.45,0,r);
}




