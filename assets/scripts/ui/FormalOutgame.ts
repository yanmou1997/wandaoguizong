import {Element,IconName} from './HomeView';
import {Disciple} from '../disciple/DiscipleData';
import {discipleArt} from '../disciple/DiscipleDossier';
import {AlchemyStore} from '../alchemy/AlchemyStore';
import {RECIPES,RecipeId,qualityChances,remainingSeconds,timeLabel} from '../alchemy/AlchemyData';
import {materialName,MaterialId} from '../alchemy/MaterialData';
import {alchemyIconCrop,AlchemyArtId} from '../alchemy/AlchemyIcons';
import {AdventureStore} from '../progression/AdventureStore';
import {MAPS} from '../progression/AdventureData';
import {EXPLORATION_ROUTES} from '../progression/ExplorationData';
import {MAJOR_REALMS,REALM_NAMES,realmName} from '../progression/RealmData';
import {RewardReceipt} from './RewardReceipt';
const INK='#213C3A',JADE='#355F59',GOLD='#BE9D60',PAPER='#F6F0DF';
class Page {
 e:Element[]=[];origin:number;scale:number;
 constructor(top:number,bottom:number){this.origin=top+149;this.scale=(bottom-this.origin-10)/1000;}
 y(n:number){return this.origin+n*this.scale;}
 panel(id:string,x:number,y:number,w:number,h:number,fill:string,stroke?:string,action?:string,radius=10){const item:Element={id,kind:'panel',x,y:this.y(y),w,h:h*this.scale,fill,stroke,radius,action};this.e.push(item);return item;}
 text(id:string,value:string,x:number,y:number,w:number,h:number,size=24,color=INK,align:'left'|'center'='center'){this.e.push({id,kind:'text',text:value,x,y:this.y(y),w,h:h*this.scale,size:Math.max(18,size*Math.min(1,this.scale)),color,align});}
 image(id:string,image:Element['image'],x:number,y:number,w:number,h:number,crop?:Element['crop'],opacity=1){this.e.push({id,kind:'image',image,x,y:this.y(y),w,h:h*this.scale,fit:'cover',clip:true,crop,opacity});}
 art(id:string,key:AlchemyArtId,x:number,y:number,w:number,h:number,opacity=1){this.e.push({id,kind:'image',image:'alchemyItems',x,y:this.y(y),w,h:h*this.scale,fit:'contain',crop:alchemyIconCrop(key),opacity});}
 icon(id:string,name:IconName,x:number,y:number,size:number,color=GOLD){this.e.push({id,kind:'icon',icon:name,x,y:this.y(y),w:size,h:size*this.scale,color});}
 button(id:string,label:string,x:number,y:number,w:number,h:number,action:string,gold=false){const item=this.panel(id,x,y,w,h,gold?'#A98147':JADE,gold?'#E7CE93':'#AFC7B5',action);item.gradient=gold?['#D8B879','#8D6939']:['#5C8678','#28504D'];this.text(id+'-label',label,x,y,w,h,27,'#FFF6E2');}
 header(title:string,subtitle:string){this.panel('formal-heading',20,0,710,74,INK,'#BDA36A');this.text('formal-title','◇ '+title+' ◇',47,5,656,41,32,'#F8EBCB');this.text('formal-subtitle',subtitle,48,46,654,22,18,'#D2D5BE');}
}
export function formalAlchemy(store:AlchemyStore,disciples:Disciple[],selectedRecipe:RecipeId,selectedId:string,top:number,bottom:number,now:number,recipePage=0,alchemyAt=0,selectedQuantity=1):Element[]{
 const p=new Page(top,bottom),job=store.state.job,d=disciples.find(v=>v.id===(job?.discipleId??selectedId)),recipe=RECIPES.find(v=>v.id===(job?.recipeId??selectedRecipe))!,seconds=job?remainingSeconds(job,now):0,quantity=job?.quantity??selectedQuantity;
 p.panel('alchemy-paper',17,0,716,1000,'#142F2E','#BEAA79');p.header('炼 丹','草木为引 · 丹火通天');
 p.image('alchemy-temple','furnaceScene',24,81,702,493);p.panel('alchemy-stage-veil',24,81,702,493,'#102E2B24');
 p.panel('alchemy-stage-caption',42,94,258,83,'#173630C9','#D6BA7B');
 p.text('alchemy-stage-recipe',recipe.name,57,97,227,38,27,'#F7E9BD');p.text('alchemy-stage-state',job?(seconds?'炼制中 · 可离开页面':'已炼成 · 弟子已空闲'):'静炉待方 · 候灵机',55,138,233,28,18,'#E0CDA4');
 p.panel('alchemy-time-seal',588,98,111,41,'#173630C9','#D5BB80');p.text('furnace-time',job?timeLabel(seconds):'静 炉',592,101,103,34,19,'#F5E8BF');
 p.button('alchemy-quantity-minus','−',321,101,52,45,job?'blocked':'alchemy:quantity:minus');
 p.panel('alchemy-quantity-value',381,101,125,45,'#173630DF','#D5BB80');p.text('alchemy-quantity-label','× '+quantity,381,101,125,45,26,'#F5E8BF');
 p.button('alchemy-quantity-plus','+',514,101,52,45,job?'blocked':'alchemy:quantity:plus');
 p.text('alchemy-batch-time',job?'本炉 '+quantity+' 颗 · 全部完成后领取':'总耗时 '+timeLabel(Math.ceil(recipe.seconds*quantity/(d?qualityChances(d).speed:1)))+' · 完炉领取',306,150,266,31,18,'#E0CDA4');
 if(job){const progress=seconds?Math.min(1,(now-job.startedAt)/(job.endsAt-job.startedAt)):1,ring=p.panel('alchemy-rune-ring',242,197,270,270,'#EBC36B18','#EBD08A9C',undefined,135);ring.strokeWidth=3;ring.motion='breath';ring.opacity=.66;
  for(let i=0;i<8;i++){const a=i*Math.PI/4;p.panel('alchemy-rune-'+i,367+Math.cos(a)*131-5,328+Math.sin(a)*131-5,10,10,i/8<=progress?'#F5D890':'#AAAD9870',undefined,undefined,5);}
  if(seconds){const flames:[[number,number,number,number,number],[number,number,number,number,number],[number,number,number,number,number]]=[[320,393,110,155,.86],[274,426,87,121,.64],[394,425,82,121,.68]];
   flames.forEach(([x,y,w,h,opacity],i)=>p.e.push({id:'alchemy-fire-'+i,kind:'image',image:'alchemyFlame',x,y:p.y(y),w,h:h*p.scale,fit:'contain',opacity,motion:'flame'}));}
  else{p.art('furnace-ready-pill',recipe.id,324,268,103,97);p.e[p.e.length-1].motion='float';p.text('furnace-ready-label','丹 成',301,375,148,52,33,'#F9E3A9');}
  for(let i=0;i<3;i++){const steam=p.panel('alchemy-steam-'+i,289+i*56,239-i%2*19,20,64,'#F7F1DB28',undefined,undefined,12);steam.motion='breath';steam.opacity=.18;}
 }
 p.panel('alchemy-lower-scene',24,574,702,421,'#173934','#B59D65');
 p.panel('alchemy-material-strip',43,522,664,51,'#173A34E5','#BBA471');
 const materials:{id:'herb'|AlchemyArtId;label:string;value:string}[]=[{id:'herb',label:'灵草',value:store.state.herbs+'/'+recipe.herbs*quantity},{id:'spirit_stone',label:'灵石',value:store.state.stones+'/'+recipe.stones*quantity}];
 for(const [id,required] of Object.entries(recipe.materials) as [MaterialId,number][])materials.push({id,label:materialName(id),value:store.state.materials[id]+'/'+required*quantity});
 const materialSlot=640/materials.length;
 materials.forEach(({id,label,value},i)=>{const x=54+i*materialSlot;if(id==='herb')p.icon('material-icon-'+i,'herb',x,528,36,'#7D7854');else p.art('material-icon-'+i,id,x,528,36,36);
  p.text('material-'+i,label+' '+value,x+40,528,materialSlot-42,37,18,'#F3E7C6','left');});
 p.text('alchemy-section-recipe','丹 方',48,590,139,35,26,'#F4E3B7','left');p.text('alchemy-recipe-hint','左右滑动择方',426,594,172,31,19,'#B6C8AE');
 p.button('recipes-prev','‹',603,590,49,37,'recipes:prev');p.button('recipes-next','›',659,590,49,37,'recipes:next');
 RECIPES.filter(v=>v.tag!=='旧藏').slice(recipePage,recipePage+3).forEach((item,i)=>{const x=43+i*226,chosen=item.id===recipe.id,y=635+(chosen?-4:0),card=p.panel('recipe-'+item.id,x,y,214,116,chosen?'#35574F':'#233D3A',chosen?'#F1CD7D':'#8E9E85','recipe:'+item.id,12);card.strokeWidth=chosen?3:1.5;
  p.panel('recipe-art-glow-'+item.id,x+7,y+20,75,75,chosen?'#E7C57950':'#6C9B8A40',undefined,undefined,38);
  p.art('recipe-art-'+item.id,item.id,x+12,y+23,67,67);p.text('recipe-name-'+item.id,item.name,x+84,y+13,119,38,23,'#F5E8BD','left');
  p.text('recipe-effect-'+item.id,item.subtitle.split(' / ')[0],x+84,y+54,120,29,17,'#C3D4BE','left');p.text('recipe-tag-'+item.id,chosen?'◆ 当前丹方':item.tag,x+10,y+91,190,22,17,chosen?'#E8CB87':'#AFC4AE','left');});
 p.panel('alchemy-disciple-paper',43,762,664,126,'#24443FD9','#BBAA76');
 p.panel('alchemist-portrait-well',54,772,94,105,'#D4E0D2','#D2BE87');
 if(d)p.image('alchemist-portrait',discipleArt(d),60,777,82,95,{x:.12,y:.025,w:.6,h:.36});
 p.text('alchemist-kicker','主 炉 弟 子',160,772,314,24,18,'#DAC28E','left');
 p.text('alchemist-name',d?.name??'暂无主炉弟子',160,798,316,34,27,'#F8E9BE','left');
 p.text('alchemist-stats',d?d.path+' · 炼丹 '+d.alchemy:'请先招募弟子',160,831,316,26,19,'#C6D7BF','left');
 const q=d?qualityChances(d):null;p.text('alchemy-chances',q?'成丹 '+Math.round(q.success*100)+'% · 良品 '+q.良品+'% · 上品 '+q.上品+'%':'选择弟子后显示成丹机会',160,856,316,24,18,'#E0C58B','left');
 p.panel('alchemist-divider',488,777,2,95,'#AAB99A');
 p.button('alchemist-choose',job?'主 炉 锁 定':'更 换 主 炉',507,790,181,55,'alchemist:choose');
 p.text('alchemy-note',d?.trait==='alchemy_genius'?'炼丹奇才 · 丹成 ×2':job?'此炉已锁定主炉':'择人入炉 · 丹火可启',505,852,186,28,18,d?.trait==='alchemy_genius'?'#E1C07B':'#BCD0B7');
 RECIPES.filter(v=>v.tag!=='旧藏').slice(0,3).forEach((item,i)=>p.text('pill-'+item.id,item.name+' ×'+store.count(item.id),54+i*225,896,212,20,18,'#D1D6B6'));
 const block=job?'':store.canStart(recipe.id,d,quantity),changeDisciple=!!block&&(/弟子|资质|空闲/.test(block));if(block)p.text('alchemy-block-note',block,54,916,642,19,16,'#E9BBA5');
 p.button('alchemy-main',job?(seconds?'炼制中 · 可离开页面':'领 取 丹 药'):block?changeDisciple?'更换空闲主炉':'暂不可开炉 · 查看材料':'开 炉 炼 丹',126,936,498,57,job&&seconds?'blocked':job?'alchemy-collect':block?changeDisciple?'alchemist:choose':'blocked':'alchemy-start',true);
 if(job&&alchemyAt&&now-alchemyAt<1100){for(let i=0;i<materials.length;i++){const x=319+i*47,y=p.y(298),id=materials[i].id,flight:Element=id==='herb'?{id:'alchemy-material-flight-'+i,kind:'icon',icon:'herb',x,y,w:32,h:32,color:'#F8DC9B'}:{id:'alchemy-material-flight-'+i,kind:'image',image:'alchemyItems',crop:alchemyIconCrop(id),fit:'contain',x,y,w:32,h:32};flight.transition={at:alchemyAt+i*160,duration:650,dx:80+i*materialSlot-x,dy:p.y(532)-y,scale:.7};p.e.push(flight);}p.e.push({id:'alchemy-ignition',kind:'image',image:'alchemyFlame',x:306,y:p.y(390),w:138,h:150*p.scale,fit:'contain',opacity:.68,motion:'impact',effectAt:alchemyAt});}
 return p.e;
}
export function formalExplore(store:AdventureStore,top:number,bottom:number,now:number,map:number,exploreAt=0):Element[]{
 const p=new Page(top,bottom),job=store.state.expedition,selected=job?.map??map,area=MAPS[selected],seconds=job?Math.max(0,Math.ceil((job.endsAt-now)/1000)):0,routeIndex=job?.route??store.exploreRoute,route=EXPLORATION_ROUTES[routeIndex];
 p.panel('explore-paper',17,0,716,1000,'#183633','#BFAA7B');p.header('山 河 游 历','一人入山河 · 行经诸缘 · 修为与法宝归宗');
 p.image('world-map-art','gameplayAtlas',24,81,702,610,{x:1/3,y:.08,w:1/3,h:.84});p.panel('explore-map-wash',24,81,702,610,'#F8F1DD0D');
 const coords:[[number,number],[number,number],[number,number],[number,number]]=[[133,178],[480,270],[202,424],[512,545]],progress=job?Math.min(1,Math.max(0,(now-job.startedAt)/(job.endsAt-job.startedAt))):0,visited=job?job.events.filter(v=>v.at<=now):[];
 const line=(id:string,a:[number,number],b:[number,number],color:string,width=5)=>{const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),item=p.panel(id,(a[0]+b[0]-len)/2,(a[1]+b[1]-width)/2,len,width,color);item.rotation=-Math.atan2(dy,dx)*180/Math.PI;};
 const destination=coords[selected],bend=(routeIndex-1)*56,midpoint:[number,number]=[(coords[0][0]+destination[0])/2+bend,(coords[0][1]+destination[1])/2-54],routePoints:[number,number][]=selected===0?[coords[0],[coords[0][0]+85+bend,coords[0][1]+58],coords[0]]:[coords[0],midpoint,destination];
 for(let i=0;i<routePoints.length-1;i++){line('explore-path-'+i,routePoints[i],routePoints[i+1],'#172F2BBD',10);line('explore-path-gold-'+i,routePoints[i],routePoints[i+1],'#F8D580D9',5);if(job&&progress>i/(routePoints.length-1))line('explore-lit-path-'+i,routePoints[i],routePoints[i+1],'#FFF5C0',3);}
 const chosenDisciple=store.disciples.find(store.state.squad[0]),selectedRequirement=chosenDisciple?store.explorationRequirement(selected,chosenDisciple.id):'';
 MAPS.forEach((m,i)=>{const [x,y]=coords[i],chosen=i===selected,active=job&&chosen,done=!!job&&!seconds&&chosen,locked=!!chosenDisciple&&!!store.explorationRequirement(i,chosenDisciple.id),color=locked?'#5D6761':done?'#BA9854':active?'#36766D':chosen?'#C29E5B':'#507369';p.panel('map-halo-'+i,x-36,y-36,72,72,chosen?'#F4D88B71':'#E5D8AF5C',undefined,undefined,36);
  const ring=p.panel('map-'+i,x-27,y-27,54,54,color,chosen?'#FAE6AD':'#D1D5BB',job?undefined:'map:'+i,27);ring.strokeWidth=chosen?3:1.5;if(active)ring.motion='breath';
  p.text('map-number-'+i,['山','河','境','缘'][i],x-18,y-18,36,36,21,'#FFF3D0');p.panel('map-label-bg-'+i,x-83,y+37,166,34,'#183A33C9',chosen?'#E5CB8D':'#8FAF99');p.text('map-name-'+i,m.name,x-80,y+38,160,31,chosen?23:19,'#FFF0C8');if(chosen||locked)p.text('map-realm-'+i,locked?'需'+REALM_NAMES[MAJOR_REALMS[m.realmIndex]]+' · 未解锁':m.realm,x-84,y+73,168,24,18,locked?'#E9BEA9':'#F1E3BC');});
 p.panel('explore-map-seal',613,96,78,162,'#173D35D9','#DCC68D');p.text('explore-map-seal-label','山\n河\n游\n历',631,102,42,149,24,'#F8E7B7');
 if(job){const seg=Math.min(routePoints.length-2,Math.floor(progress*(routePoints.length-1))),t=Math.max(0,Math.min(1,progress*(routePoints.length-1)-seg)),a=routePoints[seg],b=routePoints[seg+1],x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;
  const journey={startedAt:job.startedAt,endsAt:job.endsAt,points:routePoints.map(([px,py])=>({x:px,y:p.y(py)}))};
  const ring=p.panel('explore-disciple-ring',x-24,y-25,48,48,'#E9D692','#52796E',undefined,24);ring.motion='journey';ring.journey=journey;
  p.icon('explore-disciple-marker','disciple',x-15,y-17,31,'#325F5A');const marker=p.e[p.e.length-1];marker.motion='journey';marker.journey=journey;
  p.text('explore-current-node','第 '+Math.min(job.events.length,Math.max(1,visited.length+1))+' / '+job.events.length+' 处',318,599,223,35,21,'#315C54');
  const earnedStones=visited.reduce((n,v)=>n+v.stones,0),earnedHerbs=visited.reduce((n,v)=>n+v.herbs,0),latest=visited[visited.length-1],traveler=store.disciples.find(job.ids[0]);
  p.panel('explore-live-paper',37,708,676,213,'#F8F0DDEB','#C4B07C');p.text('explore-live-heading',seconds?'游历进行中 · 归期 '+timeLabel(seconds):'终点已至 · 游历归来',54,720,644,40,26,INK,'left');
  p.text('explore-live-disciple',(traveler?.name??'弟子')+' · '+area.name+' · '+route.name,54,767,645,31,20,'#617C70','left');p.panel('explore-earnings-card',54,808,271,94,'#E0E8D9','#ABC2AF');
  p.text('explore-earnings-title','本 次 收 获',66,815,247,28,20,'#3B6B60');p.text('explore-live-loot','灵石 '+earnedStones+' · 灵草 '+earnedHerbs,66,848,247,35,22);
  p.text('explore-event-title','最近见闻',349,810,337,30,20,'#6B765D','left');p.text('explore-event-body',latest?latest.node+' · '+latest.title:'弟子正循墨线前行',349,844,339,43,20,INK,'left');
  p.button('journal-open','游 历 见 闻',493,926,203,54,'journal:open');if(seconds)p.text('explore-main-status','游历中 · '+timeLabel(seconds)+'后返回',54,926,423,54,24,'#E5D4AB');else p.button('explore-main','领 取 游 历 收 获',54,926,423,54,'explore:collect',true);
  if(latest&&now-latest.at<1100){p.icon('explore-event-flight','herb',468,840,31,'#C89E5C');p.e[p.e.length-1].transition={at:latest.at,duration:700,dx:x-468,dy:p.y(y)-p.y(840),scale:.75};}
 }else{p.panel('explore-route-stage',24,691,702,306,'#173A36','#BDA875');p.text('explore-area-title',area.name+' · '+area.realm,43,700,631,37,27,'#F5E8C2','left');p.text('explore-area-note',selectedRequirement?selectedRequirement:'可得修为、材料、灵草与法宝；遇险失利会减少单节点所得。',43,739,635,26,18,selectedRequirement?'#E9BEA9':'#C6D4BE','left');
  EXPLORATION_ROUTES.forEach((r,i)=>{const x=39+i*226,chosen=i===routeIndex,y=775+(chosen?-4:0),card=p.panel('route-'+i,x,y,214,118,'#24453E',chosen?'#EBCB83':'#849E8B','route:'+i,10);card.strokeWidth=chosen?3:1.5;
   p.image('route-scene-'+i,'gameplayAtlas',x+5,y+5,204,64,{x:1/3,y:.08+i*.19,w:1/3,h:.26},.91);p.panel('route-scene-shade-'+i,x+5,y+39,204,30,'#143D35B8');
   p.text('route-name-'+i,r.name,x+7,y+39,200,30,22,'#FFF2CE');p.text('route-time-'+i,r.minutes+'分 · '+r.nodes+'节点',x+8,y+72,198,22,18,'#DFE5C8');p.text('route-reward-'+i,'收获×'+r.rewardMultiplier.toFixed(2)+' 稀有×'+r.rareMultiplier.toFixed(2)+' 险'+Math.round(r.risk*100)+'%',x+7,y+95,200,20,15,chosen?'#F0D28C':'#BCD2B7');});
  p.text('explore-risk-note','险%为每节点危险事件机会；失利会少得该节点收获，不伤弟子。',44,891,659,25,16,'#D8D9B9','left');
  const traveler=store.disciples.find(store.state.squad[0]),travelerBusy=traveler&&store.busy(traveler.id);p.panel('explore-traveler-paper',43,903,661,38,'#2B534C','#ACBA91','squad:0');
  p.text('explore-traveler-name',traveler?'同行 · '+traveler.name+' '+realmName(store.cultivation(traveler.id))+' 气运 '+traveler.luck+(travelerBusy?' · 任务中':'')+' ›':'选择游历弟子 ›',54,904,639,34,20,'#F3E7C5','left');p.button('explore-main',!traveler?'先选游历弟子':travelerBusy?'弟子忙碌 · 更换':selectedRequirement?'境 界 不 足':'启 程 游 历',141,947,468,46,!traveler||travelerBusy?'squad:0':selectedRequirement?'blocked':'explore:start',true);
 }
 if(job&&exploreAt&&now-exploreAt<1200){p.icon('explore-depart-light-0','disciple',151,194,37,'#E7C46F');p.e[p.e.length-1].transition={at:exploreAt,duration:1000,dx:-88,dy:280*p.scale};}
 return p.e;
}
export function alchemyResultView(receipt:RewardReceipt,height:number,returnName=''):Element[]{
 const e:Element[]=[],reward=receipt.rewards[0],failed=reward?.value===0;
 const panel=(id:string,x:number,y:number,w:number,h:number,fill:string,stroke?:string,action?:string,radius=10)=>e.push({id,kind:'panel',x,y,w,h,fill,stroke,radius,action});
 const text=(id:string,value:string,x:number,y:number,w:number,h:number,size:number,color=INK)=>e.push({id,kind:'text',text:value,x,y,w,h,size,color,align:'center'});
 panel('alchemy-result-paper',0,0,750,height,'#F4EEDD');
 e.push({id:'alchemy-result-furnace',kind:'image',image:'furnaceScene',x:0,y:0,w:750,h:height*.62,fit:'cover',opacity:failed?.58:.93});
 panel('alchemy-result-wash',0,0,750,height*.62,failed?'#D8E1D977':'#F1E8CC36');
 panel('alchemy-result-header',49,73,652,88,INK,'#D7B976');text('alchemy-result-title',failed?'丹 火 未 成':'丹 成 入 匣',75,88,600,58,40,'#F4DEAF');
 panel('alchemy-result-halo',247,height*.33,256,256,failed?'#D5DAC4C4':'#E9CB79BD','#F2D896',undefined,128);
 const resultRecipe=RECIPES.find(item=>item.name===reward?.label);
 e.push({id:'alchemy-result-pill',kind:'image',image:'alchemyItems',x:289,y:height*.33+40,w:172,h:176,fit:'contain',crop:alchemyIconCrop(resultRecipe?.id??'qi'),opacity:failed?.33:1});
 panel('alchemy-result-stage',0,height*.59,750,height*.41,'#F4EEDD');
 text('alchemy-result-name',failed?'炉 火 未 成':reward?.label??'丹药',63,height*.60,624,64,38);
 text('alchemy-result-quality',receipt.subtitle,59,height*.65,632,45,24,'#8D753F');
 panel('alchemy-result-earnings',49,height*.71,652,170,'#F8F1DF','#C9B281',undefined,12);
 text('alchemy-result-earnings-title',failed?'炉 火 余 韵':'此 炉 所 得',79,height*.72,592,42,26,'#856B3B');
 text('alchemy-result-count',failed?'材料已消耗 · 可重新择方':'丹药 ×'+reward.value+' · 已收入丹匣',80,height*.785,590,50,26,'#526A5E');
 text('alchemy-result-detail',receipt.detail,59,height*.845,632,50,22,'#61796A');
 if(returnName){panel('alchemy-result-close',51,height-137,300,72,'#327066','#D4B775','alchemy:return',12);text('alchemy-result-close-label','返回'+returnName+'培养',51,height-137,300,72,24,'#FFF4DD');panel('alchemy-result-continue',381,height-137,318,72,'#496B5F','#D4B775','close',12);text('alchemy-result-continue-label','继续炼制',381,height-137,318,72,25,'#FFF4DD');}
 else{panel('alchemy-result-close',123,height-137,504,72,'#327066','#D4B775','close',12);text('alchemy-result-close-label',failed?'返 回 丹 炉':'继 续 炼 制',123,height-137,504,72,29,'#FFF4DD');}return e;
}
export function exploreResultView(receipt:RewardReceipt,height:number,portrait?:Element['image']):Element[]{
 const e:Element[]=[],panel=(id:string,x:number,y:number,w:number,h:number,fill:string,stroke?:string,action?:string,radius=9)=>e.push({id,kind:'panel',x,y,w,h,fill,stroke,radius,action}),text=(id:string,value:string,x:number,y:number,w:number,h:number,size=24,color='#27463F')=>e.push({id,kind:'text',text:value,x,y,w,h,size,color,align:'center'});
 panel('explore-result-paper',0,0,750,height,'#F4EFDF');
 e.push({id:'explore-result-landscape',kind:'image',image:'gameplayAtlas',x:0,y:0,w:750,h:height*.59,crop:{x:1/3,y:.08,w:1/3,h:.84},fit:'cover',opacity:.7});
 panel('explore-result-wash',0,0,750,height*.59,'#F5F1E63F');
 panel('explore-result-heading',54,90,642,81,'#22433F','#C5A366');
 text('explore-result-title','游 历 归 来',83,101,584,60,40,'#F7E8C3');
 panel('explore-result-route-plaque',60,185,418,55,'#F8F0DADD','#CDB681');
 text('explore-result-route',receipt.subtitle,69,191,400,41,23,'#395F54');
 if(portrait){panel('explore-result-portrait-frame',260,250,450,height*.59-258,'#E8E4D4','#D2BA80');e.push({id:'explore-result-disciple',kind:'image',image:portrait,x:268,y:258,w:434,h:height*.59-274,fit:'cover',clip:true});}
 panel('explore-result-poem-scroll',63,height*.35,112,252,'#183E38D9','#D9BD7E');
 text('explore-result-poem','山\n河\n有\n遇\n自\n来',88,height*.35+15,63,220,30,'#F5E4B5');
 panel('explore-result-earnings',47,height*.60,656,190,'#F3ECD9','#BFA97A',undefined,14);
 text('explore-result-earnings-title','此 行 所 得',82,height*.60+12,586,50,29,'#7C683B');
 receipt.rewards.forEach((r,i)=>{const x=68+i*210;e.push({id:'explore-result-icon-'+i,kind:'icon',icon:r.icon,x:x+72,y:height*.60+77,w:48,h:48,color:'#39786C'});text('explore-result-reward-'+i,r.label+'  +'+r.value,x,height*.60+135,194,49,24,'#2E574E');});
 const detailY=height*.60+197,detailH=Math.max(95,height-145-detailY),lines=receipt.detail.split('\n').length,lineHeight=Math.min(26,detailH/Math.max(1,lines));
 text('explore-result-detail',receipt.detail,69,detailY,612,detailH,Math.max(17,Math.min(20,lineHeight-3)),'#657A6A');e[e.length-1].lineHeight=lineHeight;
 panel('explore-result-again',45,height-138,317,72,'#326C62','#C5AA70','explore:again',13);
 text('explore-result-again-label','再次游历',45,height-138,317,72,27,'#FFF4DB');
 panel('explore-result-close',389,height-138,317,72,'#326C62','#C5AA70','explore:adjust',13);
 text('explore-result-close-label','调整后出发',389,height-138,317,72,27,'#FFF4DB');
 return e;
}
