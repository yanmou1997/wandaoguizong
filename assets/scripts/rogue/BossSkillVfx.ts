import {BossSkillArt,Element} from '../ui/HomeView';
import {PathEffect,PathRun} from './PathRun';

const TAU=Math.PI*2;
const clamp=(n:number)=>Math.max(0,Math.min(1,n));

/** Hand-authored timing and composition for the painted BOSS attack sprites. Damage stays in PathRun. */
export function bossSkillElements(f:PathEffect,run:PathRun,cx:number,cy:number):Element[]|null{
 const kind=f.kind;
 if(!/^(tiger|dragon|bone|ancient|tribulation|final)-/.test(kind))return null;
 const e:Element[]=[],x=f.x+cx,y=f.y+cy,r=f.radius,t=clamp(1-f.ttl/f.total),p=1-t;
 const art=(name:string,image:BossSkillArt,px:number,py:number,w:number,h:number,opacity=1,rotation=0)=>e.push({id:`${name}-${f.id}`,kind:'image',image,x:px-w/2,y:py-h/2,w,h,fit:'contain',opacity,rotation});
 const mark=(name:string,px=x,py=y,rr=r,color='#FFE4C4',opacity=.65)=>e.push({id:`${name}-${f.id}`,kind:'panel',x:px-rr,y:py-rr,w:rr*2,h:rr*2,radius:rr,fill:'#00000000',stroke:color,strokeWidth:2,opacity});
 const label=(name:string,value:string,py:number,color='#FFF2D9')=>e.push({id:`${name}-${f.id}`,kind:'text',text:value,x:x-r*1.6,y:py,w:r*3.2,h:32,size:19,color,align:'center'});
 const phase=/impact|burst|blast|cleared/.test(kind);

 if(kind==='tiger-pounce-warning'||kind==='tiger-pounce-impact'){
  const dx=f.tx-f.x,dy=f.ty-f.y,length=Math.hypot(dx,dy),angle=Math.atan2(dy,dx)*180/Math.PI,active=kind.endsWith('impact');
  const advance=active?.25+t*.42:.5,px=x+dx*advance,py=y+dy*advance;
  if(!active)mark('tiger-target',f.tx+cx,f.ty+cy,Math.max(29,r*.46),'#B4FFF4',.48+t*.38);
  art('tiger-lane','vfxTigerClaw',px,py,Math.max(r*2.5,length*(active?.68:1.04)),r*(active?2.7:2.25),active?.96*p:.42+t*.37,angle);
  if(active)art('tiger-claw-afterimage','vfxTigerClaw',x+dx*.47,y+dy*.47,Math.max(r*2.5,length*.65),r*2.3,.26*p,angle);
  else label('tiger-pounce-name','裂空三连扑',py-r-36,'#D2FFFF');
  return e;
 }
 if(kind==='tiger-roar-warning'||kind==='tiger-roar-impact'){
  const angle=Math.atan2(f.ty-f.y,f.tx-f.x),active=kind.endsWith('impact'),px=x+Math.cos(angle)*r*.58,py=y+Math.sin(angle)*r*.58;
  if(!active)mark('tiger-roar-target',px,py,r*.75,'#ACFAFF',.34+t*.35);
  art('tiger-roar-sector','vfxTigerRoar',px,py,r*(active?2.65:2.35),r*(active?2.05:1.82),active?.94*p:.34+t*.43,angle*180/Math.PI+180);
  if(active)art('tiger-roar-echo','vfxTigerRoar',px+Math.cos(angle)*r*.24,py+Math.sin(angle)*r*.24,r*2.3,r*1.8,.3*p,angle*180/Math.PI+180);
  else label('tiger-roar-name','山君怒啸',y-r-38,'#D5FFFF');
  return e;
 }
 if(kind==='tiger-phase'){
  art('tiger-phase-claw','vfxTigerClaw',x,y,r*1.9,r*1.35,.78*p,Math.sin(run.time*9)*10);
  label('tiger-phase-name','双影裂魂',y-r*.85,'#DBFFFF');return e;
 }
 if(kind==='dragon-lane-warning'||kind==='dragon-lane-impact'){
  const dx=f.tx-f.x,dy=f.ty-f.y,length=Math.hypot(dx,dy),angle=Math.atan2(dy,dx)*180/Math.PI,active=kind.endsWith('impact'),px=x+dx*.5,py=y+dy*.5;
  if(!active)mark('dragon-lane-target',f.tx+cx,f.ty+cy,Math.max(28,r*.42),'#FFCF99',.4+t*.36);
  art('dragon-lane','vfxDragonFlame',px,py,Math.max(length*1.16,r*2.2),r*(active?2.3:1.85),active?.97*p:.4+t*.38,angle);
  if(active)art('dragon-flame-echo','vfxDragonFlame',px,py,Math.max(length*1.08,r*2.1),r*2.05,.27*p,angle);
  else if(f.owner===1)label('dragon-lane-name','焚鳞封脉',py-r-38,'#FFE7B0');
  return e;
 }
 if(kind==='dragon-shadow-warning'||kind==='dragon-orb-warning'||kind==='dragon-impact'){
  const orb=kind==='dragon-orb-warning',active=kind==='dragon-impact';
  if(!active)mark('dragon-mark',x,y,r,'#FFBD8A',.43+t*.37);
  art('dragon-mark-inner','vfxDragonOrb',x,y,r*(active?2.7:orb?1.72:1.5),r*(active?2.7:orb?1.72:1.5),active?.98*p:orb?.53+t*.36:.35+t*.3,run.time*(orb?24:10));
  if(active)art('dragon-orb-burst','vfxDragonFlame',x,y,r*2.25,r*.95,.65*p,run.time*55);
  if(orb)label('dragon-orb-name','吞 天 炼 珠',y-r-44,'#FFE6AE');
  return e;
 }

 if(kind==='bone-spike-warning'||kind==='bone-spike-impact'){
  if(!phase){mark('bone-spike-mark',x,y,r,'#F3A38E',.55+t*.35);art('bone-cracking-earth','vfxLavaFissure',x,y+r*.28,r*1.8,r*.62,.45+t*.25);art('bone-rising-tips','vfxBoneSpikes',x,y+r*.05,r*1.85,r*1.85,.48+t*.28);label('bone-spike-label','白骨王座 · 离开骨刺',y-r-34);}
  else{art('bone-spike-afterimage','vfxBoneSpikes',x,y-r*.2,r*3.7,r*3.7,p*.28);art('bone-spike-eruption','vfxBoneSpikes',x,y-r*(.1+.45*t),r*(3.05+.45*t),r*(3.05+.45*t),.98*p);}
  return e;
 }
 if(kind==='bone-lantern-warning'){
  for(let i=0;i<3;i++){const a=i*TAU/3+run.time*.34,px=x+Math.cos(a)*r*.77,py=y+Math.sin(a)*r*.55;art(`bone-lantern-warning-${i}`,'vfxBoneLantern',px,py,r*.7,r*.7,.36+t*.52,a*180/Math.PI*.08);}
  label('bone-lantern-title','冥 灯 巡 魂',y-r-44,'#FFE1C9');return e;
 }
 if(kind==='bone-collapse-warning'||kind==='bone-collapse-impact'){
  const safe=Math.atan2(f.ty-f.y,f.tx-f.x),count=10;
  for(let i=0;i<count;i++){const a=i*TAU/count;if(Math.cos(a-safe)>=Math.cos(Math.PI/5))continue;const px=x+Math.cos(a)*r*.64,py=y+Math.sin(a)*r*.64;art(`bone-collapse-sector-${i}`,'vfxLavaFissure',px,py,r*.9,r*.34,phase?.84*p:.32+t*.36,(a+Math.PI/2)*180/Math.PI);}
  mark('bone-collapse-safe',x+Math.cos(safe)*r*.72,y+Math.sin(safe)*r*.72,31,'#BDFFE1',.85);
  if(!phase)label('bone-collapse-title','熔界崩塌 · 寻找缺口',y-r-40);return e;
 }
 if(kind==='bone-recovery'){art('bone-recovery-ember','vfxLavaFissure',x,y,r*1.5,r*.55,.55*p);return e;}

 if(kind==='ancient-pillar-warning'||kind==='ancient-pillar-impact'){
  if(!phase){mark('ancient-strike-ground',x,y,r,'#E4B8FF',.55+t*.35);art('ancient-locking-array','vfxAncientArray',x,y,r*2.15,r*1.75,.66+t*.27,run.time*15);label('ancient-strike-label','镇天破枢 · 引向阵柱',y-r-40,'#F6DEFF');}
  else{art('ancient-bolt-echo','vfxAncientLightning',x,y-r*(1.15-.32*t),r*1.9,r*3.35,.32*p);art('ancient-strike-lightning','vfxAncientLightning',x,y-r*(1.28-.4*t),r*2.55,r*4.15,.98*p);art('ancient-shattered-seal','vfxAncientArray',x,y,r*1.65,r*1.2,.65*p,run.time*40);}
  return e;
 }
 if(kind==='ancient-core-exposed'||kind==='ancient-pillar-break'||kind==='ancient-cleanse'||kind==='ancient-point-cleared'){
  art('ancient-liberated-core','vfxAncientArray',x,y,r*(1.25+.4*t),r*(1.25+.4*t),.82*p,run.time*26);if(kind==='ancient-core-exposed')label('ancient-exposed-label','核心暴露 · 全力攻击',y-r-36,'#FFFFFF');return e;
 }
 if(kind==='ancient-curse'||kind==='ancient-curse-burst'||kind==='ancient-array-blast'){
  const blast=kind!=='ancient-curse';art('ancient-curse-trail','vfxAncientCurse',x-r*.16,y-r*.12,r*(blast?2.4:1.55),r*(blast?1.75:1.15),blast?.3*p:.23,-Math.sin(run.time*8)*9);art('ancient-curse-shadow','vfxAncientCurse',x,y,r*(blast?2.2:1.7),r*(blast?1.55:1.2),blast?.85*p:.78,Math.sin(run.time*8)*9);if(blast)art('ancient-curse-fracture','vfxAncientArray',x,y,r*1.55,r*1.3,.68*p,run.time*35);return e;
 }

 if(kind==='tribulation-vortex-warning'||kind==='tribulation-vortex'){
  const active=kind==='tribulation-vortex';mark('tribulation-vortex-outer',x,y,r,'#B8EBFF',active?.5:.5+t*.3);art('tribulation-vortex-body','vfxThunderVortex',x,y,r*(active?2.2:1.9),r*(active?1.85:1.6),active?.88:.58+t*.3,run.time*(active?80:25));if(active)art('tribulation-vortex-foam','vfxThunderVortex',x,y,r*1.55,r*1.3,.22,-run.time*55);else label('tribulation-vortex-label','云海吞噬 · 逆向挣脱',y-r-39,'#D7F6FF');return e;
 }
 if(kind==='tribulation-thunder-warning'||kind==='tribulation-thunder-impact'){
  if(!phase){mark('tribulation-thunder-ground',x,y,r,'#C9F3FF',.55+t*.35);art('tribulation-cloud-charge','vfxThunderStrike',x,y-r*.35,r*1.75,r*2.5,.52+t*.35);}
  else{art('tribulation-thunder-echo','vfxThunderStrike',x-r*.18,y-r*(1.2-.4*t),r*2.05,r*3.5,.35*p);art('tribulation-thunder-bolt','vfxThunderStrike',x,y-r*(1.3-.45*t),r*2.75,r*4.2,.98*p);}
  return e;
 }
 if(kind==='tribulation-wave-warning'||kind==='tribulation-wave-impact'||kind==='tribulation-rift-warning'||kind==='tribulation-rift'){
  const active=kind.endsWith('impact')||kind==='tribulation-rift',rift=kind.includes('rift'),dx=f.tx-f.x,dy=f.ty-f.y,length=Math.hypot(dx,dy),angle=Math.atan2(dy,dx)*180/Math.PI,count=Math.min(5,Math.max(1,Math.ceil(length/240)));
  if(!active)mark('tribulation-lane',x+dx/2,y+dy/2,Math.max(r,Math.min(length*.34,175)),'#B5EDFF',.24+t*.3);
  for(let i=0;i<count;i++){const q=(i+.5)/count,px=x+dx*q,py=y+dy*q;art(`tribulation-${rift?'rift':'wave'}-crest-${i}`,rift?'vfxThunderStrike':'vfxThunderWave',px,py,length/count*1.25,rift?r*2.8:r*2.6,active?.9:.52+t*.3,rift?angle+90:angle);}
  if(!active&&!rift&&f.owner===1)label('tribulation-wave-title','天劫涌浪 · 连续三道',y-r-40,'#D7F7FF');return e;
 }
 if(kind==='tribulation-phase'||kind==='tribulation-recovery'){
  art('tribulation-awakening','vfxThunderVortex',x,y,r*1.65,r*1.45,.7*p,run.time*45);if(kind==='tribulation-phase')label('tribulation-phase-title',run.tribulationFinalShown?'天 劫 真 身':'雷 渊 觉 醒',y-r-43,'#E9FAFF');return e;
 }

 if(kind==='final-strike-warning'){
  mark('final-strike',x,y,r,'#FFE4B9',.35+t*.38);art('final-sword-approach','vfxCelestialSword',x+r*.18,y-r*(1.35-.84*t),r*(2.15+.7*t),r*(2.15+.7*t),.45+t*.52);label('final-strike-label','天君剑势',y-r-35);return e;
 }
 if(kind==='final-rage'){art('final-rage-corruption','vfxVoidCorruption',x,y,r*(1.4+.6*t),r*(1.2+.5*t),.85*p,run.time*10);label('final-rage-title','归 墟 魔 相',y-r-48,'#FFD3AC');return e;}
 if(kind==='final-gate-cleared'){art('final-gate-burst','vfxCelestialWheel',x,y,r*2,r*1.75,.85*p,run.time*48);return e;}
 if(kind==='final-ring-impact'){for(let i=0;i<6;i++){const a=i*TAU/6,rr=r*.72;art(`final-ring-blade-${i}`,'vfxCelestialWheel',x+Math.cos(a)*rr,y+Math.sin(a)*rr,r*.42,r*.42,.78*p,a*180/Math.PI);}return e;}
 if(kind==='final-beat-impact'){art('final-beat-sword','vfxCelestialSword',x,y-r*.2,r*1.8,r*1.8,.9*p);return e;}
 return null;
}
