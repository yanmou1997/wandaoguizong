import {Element} from '../ui/HomeView';
import {roguePreparation} from './RoguePreparation';
import {MODULE_GOLD,MODULE_INK,MODULE_PAPER} from '../ui/ModuleTheme';
import {RogueStore,Carry} from './RogueStore';
import {ARTIFACTS,ARTIFACT_COLORS,ARTIFACT_QUALITY_NAMES,artifactArtCrop,artifactDefinition,artifactDescriptions,qualityIndex} from '../progression/ArtifactData';
import {realmName} from '../progression/RealmData';
import {RECIPES,PILL_QUALITIES,CULTIVATION_PILLS,DUNGEON_PILLS} from '../alchemy/AlchemyData';
import {alchemyIconCrop} from '../alchemy/AlchemyIcons';
import {discipleArt} from '../disciple/DiscipleDossier';
import {DUNGEONS,DungeonId} from './DungeonConfig';
const INK='#18383B',GOLD='#C7A45B',PAPER='#F7F3E8';
export class RogueUI {
 items:Element[]=[];constructor(public y:number=0,public s=1){}
 panel(id:string,x:number,y:number,w:number,h:number,fill=INK,action?:string,stroke=GOLD){this.items.push({id,kind:'panel',x,y:this.y+y*this.s,w,h:h*this.s,fill,stroke,radius:10,action});}
 text(id:string,text:string,x:number,y:number,w:number,h=32,size=24,color=PAPER){this.items.push({id,kind:'text',text,x,y:this.y+y*this.s,w,h:h*this.s,size,color,align:'center'});}
 button(id:string,text:string,x:number,y:number,w:number,h:number,action:string,primary=false){this.panel(id,x,y,w,h,primary?'#A8874E':'#2D6F68',action);this.items[this.items.length-1].gradient=primary?['#D9C087','#8A6737']:['#4B827B','#234C50'];this.text(id+'-label',text,x,y,w,h,26);}
 sprite(id:string,cell:number,x:number,y:number,w:number,h:number,opacity=1){this.items.push({id,kind:'image',image:'spriteAtlas',x,y:this.y+y*this.s,w,h:h*this.s,crop:{x:cell%4/4,y:cell<4?0:.5,w:.25,h:.5},fit:'contain',clip:true,opacity});}
 artifact(id:string,artifactId:string,x:number,y:number,w:number,h:number){this.items.push({id,kind:'image',image:'artifactAtlas',x,y:this.y+y*this.s,w,h:h*this.s,crop:artifactArtCrop(artifactId),fit:'contain',clip:true});}
}
export function preparation(store:RogueStore,id:string,carry:Carry[],top:number,bottom:number,menu:string,page:number,artifactFilter='全部',dungeonId:DungeonId='qi_refining',dungeonCarouselStart=0){
 if(menu==='setup')return roguePreparation(store,id,top,bottom,dungeonId,dungeonCarouselStart);
 const a=store.adventure,d=a.disciples.find(id)??a.disciples.state.disciples[0],ui=new RogueUI(top+99,(bottom-top-111)/1000),dungeon=DUNGEONS[dungeonId];
 ui.panel('rogue-heading',25,0,700,75,'#18383BEF');ui.text('rogue-title',menu==='grow'?'弟子 · 使用培养丹':menu==='artifacts'?'宗 门 法 宝 库':menu==='pills'?'行囊 · 携带秘境丹':menu==='disciples'?'选择一位出战弟子':dungeon.name,40,8,670,40,34);ui.text('rogue-subtitle','道途、法宝与永久成长将在入场时锁定',40,49,670,24,20,'#C9D6BF');

  if(menu==='disciples')a.disciples.state.disciples.slice(page*6,page*6+6).forEach((v,i)=>{const x=38+i%2*344,y=103+Math.floor(i/2)*232;ui.panel('solo-'+v.id,x,y,330,212,a.busy(v.id)?'#576864':'#254F51','rogue:select:'+v.id);ui.items.push({id:'solo-art-'+v.id,kind:'image',image:discipleArt(v),x:x+6,y:ui.y+(y+6)*ui.s,w:120,h:155*ui.s,crop:{x:.1,y:0,w:.7,h:.48},fit:'cover',clip:true});ui.text('solo-name-'+v.id,v.name,x+125,y+15,196,43,29);ui.text('solo-state-'+v.id,`${v.path} · ${realmName(a.cultivation(v.id))}\n${a.busy(v.id)?'任务中':'可以出战'}`,x+128,y+75,190,79,23);ui.text('solo-aptitude-'+v.id,`天赋 ${v.talent} · 气运 ${v.luck}`,x+8,y+173,314,28,23);});
  if(menu==='artifacts'){
   ['全部','剑修','儒修'].forEach((v,i)=>ui.button('artifact-filter-'+i,v,35+i*232,92,218,50,'rogue:filter:'+v,v===artifactFilter));
   const owned=[...a.state.artifacts].filter(v=>artifactFilter==='全部'||artifactDefinition(v.id)?.path===artifactFilter).sort((x,y)=>qualityIndex(y.quality)-qualityIndex(x.quality)||y.obtainedAt-x.obtainedAt);
   const catalog=[...owned.map(item=>({def:artifactDefinition(item.id)!,item})),...ARTIFACTS.filter(def=>(artifactFilter==='全部'||def.path===artifactFilter)&&!owned.some(item=>item.id===def.id)).map(def=>({def,item:null}))];
   const visible=catalog.slice(page*6,page*6+6);
   visible.forEach(({def,item},i)=>{
     const owner=item&&a.disciples.state.disciples.find(v=>v.artifactId===item.uid),match=def.path===d.path,detail=artifactDescriptions(def,item?.quality??'白');
     const x=35+i%2*347,y=163+Math.floor(i/2)*217,color=item?ARTIFACT_COLORS[qualityIndex(item.quality)]:'#C9B88D';
     ui.panel('artifact-item-'+i,x,y,330,204,'#19383BEF',undefined,color);
     ui.panel('artifact-model-frame-'+i,x+10,y+11,84,80,'#183438',undefined,color);
     ui.artifact('artifact-model-'+i,def.id,x+12,y+12,80,78);
     ui.text('artifact-name-'+i,(item?ARTIFACT_QUALITY_NAMES[item.quality]:'未得')+' · '+def.name,x+98,y+10,222,37,22,color);
     ui.text('artifact-path-'+i,def.path+' · '+(owner?'持有：'+owner.name:item?'宗门仓库':'游历中寻得'),x+98,y+49,222,28,17,'#D9DBC8');
     ui.text('artifact-active-'+i,def.active+'：'+detail.active,x+13,y+92,302,40,17,'#FFF3D6');
     ui.text('artifact-passive-'+i,def.passive+'：'+detail.passive,x+13,y+130,302,31,16,'#C5E3CF');
     const label=!item?'尚未获得':owner?.id===d.id?'已装备':owner?'同门已装备':match?'装备法宝':'仅限'+def.path;
     ui.button('artifact-equip-'+i,label,x+123,y+166,197,33,item&&match&&!owner?'rogue:equip:'+item.uid:'blocked');
     if(!item||!match||owner&&owner.id!==d.id){const button=ui.items.find(v=>v.id==='artifact-equip-'+i);if(button){button.fill='#58696A';button.gradient=['#697676','#45575A'];}}
   });
   if(d.artifactId)ui.button('artifact-unequip','卸 下 当 前 法 宝',191,818,368,49,'rogue:unequip');ui.button('artifact-prev','‹',40,878,125,44,'rogue:page:-1');ui.text('artifact-page',`${page+1} / ${Math.max(1,Math.ceil(catalog.length/6))}`,240,878,270,44,21);ui.button('artifact-next','›',585,878,125,44,'rogue:page:1');
  }
  if(menu==='pills'||menu==='grow'){const ids=menu==='grow'?CULTIVATION_PILLS.filter(pid=>pid!=='break'):DUNGEON_PILLS;ids.forEach((pid,i)=>{const y=98+i*145,recipe=RECIPES.find(r=>r.id===pid)!,count=carry.find(c=>c.id===pid);ui.panel('bag-'+pid,34,y,682,136,'#18383BEE');ui.items.push({id:'bag-art-'+pid,kind:'image',image:'alchemyItems',x:43,y:ui.y+(y+7)*ui.s,w:95,h:109*ui.s,crop:alchemyIconCrop(pid),fit:'contain'});ui.text('bag-name-'+pid,recipe.name,146,y+7,280,36,28);ui.text('bag-effect-'+pid,recipe.subtitle,138,y+49,405,28,21,'#D7CFA9');const q=PILL_QUALITIES.find(q=>a.alchemy.state.inventory[pid][q]>0);ui.text('bag-count-'+pid,`库存 ${a.alchemy.count(pid)}${count?' · 携带 '+count.count+' '+count.quality:q?' · 优先 '+q:''}`,140,y+89,373,30,21);ui.button('bag-action-'+pid,menu==='grow'?'使用':count?'增加 +1':'携带',547,y+16,152,48,menu==='grow'?'rogue:use:'+pid:'rogue:carry:'+pid);if(menu==='pills'&&count)ui.button('bag-remove-'+pid,'移除',547,y+78,152,44,'rogue:remove:'+pid);});}
  if(menu==='disciples'){ui.button('rogue-page-prev','‹',39,848,130,64,'rogue:page:-1');ui.text('rogue-page',String(page+1),190,848,365,64);ui.button('rogue-page-next','›',578,848,130,64,'rogue:page:1');}
  ui.button('rogue-back','返 回',212,925,326,62,'rogue:back',true);
 // Limit this treatment to preparation menus: the combat HUD also uses RogueUI.
 for(const item of ui.items){
  if(item.kind==='panel'&&!item.gradient){item.fill=item.id.startsWith('artifact-model-frame-')?'#DCE6D8':MODULE_PAPER;item.stroke=item.stroke??MODULE_GOLD;item.strokeWidth=1.7;}
  if(item.kind==='text'){
   item.font=item.id==='rogue-title'?'brush':'roster';item.lineHeight=(item.size??24)*1.12;
   if(!ui.items.some(button=>button.gradient&&item.id===button.id+'-label'))item.color=MODULE_INK;
  }
 }
 return ui.items;
}
