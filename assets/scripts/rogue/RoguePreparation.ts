import {Element} from '../ui/HomeView';
import {discipleArt} from '../disciple/DiscipleDossier';
import {realmName,REALM_NAMES} from '../progression/RealmData';
import {artifactDefinition,ARTIFACT_QUALITY_NAMES} from '../progression/ArtifactData';
import {EQUIPMENT_SLOTS,equipmentPercent} from '../progression/EquipmentData';
import {EXPLORATION_ORNAMENTS} from '../ui/ExplorationOrnaments';
import {DUNGEONS,DUNGEON_IDS,DungeonId,dungeonUnlocked} from './DungeonConfig';
import {RogueStore} from './RogueStore';

const INK='#123E42',GOLD='#C5A267',IVORY='#FFF5D9';
const SCROLL=[0,.065,.12,.035,.36,.018,.5,0,.64,.018,.88,.035,1,.065,1,.935,.88,.965,.64,.982,.5,1,.36,.982,.12,.965,0,.935];
const DIAMOND=[.5,0,1,.5,.5,1,0,.5];
const durationLabel=(seconds:number)=>seconds%60?`${Math.floor(seconds/60)}分${seconds%60}秒`:`${seconds/60}分钟`;

/** A single painted world, with live lettering and controls above it. */
export function roguePreparationShell(top:number,height:number):Element[]{
 const y=Math.max(24,top);
 return [
  {id:'module-scene-bg',kind:'image',image:'trialScene',x:0,y:0,w:750,h:height,fit:'cover',clip:true},
  {id:'trial-mist-0',kind:'image',image:'explorationOrnaments',crop:EXPLORATION_ORNAMENTS.cloud.crop,fit:'stretch',x:40,y:height*.36,w:580,h:86,opacity:.10,motion:'cloud'},
  {id:'trial-mist-1',kind:'image',image:'explorationOrnaments',crop:EXPLORATION_ORNAMENTS.cloud.crop,fit:'stretch',x:210,y:height*.68,w:460,h:65,opacity:.08,motion:'cloud'},
  {id:'module-header',kind:'image',image:'rosterHeader',x:14,y:y-10,w:330,h:110,fit:'contain'},
  {id:'module-back',kind:'panel',x:23,y:y+11,w:66,h:63,fill:'#FFFFFF00',action:'nav:home'},
  {id:'module-title',kind:'text',text:'秘境试炼',x:94,y:y+12,w:206,h:51,size:39,lineHeight:44,font:'brush',color:IVORY,align:'center'},
 ];
}

/** Safe-area anchors preserve the composition; portraits keep their physical aspect. */
export function roguePreparation(store:RogueStore,id:string,top:number,bottom:number,dungeonId:DungeonId,carouselStart=0):Element[]{
 const a=store.adventure,d=a.disciples.find(id)??a.disciples.state.disciples[0];
 const snap=store.snapshot(d.id),dungeon=DUNGEONS[dungeonId],span=bottom-top,e:Element[]=[];
 const add=(item:Element)=>{e.push(item);return item;};
 const panel=(id:string,x:number,y:number,w:number,h:number,fill:string,stroke?:string,points?:number[],strokeWidth=1.5)=>add({id,kind:'panel',x,y,w,h,fill,stroke,points,strokeWidth});
 const text=(id:string,value:string,x:number,y:number,w:number,h:number,size=25,color=INK,font:Element['font']='roster',align:'left'|'center'='center')=>add({id,kind:'text',text:value,x,y,w,h,size,lineHeight:size*1.12,color,font,align});
 const art=(id:string,image:Element['image'],x:number,y:number,w:number,h:number,crop?:Element['crop'],fit:Element['fit']='contain')=>add({id,kind:'image',image,x,y,w,h,crop,fit,clip:true});
 const ornament=(id:string,key:keyof typeof EXPLORATION_ORNAMENTS,x:number,y:number,w:number,h:number)=>art(id,'explorationOrnaments',x,y,w,h,EXPLORATION_ORNAMENTS[key].crop);
 const jewel=(id:string,x:number,y:number,size:number,fill='#416F66',stroke=GOLD)=>panel(id,x-size/2,y-size/2,size,size,fill,stroke,DIAMOND);
 const tassel=(id:string,x:number,y:number,length:number,selected=false)=>{
  panel(id+'-cord',x-.7,y,1.4,14,'#B59A65');
  jewel(id+'-knot',x,y+19,selected?15:12,'#619B8D',selected?'#FFF2B4':GOLD);
  panel(id+'-threads',x-6,y+28,12,length,'#487E74CE','#9FB8A077',[.38,0,.62,0,.76,.52,1,.94,.56,1,0,.94,.23,.52],1);
  panel(id+'-thread-light',x-.8,y+30,1.5,length-4,'#D9E3BB88');
 };
 const jadeButton=(id:string,label:string,x:number,y:number,w:number,h:number,action:string,size:number)=>{
  const hit=panel(id,x,y,w,h,'#FFFFFF00');hit.action=action;
  // Keep the ornament inside its action group for consistent press feedback.
  ornament(id+'-art','jadeButton',x,y,w,h).fit='stretch';
  const labelH=Math.max(size*1.16,h*.45),labelY=y+h*.425-labelH/2;
  text(id+'-label',label,x+w*.12,labelY,w*.73,labelH,size,IVORY,'brush');
  text(id+'-chevron','›',x+w*.83,labelY,w*.06,labelH,size,IVORY,'roster');
  return hit;
 };

 const heroY=top+span*.167,titleSize=Math.min(86,span*.079),titleH=titleSize*1.12;
 ornament('trial-title-mist','cloud',292,heroY-12,438,titleH+95).opacity=.30;
 text('rogue-title',dungeonId==='golden_core'?'落霞洞天·赤霄玄龙':dungeonId==='foundation'?'黑风山谷·断云风寨':dungeon.name,322,heroY,374,titleH,titleSize,INK,'brush');
 panel('trial-title-seal',702,heroY+titleH*.23,25,53,'#A24D3D','#E8C8A0',[.08,0,1,.04,.94,1,0,.96],1);
 text('trial-title-seal-label','秘\n境',704,heroY+titleH*.24,21,49,19,'#FFF0D4');
 text('rogue-subtitle',`${durationLabel(dungeon.duration)}挑战 · 单弟子出战`,322,heroY+titleH+6,384,32,25);
 const ruleY=heroY+titleH+46;
 panel('trial-title-rule',335,ruleY,344,1,'#B1956266');
 jewel('trial-title-jewel',507,ruleY,7,'#FFF4D3');
 ornament('trial-title-cloud','cloud',276,ruleY-21,88,34);

 // Portrait, attributes and chooser share a single compact spirit plaque.
 const py=top+span*.321,ph=Math.min(238,span*.196),s=ph/238;
 const plaque=ornament('rogue-disciple-plaque','scroll',213,py,518,ph);plaque.fit='stretch';
 const equipment=store.equipment(d.id),recommended=dungeon.recommendedEquipment;
 const targetBonus=equipmentPercent(recommended.quality,recommended.level);
 const ready=EQUIPMENT_SLOTS.filter(slot=>equipmentPercent(equipment[slot].quality,equipment[slot].level)>=targetBonus).length;
 panel('rogue-equipment-target-bg',388,py+16*s,290,29*s,'#FFF5D9EB','#C5A26766').radius=5;
 text('rogue-equipment-target',`推荐六件${ARTIFACT_QUALITY_NAMES[recommended.quality]}Lv.${recommended.level} · ${ready}/6达标`,389,py+19*s,287,24*s,18,ready===6?'#386C68':'#8E4939');
 const portraitSize=132*s,portraitX=251,portraitY=py+27*s;
 ornament('trial-portrait-jade','pendant',portraitX-16*s,portraitY-20*s,164*s,174*s);
 const portrait=art('rogue-prep-portrait',discipleArt(d),portraitX,portraitY,portraitSize,portraitSize,{x:.08,y:0,w:.44,h:.33},'cover');
 portrait.clipShape='ellipse';
 panel('trial-portrait-rim',portraitX,portraitY,portraitSize,portraitSize,'#FFFFFF00','#D7BF80',undefined,2).radius=portraitSize/2;
 text('rogue-name',d.name,400,py+47*s,254,42*s,Math.min(40,40*s),INK,'brush');
 text('rogue-realm-label',`${realmName(a.cultivation(d.id))} · ${d.path}`,391,py+91*s,273,29*s,Math.max(22,24*s));
 for(const stat of [{key:'health',label:'生命',value:snap.maxHp,icon:'heart' as const,x:403},{key:'attack',label:'攻击',value:snap.attack,icon:'sword' as const,x:553}]){
  add({id:'rogue-stat-icon-'+stat.key,kind:'icon',icon:stat.icon,x:stat.x,y:py+126*s,w:28*s,h:28*s,color:'#386C68',strokeWidth:2.5});
  text('rogue-stat-label-'+stat.key,stat.label,stat.x+35,py+121*s,84,26*s,Math.max(21,23*s),INK,'roster','left');
  text('rogue-stat-value-'+stat.key,String(stat.value),stat.x+35,py+149*s,88,32*s,Math.max(24,29*s),INK,'roster','left');
 }
 jadeButton('rogue-select','更换弟子',405,py+182*s,270,56*s,'rogue:menu:disciples',Math.max(25,27*s));
 const equipped=a.state.artifacts.find(v=>v.uid===d.artifactId),def=equipped&&artifactDefinition(equipped.id);
 // Preserve the existing equipment route on a small attached charm.
 const charm=panel('artifact-slot',251,py+158*s,145,44*s,'#244F4DEB','#CBB586',[0,.5,.08,0,.92,0,1,.5,.92,1,.08,1]);charm.action='rogue:menu:artifacts';
 jewel('artifact-slot-jewel',264,py+181*s,12,'#568D81');
 text('artifact-slot-name',def?def.name:'佩备法宝',278,py+163*s,112,36*s,21,'#F9EAC6');
 tassel('trial-plaque-tassel',262,py+ph-4,Math.min(53,span*.035));

 // Four full-size hanging scrolls remain readable; swiping changes the window.
 const rowY=top+span*.558,cardH=Math.min(374,span*.258);
 const start=Math.max(0,Math.min(DUNGEON_IDS.length-4,carouselStart));
 DUNGEON_IDS.slice(start,start+4).forEach((key,slot)=>{
  const i=start+slot;
  const cfg=DUNGEONS[key],unlocked=dungeonUnlocked(snap.majorRealm,key),selected=key===dungeonId;
  const w=selected?184:154,h=cardH+(selected?18:-8),x=[116,288,462,634][slot]-w/2,y=rowY+(selected?-20:12+slot*5);
  const edge=selected?'#FCE8A4':unlocked?'#C2AA7A':'#9B9E8B';
  panel('dungeon-cord-'+key,x+w/2-.7,y-39,1.4,27,'#AD915CAA');
  jewel('dungeon-hanger-'+key,x+w/2,y-10,15,'#5C8177',edge);
  if(selected){
   for(const [n,pad,alpha] of [[0,10,'18'],[1,6,'36'],[2,3,'75']] as const)panel('dungeon-aura-'+n+'-'+key,x-pad,y-pad,w+pad*2,h+pad*2,'#FFFFFF00','#FFE6A3'+alpha,SCROLL,7-n*2);
  }
  const card=panel('dungeon-card-'+key,x,y,w,h,'#EDEDDD',edge,SCROLL,selected?3:1.5);
  if(unlocked)card.action='rogue:dungeon:'+key;
   const image:Element['image']=i===0?'trialScene':i===1?'blackWindArena':i===2?'chixiaoArena':i===3?'moonForest':i===4?'chixiaCavern':i===5?'ninefoldArena':i===6?'thunderAbyssArena':'guixuGateArena';
   const crop=i===0?{x:.18,y:0,w:.77,h:.59}:i===1?{x:1/3,y:.48,w:.29,h:.42}:i===2?{x:.12,y:.09,w:.75,h:.67}:i===3?{x:.05,y:.05,w:.7,h:.8}:i===4?{x:.16,y:.15,w:.7,h:.7}:i===5?{x:.16,y:.11,w:.7,h:.72}:i===6?{x:.14,y:.13,w:.72,h:.7}:{x:.12,y:.1,w:.76,h:.76};
  const scene=art('dungeon-scene-'+key,image,x+4,y+4,w-8,h-8,crop,'cover');scene.clipPoints=SCROLL;
  if(!unlocked)panel('dungeon-locked-shade-'+key,x+4,y+4,w-8,h-8,'#9DAEB28C',undefined,SCROLL);
  const captionY=y+h*.755;
  panel('dungeon-caption-'+key,x+4,captionY,w-8,h*.245-4,selected?'#FFF8E9F5':'#EEF0E6ED',undefined,[0,.07,.22,.025,.49,0,.75,.02,1,.065,1,.76,.86,.88,.5,1,.14,.88,0,.76]);
  text('dungeon-name-'+key,cfg.name,x+8,captionY+7,w-16,h*.115,selected?32:28,INK,'brush');
  text('dungeon-duration-'+key,unlocked?`${durationLabel(cfg.duration)} · ${selected?'已选中':'可挑战'}`:`需${REALM_NAMES[cfg.realm]}境界`,x+7,captionY+h*.119,w-14,h*.088,key==='nascent_soul'?18:20,unlocked?'#315859':'#546969');
  panel('dungeon-trim-'+key,x+3,y+3,w-6,h-6,'#FFFFFF00',edge,SCROLL,selected?2:1);
  jewel('dungeon-crown-'+key,x+w/2,y+6,11,selected?'#FFFFE2':'#D9D2AE',edge);
  jewel('dungeon-tail-'+key,x+w/2,y+h-6,11,'#F5E5BE',edge);
  if(!unlocked){
   const lx=x+w/2,ly=y+h*.46;
   panel('dungeon-locked-seal-'+key,lx-25,ly-25,50,50,'#22494BEF','#CBB786',undefined,1.7).radius=25;
   panel('dungeon-lock-bow-'+key,lx-10,ly-14,20,23,'#FFFFFF00','#F3EACB',undefined,3).radius=10;
   panel('dungeon-lock-body-'+key,lx-13,ly-2,26,20,'#F3EACB',undefined,[0,0,1,0,1,1,0,1]);
   panel('dungeon-lock-key-'+key,lx-2,ly+3,4,10,'#22494B').radius=2;
  }
  tassel('dungeon-tassel-'+key,x+w/2,y+h+1,selected?49:38,selected);
 });
 if(DUNGEON_IDS.length>4){
  const cy=rowY+cardH*.45;
  if(start>0){const prev=panel('dungeon-scroll-prev',0,cy-36,24,72,'#173F42C9','#D8BE84',SCROLL);prev.action='rogue:scroll:-1';text('dungeon-scroll-prev-label','‹',0,cy-28,24,56,32,IVORY,'roster');}
  if(start<DUNGEON_IDS.length-4){const next=panel('dungeon-scroll-next',726,cy-36,24,72,'#173F42C9','#D8BE84',SCROLL);next.action='rogue:scroll:1';text('dungeon-scroll-next-label','›',726,cy-28,24,56,32,IVORY,'roster');}
  text('dungeon-scroll-position',`${start+1}–${start+4} / ${DUNGEON_IDS.length} · 左右滑动`,270,rowY+cardH+8,210,23,17,INK);
 }

 const enterY=top+span*.862,enterH=Math.min(132,span*.108);
 ornament('trial-enter-cloud','cloud',126,enterY+enterH*.4,500,110).opacity=.42;
 jadeButton('rogue-enter',store.state.pending?'处理未结算秘境':'进入'+dungeon.name,142,enterY,466,enterH,store.state.pending?'rogue:recover':'rogue:start',38);
 // Low-cost petals stay away from lettering and primary touch targets.
 for(let i=0;i<5;i++){
  const petal=panel('trial-petal-'+i,[34,712,69,679,118][i],top+span*[.28,.38,.65,.78,.94][i],8+i%2*4,15,'#F1D2D0B0',undefined,[.1,0,.8,.15,1,.65,.48,1,0,.68]);
  petal.rotation=[-25,35,60,-40,20][i];petal.motion='spark';
 }
 return e;
}
