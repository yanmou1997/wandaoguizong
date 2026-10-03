import {Element,IconName} from './HomeView';
import {Disciple} from '../disciple/DiscipleData';
import {discipleArt} from '../disciple/DiscipleDossier';
import {AlchemyStore} from '../alchemy/AlchemyStore';
import {RECIPES,RecipeId,qualityChances,remainingSeconds,timeLabel} from '../alchemy/AlchemyData';
import {AdventureStore} from '../progression/AdventureStore';
import {MAPS,DUNGEONS,Fighter} from '../progression/AdventureData';
import {EXPLORATION_ROUTES} from '../progression/ExplorationData';
import {materialName,MaterialId} from '../alchemy/MaterialData';
import {realmName} from '../progression/RealmData';
import {formalAlchemy,formalExplore} from './FormalOutgame';
const GOLD='#C5A56A',INK='#172B35',PAPER='#F4EDD9',CREAM='#FFF0C9';
/** Scene-led UI: art remains separate from every live label, hit target and state. */
class Painted {
 e:Element[]=[];y:number;s:number;
 constructor(top:number,bottom:number){this.y=top+149;this.s=(bottom-this.y-10)/1000;this.panel('painted-base',16,0,718,1000,INK,undefined,GOLD,13);}
 panel(id:string,x:number,y:number,w:number,h:number,fill=INK,action?:string,stroke=GOLD,radius=8){this.e.push({id,kind:'panel',x,y:this.y+y*this.s,w,h:h*this.s,fill,stroke,radius,action});return this.e[this.e.length-1];}
 text(id:string,t:string,x:number,y:number,w:number,h=32,size=24,color=CREAM){this.e.push({id,kind:'text',text:t,x,y:this.y+y*this.s,w,h:h*this.s,size:Math.max(size<=20?16:18,size*Math.min(1,this.s)),color,align:'center'});}
 scene(id:string,part:number,x:number,y:number,w:number,h:number,opacity=1,cropY=0,cropH=1){this.e.push({id,kind:'image',image:'gameplayAtlas',x,y:this.y+y*this.s,w,h:h*this.s,crop:{x:part/3,y:cropY,w:1/3,h:cropH},fit:'cover',clip:true,opacity});}
 sprite(id:string,cell:number,x:number,y:number,w:number,h:number,opacity=1){this.e.push({id,kind:'image',image:'spriteAtlas',x,y:this.y+y*this.s,w,h:h*this.s,crop:{x:(cell%4)/4,y:cell<4?0:.5,w:.25,h:.5},fit:'contain',clip:true,opacity});}
 portrait(id:string,d:Disciple,x:number,y:number,w:number,h:number){this.e.push({id,kind:'image',image:discipleArt(d),crop:{x:.12,y:.025,w:.6,h:.36},x,y:this.y+y*this.s,w,h:h*this.s,fit:'cover',clip:true});}
 icon(id:string,name:IconName,x:number,y:number,size:number,color=CREAM){this.e.push({id,kind:'icon',icon:name,x,y:this.y+y*this.s,w:size*this.s,h:size*this.s,color});}
 button(id:string,t:string,x:number,y:number,w:number,h:number,action:string,gold=true){const p=this.panel(id,x,y,w,h,gold?'#A17D3D':'#355D64',action);p.points=[.07,0,.93,0,1,.5,.93,1,.07,1,0,.5];p.gradient=gold?['#D2B47B','#80602E']:['#557F87','#1D3C48'];this.text(id+'-label',t,x,y,w,h,27);}
 header(title:string,sub:string){this.panel('painted-heading',20,3,710,68,'#152A33EE');this.text('painted-title','◇  '+title+'  ◇',41,5,668,39,34);this.text('painted-subtitle',sub,41,44,668,22,18,'#C7C9BC');}
 item(id:string,cell:number,x:number,y:number,w:number,h:number,label:string,caption:string,action?:string,selected=false){this.panel(id,x,y,w,h,'#152936ED',action,selected?'#FFE0A0':'#907D57');this.sprite(id+'-art',cell,x+12,y+4,w-24,h-52);this.text(id+'-name',label,x+4,y+h-47,w-8,23,21);if(caption)this.text(id+'-caption',caption,x+4,y+h-20,w-8,19,17,'#BAD9D7');}
}
export function paintedAlchemy(store:AlchemyStore,disciples:Disciple[],selectedRecipe:RecipeId,selectedId:string,top:number,bottom:number,now:number,recipePage=0,alchemyAt=0,selectedQuantity=1):Element[]{
 return formalAlchemy(store,disciples,selectedRecipe,selectedId,top,bottom,now,recipePage,alchemyAt,selectedQuantity);
}
export function paintedExplore(store:AdventureStore,top:number,bottom:number,now:number,map:number,exploreAt=0){
 return formalExplore(store,top,bottom,now,map,exploreAt);
}
function party(p:Painted,store:AdventureStore,kind:'squad'|'formation',y:number,h:number){
 const n=kind==='squad'?3:5,w=kind==='squad'?213:180,step=kind==='squad'?228:137;
 for(let i=0;i<n;i++){
  const x=kind==='formation'?(i<2?191+i*190:94+(i-2)*190):39+i*step,seatY=kind==='formation'?y+(i<2?0:112):y,seatH=kind==='formation'?105:h,d=store.disciples.find(store.state[kind][i]);p.panel(kind+'-slot-'+i,x,seatY,kind==='formation'?180:w,seatH,'#162C35EB',`${kind}:${i}`,'#BFA66A');
  if(d){p.sprite(kind+'-figure-'+i,d.order%2===0?1:0,x+7,seatY+2,w-14,seatH-45);p.text(kind+'-name-'+i,d.name,x+4,seatY+seatH-46,w-8,25,22);p.text(kind+'-level-'+i,`${realmName(store.cultivation(d.id))} · ${d.root}`,x+4,seatY+seatH-20,w-8,20,17,'#C6D8D0');}
  else {p.text(kind+'-add-'+i,'＋',x,seatY+13,w,seatH-51,42,'#BDA978');p.text(kind+'-empty-'+i,'选择弟子',x,seatY+seatH-34,w,28,20,'#BDA978');}
  if(d)p.text(kind+'-change-'+i,'更换 ▾',x+w-67,seatY+3,63,24,16,'#FFE2A0');
  p.text(kind+'-position-'+i,kind==='formation'?(i<2?'前':'后'):String(i+1),x+4,seatY+4,25,23,17,'#DAC58D');
 }
}
export function paintedDungeon(store:AdventureStore,top:number,bottom:number,stage:number,target:string,impactIds:string[],impactAt:number){
 const p=new Painted(top,bottom),b=store.state.battle;
 p.scene('battlefield-art',2,20,70,710,927,1,0,1);
 if(!b){
  p.header('回 合 制 副 本','排兵布阵 · 五行争锋 · 策略取胜');
  DUNGEONS.forEach((d,i)=>p.button('dungeon-card-'+i,d.name,35+i*231,87,219,57,'stage:'+i,i===stage));
  p.text('dungeon-selected','✓ 已选 · '+DUNGEONS[stage].name,359,153,343,34,22,'#FFE5A4');
  p.panel('dungeon-info',43,170,302,116,'#102731DA');p.text('dungeon-name',DUNGEONS[stage].name,53,180,282,45,33);p.text('dungeon-recommend',stage>store.state.cleared?'前关未通 · 请依次挑战':`五人试炼 · ${DUNGEONS[stage].name}`,53,235,282,31,23,'#D9C998');
  p.sprite('dungeon-guardian',2,132,227,360,328);p.sprite('dungeon-wolf',3,445,333,220,220);
  p.panel('formation-caption-panel',35,529,680,32,'#122631DD');p.text('formation-caption','前排承伤  ① ②    ·    后排策应  ③ ④ ⑤',41,530,667,31,23);
  party(p,store,'formation',571,210);
  p.button('formation-auto','自动布阵',39,794,212,53,'formation:auto',false);p.button('go-training','培养弟子',270,794,212,53,'training:open',false);p.button('battle-recruit','招募同门',501,794,212,53,'recruit',false);
  p.panel('dungeon-loot-tray',37,860,677,48,'#112735DC');p.sprite('dungeon-loot-stone',5,58,862,43,44);p.text('dungeon-rewards',`灵石 ${DUNGEONS[stage].stones}   灵草 ${DUNGEONS[stage].herbs}   招募令 2`,108,866,591,35,23);
  p.button('battle-start','入 阵 试 炼',146,925,458,61,'battle:start');
  return p.e;
 }
 p.header(DUNGEONS[b.stage].name,`第 ${b.round} 回合 · ${b.result==='playing'?'五行相克 · 各展神通':b.result==='win'?'试炼告捷':'再整旗鼓'}`);
 const actor=store.actor(),legal=store.targets(b.enemies),chosen=legal.find(f=>f.id===target)??legal[0];
 p.panel('battle-element-rule',152,87,446,31,'#14252AE3');p.text('battle-elements','金 → 木 → 土 → 水 → 火 → 金',155,88,440,28,19,'#E7CC8F');
 const left=[[220,433],[430,433],[96,574],[324,574],[550,574]],right=[[220,268],[430,268],[96,132],[324,132],[550,132]];
 const actors:{f:Fighter;i:number;enemy:boolean;x:number;y:number}[]=[];
 b.friends.forEach((f,i)=>actors.push({f,i,enemy:false,x:left[i][0],y:left[i][1]}));b.enemies.forEach((f,i)=>actors.push({f,i,enemy:true,x:right[i][0],y:right[i][1]}));
 actors.sort((a,c)=>a.y-c.y).forEach(({f,i,enemy,x,y})=>{
  const first=p.e.length;const selected=(enemy?chosen?.id:actor?.id)===f.id;
  p.panel((enemy?'enemy':'friend')+'-'+f.id,x-6,y,138,164,'#FFFFFF00',enemy?'target:'+f.id:undefined,'#FFFFFF00');
  const ring=p.panel('unit-ring-'+f.id,x+7,y+113,111,22,selected?'#D5B15D66':'#173C4055',undefined,selected?'#FFE29E':enemy&&legal.some(t=>t.id===f.id)?'#92DDD3':'#91A99C55',35);
  if(selected&&f.hp){ring.motion='breath';ring.opacity=.6;}
  const d=store.disciples.find(f.id);p.sprite('unit-figure-'+f.id,enemy?(i%2?3:2):d!.order%2===0?1:0,x-16,y-11,164,142,f.hp?(enemy&&!legal.some(t=>t.id===f.id)?.65:1):.25);
  p.panel('unit-nameplate-'+f.id,x+3,y+134,119,24,'#13232BE6',undefined,selected?GOLD:'#43595E');p.text('unit-name-'+f.id,f.hp?f.name:'已退场',x+5,y+135,115,23,19);
  p.panel('hp-track-'+f.id,x+6,y+127,113,5,'#151A20',undefined,'#CFB074');p.panel('hp-'+f.id,x+6,y+127,113*f.hp/f.maxHp,5,enemy?'#D5634A':'#55B8A7',undefined,'#FFFFFF00');
  p.text('unit-hp-'+f.id,`${f.hp} · ${f.root}${enemy?'':' · 气'+f.mp}`,x-3,y+159,132,22,17,'#F2E8C7');
  if(impactIds.includes(f.id)&&Date.now()-impactAt<650){const fx=p.panel('impact-'+f.id,x,y+25,126,112,enemy?'#F2C977':'#93DCE3',undefined,'#FFFFFF00',50);fx.motion='impact';fx.effectAt=impactAt;fx.opacity=.5;}
  for(const item of p.e.slice(first)){const origin=p.y+y*p.s;item.y=origin+(item.y-origin)*.85;item.h*=.85;}
 });
 p.panel('turn-order-strip',34,748,682,51,'#10232DEC');p.text('turn-order-title','行动序',38,752,83,42,18);
 [...b.friends,...b.enemies].forEach((f,i)=>{
  const x=128+i*57;p.panel('turn-'+f.id,x,757,43,33,f.id===actor?.id?'#B98F4B':'#2B444B',undefined,'#A49068',15);
  if(i<5)p.portrait('turn-art-'+f.id,store.disciples.find(f.id)!,x+3,760,37,27);else p.icon('turn-icon-'+f.id,'dungeon',x+10,760,23,'#D4845C');
 });
 p.panel('battle-command-panel',25,803,700,194,'#102630F5');
 p.text('battle-actor',b.result==='playing'?`选择行动 · ${actor?.name??''} · 先点亮框敌方选目标`:b.result==='win'?'试炼告捷 · 领取战利品后归宗':'试炼失利 · 归宗培养后再战',39,806,670,31,23,'#E8DDBD');
 if(b.result==='playing'){
  const skill=actor?.root==='木'?'青木回春':actor?.root==='土'?'山岳护阵':actor?.root==='火'?'烈焰群攻':actor?.root==='水'?'寒潮群攻':'破金剑诀';
  const actions:[string,string,number|string][]=[['attack','普攻',7],['skill',skill,7],['guard','守势','home'],['heal','回元丹',6],['focus','凝神丹',6],['retreat','归宗','exploration']];
  actions.forEach(([id,label,cell],i)=>{const x=36+i*114;p.panel('battle-'+id,x,846,108,99,i===0?'#54462F':'#203844','battle:'+id,i===0?'#FFE1A0':GOLD);if(typeof cell==='number')p.sprite('action-art-'+id,cell,x+17,851,74,59);else p.icon('action-icon-'+id,cell as IconName,x+34,862,42);p.text('action-label-'+id,label,x+3,916,102,24,20);});
 }else p.button('battle-result',b.result==='win'?'领 取 战 利 品':'安 全 归 宗',146,856,458,74,'battle:finish');
 p.panel('battle-log-paper',37,956,676,35,'#13252CEE',undefined,'#536666');p.text('battle-log-0',b.log.slice(-1)[0]??'',44,959,661,27,18,'#C6D4CE');
 return p.e;
}
