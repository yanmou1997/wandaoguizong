import {DISCIPLE_PORTRAITS} from '../assets/scripts/disciple/DiscipleAppearance';
import {StartupProgress,startupRetryBounds} from '../assets/scripts/ui/StartupView';
import {drawStartupCanvas} from '../assets/scripts/ui/StartupCanvas';
import {ROSTER_ART} from '../assets/scripts/disciple/RosterArt';
import {POWER_FONT_SIZE,POWER_GLYPHS,powerTextWidth} from '../assets/scripts/ui/PowerFontData';
import {selectionMotion} from '../assets/scripts/ui/SelectionMotion';
import { HomeController } from '../assets/scripts/home/HomeController';
import { SafeAreaAdapter } from '../assets/scripts/ui/SafeAreaAdapter';
import { Element, iconLines } from '../assets/scripts/ui/HomeView';
import {alchemyIconCrop} from '../assets/scripts/alchemy/AlchemyIcons';
const canvas=document.querySelector('canvas')!;
const ctx=canvas.getContext('2d')!;
const root=document.querySelector<HTMLElement>('#game')!;
const controls=document.querySelector<HTMLElement>('#controls')!;
const params=new URLSearchParams(location.search);
if(params.has('full')) root.style.width='100vw';
const images: Record<string,HTMLImageElement>={};
let arenaCache:HTMLCanvasElement|null=null;
// Access localStorage inside the adapter so privacy/security errors are handled by the store.
const model=new HomeController(1334,56,32,{getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)});
const music=new Audio('/assets/gameplay-art/home/audio/mountain.wav'),chime=new Audio('/assets/gameplay-art/home/audio/chime.wav');music.loop=true;music.volume=.3;chime.volume=.4;
music.preload='none';chime.preload='none';
const combatAudio=Object.fromEntries(['sword','scholar','warning'].map(key=>{const audio=new Audio('/assets/gameplay-art/home/audio/combat-'+key+'.wav');audio.preload='none';audio.volume=key==='warning'?.35:.18;return [key,audio];}));
let audioUnlocked=false;
function audioAction(){audioUnlocked=true;if(model.sound){chime.currentTime=0;void chime.play().catch(()=>{});}if(model.music)void music.play().catch(()=>{});else music.pause();}
document.addEventListener('visibilitychange',()=>{if(document.hidden)music.pause();else if(audioUnlocked&&model.music)void music.play().catch(()=>{});});
let released='',releasedAt=0;let joy:{x:number;y:number;dx:number;dy:number}|null=null;let swipe:{x:number;y:number}|null=null;
let exploreSwipe:{id:number;startY:number;lastY:number;dragging:boolean}|null=null;
let explorationClickBlockedUntil=0;
let dungeonClickBlockedUntil=0;let dungeonSwipe:{id:number;startX:number;startY:number}|null=null;
let suppressClick=false;const keys=new Set<string>();
let elements:Element[]=[], pressed='',pressTime=0,modalTime=0,toastTime=0,lastModal=false,lastToast='';
function rebuild() {
  elements=model.layout();
  if(model.modal&&!lastModal)modalTime=performance.now();
  if(model.toast!==lastToast)toastTime=performance.now();
  lastModal=!!model.modal;lastToast=model.toast;
  controls.replaceChildren();
  for(const item of elements.filter(e=>e.action)) {
    const button=document.createElement('button');
    button.dataset.action=item.action;button.dataset.id=item.id;
    const label=elements.find(e=>e.kind==='text'&&e.x>=item.x&&e.y>=item.y&&e.x+e.w<=item.x+item.w&&e.y+e.h<=item.y+item.h);
    button.setAttribute('aria-label',item.id==='guide'?'首席弟子':item.text??label?.text??item.id);
    const originalHit=item.hit??item,clip=item.clipArea;
    const hit=clip?{x:Math.max(originalHit.x,clip.x),y:Math.max(originalHit.y,clip.y),w:Math.max(0,Math.min(originalHit.x+originalHit.w,clip.x+clip.w)-Math.max(originalHit.x,clip.x)),h:Math.max(0,Math.min(originalHit.y+originalHit.h,clip.y+clip.h)-Math.max(originalHit.y,clip.y))}:originalHit;
    if(!hit.w||!hit.h)continue;
    button.style.cssText=`left:${hit.x/750*100}%;top:${hit.y/model.height*100}%;width:${hit.w/750*100}%;height:${hit.h/model.height*100}%`;
    button.disabled=!!item.disabled||!model.isActionAllowed(item.action!);
    if(item.action==='blocked')button.tabIndex=-1;
    button.onpointerdown=()=>{pressed=item.id;pressTime=performance.now();};
    button.onpointerup=button.onpointercancel=()=>{released=pressed;releasedAt=performance.now();pressed='';};
    button.onpointerleave=()=>{pressed='';};
    button.onclick=()=>{if(suppressClick||Date.now()<explorationClickBlockedUntil||item.id.startsWith('dungeon-card-')&&Date.now()<dungeonClickBlockedUntil){suppressClick=false;return;}model.activate(item.action!);if(item.action!=='blocked')audioAction();};
    controls.appendChild(button);
  }
}
model.onChange=rebuild;
function resize(){
  const rect=root.getBoundingClientRect();
  const wx=params.has('capsule')?{getWindowInfo:()=>({windowWidth:rect.width,windowHeight:rect.height,safeArea:{top:44,bottom:rect.height-34}}),getMenuButtonBoundingClientRect:()=>({bottom:88})}:undefined;
  const safe=SafeAreaAdapter.measure(rect.width,rect.height,wx);
  model.height=safe.height;model.top=safe.top;model.bottom=safe.bottom;
  canvas.width=750;canvas.height=Math.round(safe.height);rebuild();
}
function round(x:number,y:number,w:number,h:number,r:number){ctx.beginPath();ctx.roundRect(x,y,w,h,Math.max(0,Math.min(r,Math.abs(w)/2,Math.abs(h)/2)));}
function paintSkin(image:HTMLImageElement,x:number,y:number,w:number,h:number){
  const edge=16,source=96,center=source-edge*2,dw=Math.min(edge,w/3),dh=Math.min(edge,h/3);
  const sx=[0,edge,source-edge],sy=[0,edge,source-edge],sw=[edge,center,edge],sh=[edge,center,edge];
  const dx=[x,x+dw,x+w-dw],dy=[y,y+dh,y+h-dh],ww=[dw,w-2*dw,dw],hh=[dh,h-2*dh,dh];
  for(let row=0;row<3;row++)for(let col=0;col<3;col++)if(ww[col]>0&&hh[row]>0)ctx.drawImage(image,sx[col],sy[row],sw[col],sh[row],dx[col],dy[row],ww[col],hh[row]);
}
function paint(item:Element,time:number,button?:Element) {
  ctx.save();ctx.globalAlpha=item.opacity??1;
  if(item.clipArea){const c=item.clipArea;ctx.beginPath();ctx.rect(c.x,c.y,c.w,c.h);ctx.clip();}
  if(item.id.startsWith('modal-'))ctx.globalAlpha*=Math.min(1,(time-modalTime)/180);
  if(item.id.startsWith('toast-'))ctx.globalAlpha*=Math.min(1,(time-toastTime)/180,(model.toastUntil-Date.now())/200);
  if(button && item.x>=button.x && item.y>=button.y && item.x+item.w<=button.x+button.w && item.y+item.h<=button.y+button.h){const s=pressed?1-0.04*Math.min(1,(time-pressTime)/70):.96+.04*Math.min(1,(time-releasedAt)/150);ctx.translate(button.x+button.w/2,button.y+button.h/2);ctx.scale(s,s);ctx.translate(-button.x-button.w/2,-button.y-button.h/2);}
  let {x,y,w,h}=item;
  if(item.motion==='journey'&&item.journey){const j=item.journey,progress=Math.min(1,Math.max(0,(Date.now()-j.startedAt)/Math.max(1,j.endsAt-j.startedAt))),segment=Math.min(j.points.length-2,Math.floor(progress*(j.points.length-1))),blend=progress*(j.points.length-1)-segment,a=j.points[segment],b=j.points[segment+1];x=a.x+(b.x-a.x)*blend-w/2;y=a.y+(b.y-a.y)*blend-h/2;}
  if(item.transition){const t=selectionMotion(item.transition,Date.now());x+=t.dx;y+=t.dy;ctx.globalAlpha*=t.alpha;const ox=item.transition.originX??(x+w/2),oy=item.transition.originY??(y+h/2);ctx.translate(ox,oy);ctx.scale(t.scale,t.scale);ctx.translate(-ox,-oy);}
  if(item.motion==='float')y+=Math.sin(time/450)*9;
  if(item.motion==='flame'){y+=Math.sin(time/130+x)*5;ctx.globalAlpha*=.65+.35*Math.sin(time/180+x)**2;}
  if(item.motion==='cloud')x+=Math.sin(time*0.00005+Number(item.id.slice(-1)))*70;
  if(item.motion==='breath'){const pulse=(Math.sin(time/1000*Math.PI)+1)/2,s=1+pulse*.06;ctx.globalAlpha=(item.opacity??.28)*(.72+.28*pulse);ctx.translate(x+w/2,y+h/2);ctx.scale(s,s);ctx.translate(-x-w/2,-y-h/2);}
  if(item.motion==='impact'){const life=Math.max(0,Math.min(1,(Date.now()-(item.effectAt??0))/650)),s=.88+life*.3;ctx.globalAlpha=.5*(1-life);ctx.translate(x+w/2,y+h/2);ctx.scale(s,s);ctx.translate(-x-w/2,-y-h/2);}
  if(item.motion==='spark'){const t=(time*0.00023+Number(item.id.slice(-1))*0.23)%1;y-=t*65;x+=Math.sin(t*6)*9;ctx.globalAlpha=Math.sin(t*Math.PI)*0.86;}
  if(item.rotation||item.flipX){ctx.translate(x+w/2,y+h/2);if(item.rotation)ctx.rotate(item.rotation*Math.PI/180);if(item.flipX)ctx.scale(-1,1);ctx.translate(-x-w/2,-y-h/2);}
  if(item.openData&&model.friends.canvas){model.friends.setViewport(w,h);ctx.drawImage(model.friends.canvas as HTMLCanvasElement,x,y,w,h);ctx.restore();return;}
  if(item.kind==='panel'){
    const skin=item.skin&&images['ui'+item.skin[0].toUpperCase()+item.skin.slice(1)];
    if(skin)paintSkin(skin,x,y,w,h);
    else{
      if(item.points){ctx.beginPath();ctx.moveTo(x+item.points[0]*w,y+item.points[1]*h);for(let i=2;i<item.points.length;i+=2)ctx.lineTo(x+item.points[i]*w,y+item.points[i+1]*h);ctx.closePath();}else round(x,y,w,h,item.radius??4);
      if(item.gradient){const gradient=ctx.createLinearGradient(x,y,x,y+h);gradient.addColorStop(0,item.gradient[0]);gradient.addColorStop(1,item.gradient[1]);ctx.fillStyle=gradient;}else ctx.fillStyle=item.fill??'#8BA9A4';
      ctx.fill();if(item.stroke){ctx.strokeStyle=item.stroke;ctx.lineWidth=item.strokeWidth??1.5;ctx.stroke();}
    }
  }
  if(item.kind==='image'){
    if(item.clip){ctx.beginPath();if(item.clipPoints){ctx.moveTo(x+item.clipPoints[0]*w,y+item.clipPoints[1]*h);for(let i=2;i<item.clipPoints.length;i+=2)ctx.lineTo(x+item.clipPoints[i]*w,y+item.clipPoints[i+1]*h);ctx.closePath();}else if(item.clipShape==='ellipse')ctx.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,Math.PI*2);else ctx.rect(x,y,w,h);ctx.clip();}
    if(item.image==='arenaGround'&&arenaCache){const sx=Math.max(0,-x),sy=Math.max(0,-y),dx=Math.max(0,x),dy=Math.max(0,y),sw=Math.min(w-sx,canvas.width-dx),sh=Math.min(h-sy,canvas.height-dy);if(sw>0&&sh>0)ctx.drawImage(arenaCache,sx,sy,sw,sh,dx,dy,sw,sh);ctx.restore();return;}
    if(item.camera){const c=selectionMotion(item.camera,Date.now());ctx.translate(x+w/2+c.dx,y+h/2+c.dy);ctx.scale(c.scale,c.scale);ctx.translate(-x-w/2,-y-h/2);}
    const im=images[item.image!];
    if(im){const crop=item.crop??{x:0,y:0,w:1,h:1},sw=im.width*crop.w,sh=im.height*crop.h;const cover=item.fit==='cover'||(!item.fit&&item.image==='sect');const scale=cover?Math.max(w/sw,h/sh):Math.min(w/sw,h/sh);const dw=item.fit==='stretch'?w:sw*scale,dh=item.fit==='stretch'?h:sh*scale;
      const draw=()=>ctx.drawImage(im,im.width*crop.x,im.height*crop.y,sw,sh,x+(w-dw)/2,y+(h-dh)/2,dw,dh);
      if(item.fadeBottom&&item.fadeBottom>0){const fade=Math.min(h,item.fadeBottom),opaque=h-fade,bands=24,alpha=ctx.globalAlpha;
        for(let i=-1;i<bands;i++){const top=i<0?0:opaque+fade*i/bands,bandH=i<0?opaque:fade/bands;if(bandH<=0)continue;ctx.save();ctx.beginPath();ctx.rect(x,y+top,w,bandH+.5);ctx.clip();const t=(i+.5)/bands;ctx.globalAlpha=alpha*(i<0?1:(1+Math.cos(Math.PI*t))/2);draw();ctx.restore();}
      }else draw();}
    else{ctx.fillStyle='#8BA9A4';ctx.fillRect(x,y,w,h);}
  }
  if(item.kind==='text'&&item.font==='power'&&images.powerGlyphs){
    const size=item.size!,scale=size/POWER_FONT_SIZE,text=item.text??'';
    let pen=item.align==='left'?x:x+(w-powerTextWidth(text,size))/2;
    for(const char of text){const glyph=POWER_GLYPHS[String(char.codePointAt(0))];if(!glyph)continue;
      const r=glyph.rect;ctx.drawImage(images.powerGlyphs,r.x,r.y,r.width,r.height,pen+glyph.xOffset*scale,y+glyph.yOffset*scale,r.width*scale,r.height*scale);pen+=glyph.xAdvance*scale;}
  }else if(item.kind==='text'){
    ctx.font=item.font==='roster'?`${item.size}px QingyunRosterText,serif`:item.font==='serif'?`${item.bold?'bold ':''}${item.size}px Georgia,serif`:item.font==='brush'||item.font==='fire'?`${item.size}px MaShanZheng,"STKaiti",serif`:`${item.size}px "STKaiti","KaiTi","Microsoft YaHei",serif`;ctx.fillStyle=item.color!;ctx.textAlign=item.align==='left'?'left':'center';ctx.textBaseline='middle';
    const numeric=item.counter;const display=numeric?(numeric.prefix??'')+Math.round(numeric.from+(numeric.to-numeric.from)*Math.min(1,Math.max(0,(Date.now()-numeric.at)/numeric.duration)))+(numeric.suffix??''):item.text!;const lines=display.split('\n');lines.forEach((line,i)=>{const tx=item.align==='left'?x:x+w/2,ty=y+h/2+(i-(lines.length-1)/2)*(item.lineHeight??item.size!*1.5);if(item.font==='fire'){ctx.shadowColor='#F85C16';ctx.shadowBlur=12;ctx.strokeStyle='#A7330D';ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.strokeText(line,tx,ty,w);ctx.shadowColor='#FF9B2C';ctx.shadowBlur=7;}ctx.fillText(line,tx,ty,w);});
  }
  if(item.kind==='icon'){
    if(item.icon==='herb'&&images.spiritHerb)ctx.drawImage(images.spiritHerb,x,y,w,h);
    else if(item.icon==='stone'&&images.alchemyItems){const im=images.alchemyItems,c=alchemyIconCrop('spirit_stone');ctx.drawImage(im,im.width*c.x,im.height*c.y,im.width*c.w,im.height*c.h,x,y,w,h);}
    else{ctx.strokeStyle=item.color!;ctx.lineWidth=item.strokeWidth??2.2;ctx.lineJoin='round';for(const line of iconLines(item.icon!)){ctx.beginPath();ctx.moveTo(x+line[0]/48*w,y+line[1]/48*h);for(let i=2;i<line.length;i+=2)ctx.lineTo(x+line[i]/48*w,y+line[i+1]/48*h);ctx.stroke();}}
  }
  if(item.kind==='cloud'){for(let i=0;i<7;i++){const cx=x+i*w/6,cy=y+h/2+Math.sin(i*2)*12;const g=ctx.createRadialGradient(cx,cy,0,cx,cy,w/5);g.addColorStop(0,'#F7F3E8');g.addColorStop(1,'#F7F3E800');ctx.fillStyle=g;ctx.save();ctx.translate(cx,cy);ctx.scale(1,h/w*3);ctx.beginPath();ctx.arc(0,0,w/5,0,Math.PI*2);ctx.fill();ctx.restore();}}
  ctx.restore();
}
function frame(time:number){if(model.rogue.run&&!joy){model.rogue.run.setMove((keys.has('d')||keys.has('ArrowRight')?1:0)-(keys.has('a')||keys.has('ArrowLeft')?1:0),(keys.has('s')||keys.has('ArrowDown')?1:0)-(keys.has('w')||keys.has('ArrowUp')?1:0));}model.tick(Date.now());if(model.rogue.run){for(const cue of model.rogue.run.combatCues.splice(0)){if(audioUnlocked&&model.sound){const audio=combatAudio[cue];audio.currentTime=0;void audio.play().catch(()=>{});}}}ctx.clearRect(0,0,canvas.width,canvas.height);if(model.rogue.run){for(const item of model.rogue.world(model.height))paint(item,time);if(joy){paint({id:'joystick-ring',kind:'panel',x:joy.x-65,y:joy.y-65,w:130,h:130,fill:'#75A9A433',stroke:'#D4D8AD',radius:65},time);paint({id:'joystick-knob',kind:'panel',x:joy.x+joy.dx-26,y:joy.y+joy.dy-26,w:52,h:52,fill:'#AACFC2AA',stroke:'#EAE1B9',radius:26},time);}}const button=pressed?elements.find(e=>e.id===pressed):time-releasedAt<150?elements.find(e=>e.id===released):undefined;for(const item of elements)paint(item,time,button);requestAnimationFrame(frame);}
const opening=new StartupProgress(),openingCanvas=document.querySelector<HTMLCanvasElement>('#opening-canvas')!,openingRetry=document.querySelector<HTMLButtonElement>('#opening-retry')!;
const openingArt=new Image(),openingMotion=matchMedia('(prefers-reduced-motion: reduce)');
let openingArtReady=false;
openingArt.onload=()=>{openingArtReady=true;};
openingArt.src='/assets/resources/startup/immortal-scroll.jpg';
let openingLoaded=0,openingTotal=1,openingError='',openingStarted=performance.now(),openingReady=false,openingRunning=false,openingLast=performance.now();
function openingFrame(time:number){
  const width=750,height=Math.round(750*root.clientHeight/root.clientWidth);if(openingCanvas.width!==width||openingCanvas.height!==height){openingCanvas.width=width;openingCanvas.height=height;}
  opening.tick((time-openingLast)/1000,openingLoaded/openingTotal,openingReady,!!openingError);openingLast=time;
  drawStartupCanvas(openingCanvas,opening.value,openingError,time-openingStarted>8000,!openingRunning,openingArtReady?openingArt:undefined,openingMotion.matches?12:opening.elapsed);
  const retry=startupRetryBounds(height);openingRetry.style.cssText=`left:${retry.x/750*100}%;top:${retry.y/height*100}%;width:${retry.w/750*100}%;height:${retry.h/height*100}%`;
  openingRetry.hidden=!openingError||openingRunning;
  if(opening.done){model.presentWelcome();document.documentElement.dataset.ready='true';document.querySelector('#loading')!.setAttribute('aria-hidden','true');controls.inert=false;return;}
  requestAnimationFrame(openingFrame);
}
controls.inert=true;requestAnimationFrame(openingFrame);
openingRetry.onclick=()=>{if(openingRunning)return;if(model.disciples.notice||model.alchemy.notice||model.adventure.notice){location.reload();return;}void boot();};
async function boot(){if(openingRunning)return;openingRunning=true;openingError='';openingLoaded=0;openingStarted=performance.now();

try{const assets=Object.entries({...Object.fromEntries(DISCIPLE_PORTRAITS.map(p=>[p.id,'/assets/gameplay-art/home/'+p.path+'.jpg'])),...Object.fromEntries(Object.entries(ROSTER_ART).map(([name,path])=>[name,'/assets/gameplay-art/home/'+path+'.png'])),moonForest:'/assets/gameplay-art/world/moon-forest.jpg',moonFoxAtlas:'/assets/gameplay-art/sprites/moon-fox-atlas.png',moonSpirit:'/assets/gameplay-art/sprites/moon-spirit.png',blackWindArena:'/assets/gameplay-art/world/black-wind-fortress.jpg',windTiger:'/assets/gameplay-art/sprites/xuanfeng-tiger.png',chixiaoArena:'/assets/gameplay-art/world/chixiao-sky-arena.jpg',chixiaoDragon:'/assets/gameplay-art/sprites/chixiao-dragon.png',chixiaCavern:'/assets/gameplay-art/world/chixia-demon-cavern.jpg',boneEmperor:'/assets/gameplay-art/sprites/bone-emperor.png',vfxTigerClaw:'/assets/gameplay-art/sprites/vfx-tiger-claw.png',vfxTigerRoar:'/assets/gameplay-art/sprites/vfx-tiger-roar.png',vfxDragonFlame:'/assets/gameplay-art/sprites/vfx-dragon-flame.png',vfxDragonOrb:'/assets/gameplay-art/sprites/vfx-dragon-orb.png',vfxBoneSpikes:'/assets/gameplay-art/sprites/vfx-bone-spikes.png',vfxBoneLantern:'/assets/gameplay-art/sprites/vfx-bone-lantern.png',vfxLavaFissure:'/assets/gameplay-art/sprites/vfx-lava-fissure.png',vfxAncientLightning:'/assets/gameplay-art/sprites/vfx-ancient-lightning.png',vfxAncientCurse:'/assets/gameplay-art/sprites/vfx-ancient-curse.png',vfxAncientArray:'/assets/gameplay-art/sprites/vfx-ancient-array.png',vfxThunderStrike:'/assets/gameplay-art/sprites/vfx-thunder-strike.png',vfxThunderVortex:'/assets/gameplay-art/sprites/vfx-thunder-vortex.png',vfxThunderWave:'/assets/gameplay-art/sprites/vfx-thunder-wave.png',vfxCelestialSword:'/assets/gameplay-art/sprites/vfx-celestial-sword.png',vfxCelestialWheel:'/assets/gameplay-art/sprites/vfx-celestial-wheel.png',vfxVoidCorruption:'/assets/gameplay-art/sprites/vfx-void-corruption.png',ninefoldArena:'/assets/gameplay-art/world/ninefold-ancient-array.jpg',thunderAbyssArena:'/assets/gameplay-art/world/thunder-abyss-arena.jpg',guixuGateArena:'/assets/gameplay-art/world/guixu-gate-arena.jpg',heavenlyThunderKun:'/assets/gameplay-art/sprites/heavenly-thunder-kun.png',formlessLord:'/assets/gameplay-art/sprites/formless-lord.png',formlessLordRage:'/assets/gameplay-art/sprites/formless-lord-rage.png',tianshuGolem:'/assets/gameplay-art/sprites/tianshu-golem.png',astralSentinel:'/assets/gameplay-art/sprites/astral-sentinel.png',voidHound:'/assets/gameplay-art/sprites/void-hound.png',lavaHound:'/assets/gameplay-art/sprites/lava-hound.png',infernalGuard:'/assets/gameplay-art/sprites/infernal-guard.png',trialScene:'/assets/gameplay-art/world/trial-sanctuary.jpg',discipleLandscape:'/assets/gameplay-art/home/backgrounds/disciple-landscape.png',breakthroughCeremony:'/assets/gameplay-art/home/backgrounds/breakthrough-ceremony.jpg',breakthroughCultivator:'/assets/gameplay-art/home/character/breakthrough-cultivator.png',furnaceScene:'/assets/gameplay-art/furnace/furnace-wide.jpg',arenaGround:'/assets/gameplay-art/world/arena-ground.jpg',explorationQingyun:'/assets/gameplay-art/world/exploration-qingyun.jpg',explorationForest:'/assets/gameplay-art/world/exploration-forest.jpg',explorationRuins:'/assets/gameplay-art/world/exploration-ruins.jpg',explorationAbyss:'/assets/gameplay-art/world/exploration-abyss.jpg',explorationMoonwood:'/assets/gameplay-art/world/exploration-moonwood.jpg',explorationAncientArray:'/assets/gameplay-art/world/exploration-ancient-array.jpg',explorationThunderSea:'/assets/gameplay-art/world/exploration-thunder-sea.jpg',explorationHeavenGate:'/assets/gameplay-art/world/exploration-heaven-gate.jpg',explorationOrnaments:'/assets/gameplay-art/world/exploration-ornaments.png',explorationArtifacts:'/assets/gameplay-art/world/exploration-artifacts.png',...Object.fromEntries(Array.from({length:36},(_,i)=>['explorePortrait'+(i+1),'/assets/gameplay-art/world/exploration-portraits/p'+String(i+1).padStart(2,'0')+'.png'])),spriteAtlas:'/assets/gameplay-art/sprites/sprites-cutout.png',enemyAtlas:'/assets/gameplay-art/sprites/enemy-atlas.png',combatInkAtlas:'/assets/gameplay-art/sprites/combat-ink-atlas.png',battleCalligraphy:'/assets/gameplay-art/sprites/battle-calligraphy.png',healingLotus:'/assets/gameplay-art/sprites/healing-lotus.png',friendRankingAtlas:'/assets/gameplay-art/home/ui/friend-ranking-atlas-v1.png',homeHeader:'/assets/gameplay-art/home/ui/home-header-v3.png',recruitPlaque:'/assets/gameplay-art/home/ui/recruit-plaque-v3.png',sect:'/assets/gameplay-art/home/backgrounds/sect-home-v2.jpg',spiritHerb:'/assets/gameplay-art/home/alchemy/spirit-herb-v2.png',alchemyFlame:'/assets/gameplay-art/home/alchemy/alchemy-flame-v2.png',alchemyItems:'/assets/gameplay-art/home/alchemy/alchemy-items-v3.png',equipmentAtlas:'/assets/gameplay-art/world/disciple-equipment-atlas.png',artifactAtlas:'/assets/gameplay-art/home/artifacts/artifact-atlas.png',uiPaper:'/assets/gameplay-art/home/ui/paper.png',uiJade:'/assets/gameplay-art/home/ui/jade.png',uiGold:'/assets/gameplay-art/home/ui/gold.png'});openingTotal=assets.length+2;

await Promise.all(assets.map(([name,path])=>new Promise<void>((resolve,reject)=>{
  if(images[name]){openingLoaded++;resolve();return;}
  const im=new Image(),timer=setTimeout(()=>{im.onload=im.onerror=null;reject(new Error('连接超时，请检查网络后重试'));},25000);
  im.onload=()=>{clearTimeout(timer);images[name]=im;openingLoaded++;resolve();};
  im.onerror=()=>{clearTimeout(timer);reject(new Error('画卷未能载入，请重新连接'));};im.src=path;
})).map(p=>p.catch(e=>{openingError=e.message;})));
if(openingError)throw new Error(openingError);
await Promise.all(['36px MaShanZheng','24px QingyunRosterText'].map(font=>new Promise<void>((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error('字体载入超时，请重新连接')),25000);
  document.fonts.load(font).then(()=>{clearTimeout(timer);openingLoaded++;resolve();},()=>{clearTimeout(timer);reject(new Error('字体未能载入，请重新连接'));});
})));
if(model.disciples.notice||model.alchemy.notice||model.adventure.notice)throw new Error('存档读取失败，原记录已保留');
const ground=images.arenaGround;if(ground){arenaCache=document.createElement('canvas');arenaCache.width=2200;arenaCache.height=2200;const context=arenaCache.getContext('2d')!;const scale=Math.max(2200/ground.width,2200/ground.height),width=ground.width*scale,height=ground.height*scale;context.drawImage(ground,(2200-width)/2,(2200-height)/2,width,height);}resize();const view=params.get('view');if(view&&['alchemy','exploration','dungeon','disciple'].includes(view))model.activate('nav:'+view);if(view==='training')model.activate('training:open');const requested=params.get('disciple');if(requested){model.activate('nav:disciple');model.tick(Date.now()+400);model.activate('detail:'+(model.disciples.find(requested)?.id??model.disciples.state.disciples[0].id));}requestAnimationFrame(frame);openingReady=true;}catch(error){openingError=error instanceof Error?error.message:'连接失败，请重试';}finally{openingRunning=false;}}
const local=(ev:PointerEvent)=>{const rect=root.getBoundingClientRect();return {x:(ev.clientX-rect.left)/rect.width*750,y:(ev.clientY-rect.top)/rect.height*model.height};};
root.addEventListener('pointerdown',ev=>{const p=local(ev);if(model.canScrollExploration(p.y)){exploreSwipe={id:ev.pointerId,startY:p.y,lastY:p.y,dragging:false};}else if(model.screen==='dungeon'&&!model.modal&&!model.picker&&!model.pendingScreen&&model.rogue.canSwipeDungeon(p.y,model.top,model.height-model.bottom)){dungeonSwipe={id:ev.pointerId,startX:p.x,startY:p.y};}else if(model.rogue.run&&!model.rogue.run.paused&&!model.rogue.run.choices.length&&model.rogue.run.status==='playing'&&p.x<430&&p.y>model.height*.45&&!(ev.target instanceof HTMLButtonElement)){joy={...p,dx:0,dy:0};root.setPointerCapture(ev.pointerId);ev.preventDefault();}else if(model.screen==='alchemy'&&elements.some(e=>e.id.startsWith('recipe-')&&p.y>=e.y&&p.y<=e.y+e.h))swipe=p;},true);
root.addEventListener('pointermove',ev=>{const p=local(ev);if(exploreSwipe?.id===ev.pointerId){const drag=exploreSwipe;if(!drag.dragging&&Math.abs(p.y-drag.startY)>8){drag.dragging=true;root.setPointerCapture(ev.pointerId);pressed='';}if(drag.dragging){explorationClickBlockedUntil=Date.now()+250;model.scrollExploration(drag.lastY-p.y);drag.lastY=p.y;ev.preventDefault();return;}}if(dungeonSwipe?.id===ev.pointerId){const dx=p.x-dungeonSwipe.startX,dy=p.y-dungeonSwipe.startY;if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.2){dungeonSwipe=null;dungeonClickBlockedUntil=Date.now()+320;root.setPointerCapture(ev.pointerId);pressed='';model.activate(`rogue:scroll:${dx<0?1:-1}`);ev.preventDefault();return;}}if(swipe&&Math.abs(p.x-swipe.x)>45)root.setPointerCapture(ev.pointerId);if(!joy)return;const dx=p.x-joy.x,dy=p.y-joy.y,m=Math.max(1,Math.hypot(dx,dy)/65);joy.dx=dx/m;joy.dy=dy/m;model.rogue.run?.setMove(joy.dx/65,joy.dy/65);});
const release=(ev:PointerEvent)=>{if(exploreSwipe?.id===ev.pointerId){if(exploreSwipe.dragging)explorationClickBlockedUntil=Date.now()+250;exploreSwipe=null;}if(dungeonSwipe?.id===ev.pointerId)dungeonSwipe=null;if(swipe){const dx=local(ev).x-swipe.x;if(Math.abs(dx)>45){suppressClick=true;setTimeout(()=>suppressClick=false,0);model.activate(dx<0?'recipes:next':'recipes:prev');}swipe=null;}joy=null;model.rogue.run?.setMove(0,0);};
root.addEventListener('pointerup',release,true);root.addEventListener('pointercancel',release,true);
root.addEventListener('wheel',ev=>{const rect=root.getBoundingClientRect(),y=(ev.clientY-rect.top)/rect.height*model.height;if(model.canScrollExploration(y)){ev.preventDefault();model.scrollExploration(ev.deltaY*750/rect.width);}else if(model.screen==='dungeon'&&model.rogue.canSwipeDungeon(y,model.top,model.height-model.bottom)){ev.preventDefault();model.activate(`rogue:scroll:${(ev.deltaX||ev.deltaY)>0?1:-1}`);}}, {passive:false});
window.addEventListener('keydown',ev=>{if(model.rogue.run&&['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(ev.key)){keys.add(ev.key);ev.preventDefault();}});window.addEventListener('keyup',ev=>keys.delete(ev.key));window.addEventListener('blur',()=>{keys.clear();joy=null;if(model.rogue.run){model.rogue.run.paused=true;model.onChange();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&model.rogue.run){model.rogue.run.paused=true;model.rogue.run.setMove(0,0);model.onChange();}});
window.addEventListener('resize',resize);
(window as unknown as {home:HomeController}).home=model;
void boot();
