import {Element} from './HomeView';
import {ModulePage} from './ModuleTheme';
import {Disciple} from '../disciple/DiscipleData';
import {discipleArt} from '../disciple/DiscipleDossier';
import {AlchemyStore} from '../alchemy/AlchemyStore';
import {RECIPES,RecipeId,qualityChances,remainingSeconds,timeLabel} from '../alchemy/AlchemyData';
import {materialName,MaterialId} from '../alchemy/MaterialData';
import {alchemyIconCrop,AlchemyArtId} from '../alchemy/AlchemyIcons';

const INK='#213F3B',JADE='#285B50',MUTED='#6A7868';
const RECIPE_EFFECTS:Partial<Record<RecipeId,string>>={break:'突破成功率\n+5%',heal:'恢复生命\n20%–40%',burst:'15秒攻击\n+15%–40%',ward:'入场生命\n+10%–30%',war:'入场攻击\n+8%–25%',revive:'抵御致命伤\n恢复15%–35%'};

/** The furnace stays scenic; every crafting choice belongs to one paper workbench. */
export function formalAlchemy(store:AlchemyStore,disciples:Disciple[],selectedRecipe:RecipeId,selectedId:string,top:number,bottom:number,now:number,recipePage=0,alchemyAt=0,selectedQuantity=1):Element[]{
 const p=new ModulePage(top+52,bottom),job=store.state.job;
 const d=disciples.find(v=>v.id===(job?.discipleId??selectedId));
 const recipe=RECIPES.find(v=>v.id===(job?.recipeId??selectedRecipe))!;
 const seconds=job?remainingSeconds(job,now):0,quantity=job?.quantity??selectedQuantity;
 const chances=d?qualityChances(d):null;
 const block=job?'':store.canStart(recipe.id,d,quantity),changeDisciple=!!block&&(/弟子|资质|空闲/.test(block));

 p.image('alchemy-temple','furnaceScene',23,90,704,346,undefined,1,'contain');
 p.paper('alchemy-stage-caption',25,0,700,90);
 p.text('alchemy-stage-recipe',recipe.name,49,8,255,40,32,INK,'left','brush');
 p.text('alchemy-stage-state',job?(seconds?'丹火已起 · 可离开页面':'已炼成 · 弟子已空闲'):block?'静炉待方':'静炉待方 · 候灵机',50,61,block?130:650,23,19,MUTED,'left');
 if(block)p.text('alchemy-block-note',block,187,61,514,23,18,'#9C5544','left');
 p.tag('alchemy-time-seal',job?(seconds?'炼制中':'丹药已成'):'丹炉空闲',551,17,150,42,true);
 p.text('furnace-time',job?timeLabel(seconds):'草木为引 · 丹火通天',324,15,211,37,job?28:19,job?JADE:MUTED);

 if(job){
  const progress=seconds?Math.min(1,(now-job.startedAt)/(job.endsAt-job.startedAt)):1;
  const ring=p.panel('alchemy-rune-ring',246,130,258,258,'#EBC36B12','#EBD08A9C',undefined,129);
  ring.strokeWidth=3;ring.motion='breath';ring.opacity=.66;
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4;
   p.panel('alchemy-rune-'+i,370+Math.cos(a)*126,254+Math.sin(a)*126,10,10,i/8<=progress?'#F5D890':'#AAAD9870',undefined,undefined,5);
  }
  if(seconds){
   const flames:number[][]=[[320,297,110,131,.86],[274,315,87,113,.64],[394,315,82,113,.68]];
   flames.forEach(([x,y,w,h,opacity],i)=>p.e.push({id:'alchemy-fire-'+i,kind:'image',image:'alchemyFlame',x,y:p.y(y),w,h:h*p.scale,fit:'contain',opacity,motion:'flame'}));
  }else{
   p.art('furnace-ready-pill',recipe.id,324,196,103,97);
   p.e[p.e.length-1].motion='float';
   p.text('furnace-ready-label','丹 成',301,299,148,52,33,'#FFF0C4','center','brush');
  }
  for(let i=0;i<3;i++){
   const steam=p.panel('alchemy-steam-'+i,289+i*56,168-i%2*19,20,64,'#F7F1DB28',undefined,undefined,12);
   steam.motion='breath';steam.opacity=.18;
  }
 }

 p.paper('alchemy-material-strip',25,436,700,57);
 const materials:{id:'herb'|AlchemyArtId;label:string;value:string}[]=[
  {id:'herb',label:'灵草',value:store.state.herbs+' / '+recipe.herbs*quantity},
  {id:'spirit_stone',label:'灵石',value:store.state.stones+' / '+recipe.stones*quantity},
 ];
 for(const [id,required] of Object.entries(recipe.materials) as [MaterialId,number][]){
  materials.push({id,label:materialName(id),value:store.state.materials[id]+' / '+required*quantity});
 }
 const materialSlot=660/materials.length;
 materials.forEach(({id,label,value},i)=>{
  const x=45+i*materialSlot;
  if(id==='herb')p.icon('material-icon-'+i,'herb',x,449,32,JADE);
  else p.art('material-icon-'+i,id,x,446,36,36);
  if(materials.length>2){
   p.text('material-name-'+i,label,x+42,442,materialSlot-49,23,18,MUTED,'left');
   p.text('material-'+i,value,x+42,466,materialSlot-49,22,19,INK,'left');
  }else p.text('material-'+i,label+' '+value,x+43,448,materialSlot-53,33,23,INK,'left');
  if(i)p.panel('material-divider-'+i,x-10,450,1,28,'#C4B17E66');
 });

 // Quantity, recipe and performer are deliberately grouped in the same panel.
 p.paper('alchemy-paper',25,507,700,408);
 p.text('alchemy-section-quantity','炼制数量',47,522,157,35,26,INK,'left','brush');
 p.text('alchemy-batch-time',job?'本炉 '+quantity+' 颗 · 完炉领取':'总耗时 '+timeLabel(Math.ceil(recipe.seconds*quantity/(chances?.speed??1)))+' · 完炉领取',47,561,330,25,18,MUTED,'left');
 p.button('alchemy-quantity-minus','−',420,524,61,52,job?'blocked':'alchemy:quantity:minus');
 p.panel('alchemy-quantity-value',491,524,136,52,'#FFF9E9','#C6AD76',undefined,6);
 p.text('alchemy-quantity-label','× '+quantity,491,524,136,52,28,INK);
 p.button('alchemy-quantity-plus','+',638,524,61,52,job?'blocked':'alchemy:quantity:plus');
 p.panel('alchemy-workbench-divider',47,592,651,1,'#C4B17E70');

 p.text('alchemy-section-recipe','丹 方',47,601,146,34,27,INK,'left','brush');
 p.text('alchemy-recipe-hint','左右滑动择方',379,601,185,34,19,MUTED);
 p.button('recipes-prev','‹',575,598,56,42,'recipes:prev');
 p.button('recipes-next','›',643,598,56,42,'recipes:next');
 RECIPES.filter(v=>v.tag!=='旧藏').slice(recipePage,recipePage+3).forEach((item,i)=>{
  const x=43+i*223,chosen=item.id===recipe.id,y=650;
  const card=p.panel('recipe-'+item.id,x,y,217,110,chosen?'#E0E9D6':'#FAF4E6',chosen?JADE:'#C9B780','recipe:'+item.id,7);
  card.strokeWidth=chosen?2.6:1.4;
  p.panel('recipe-inner-'+item.id,x+5,y+5,207,100,'#FFFFFF00',chosen?'#A2B69A':'#D6C69C',undefined,4);
  p.panel('recipe-art-glow-'+item.id,x+8,y+19,69,69,chosen?'#B9CCAB66':'#E5D7AF44',undefined,undefined,35);
  p.art('recipe-art-'+item.id,item.id,x+10,y+17,68,68);
  p.text('recipe-name-'+item.id,item.name,x+84,y+10,122,32,24,INK,'left','brush');
  const effect=RECIPE_EFFECTS[item.id]??item.subtitle.split(' / ')[0];
  p.text('recipe-effect-'+item.id,effect,x+83,y+44,123,40,17,MUTED,'left');
  p.text('recipe-tag-'+item.id,chosen?'◆ 当前丹方':item.tag,x+12,y+85,192,21,17,chosen?'#9B7938':MUTED,'left');
 });

 p.panel('alchemy-disciple-paper',43,773,663,105,'#F7F0DFD9','#CBB580',undefined,5);
 p.panel('alchemist-portrait-well',52,781,87,89,'#D4E0D2','#C7AE6F',undefined,4);
 if(d)p.image('alchemist-portrait',discipleArt(d),56,785,79,81,{x:.12,y:.025,w:.6,h:.36});
 p.text('alchemist-kicker','主 炉 弟 子',153,780,300,22,18,'#907139','left');
 p.text('alchemist-name',d?.name??'暂无主炉弟子',153,802,300,32,26,INK,'left','brush');
 p.text('alchemist-stats',d?d.path+' · 炼丹 '+d.alchemy:'请先招募弟子',153,836,301,25,20,MUTED,'left');
 p.panel('alchemist-divider',485,785,1,78,'#C4B17E70');
 p.button('alchemist-choose',job?'主炉锁定':'更换主炉',503,788,185,49,job?'blocked':'alchemist:choose');
 p.text('alchemy-note',d?.trait==='alchemy_genius'?'炼丹奇才 · 丹成 ×2':job?'此炉已锁定主炉':'择人入炉 · 丹火可启',497,845,197,24,17,d?.trait==='alchemy_genius'?'#9B7938':MUTED);
 p.text('alchemy-chances',chances?'成丹 '+Math.round(chances.success*100)+'% · 良品 '+chances.良品+'% · 上品 '+chances.上品+'%':'选择弟子后显示成丹机会',47,884,649,24,20,'#8A6A32');

 RECIPES.filter(v=>v.tag!=='旧藏').slice(0,3).forEach((item,i)=>p.text('pill-'+item.id,item.name+' ×'+store.count(item.id),45+i*223,911,212,22,19,INK));
 const action=job&&seconds?'blocked':job?'alchemy-collect':block?changeDisciple?'alchemist:choose':'blocked':'alchemy-start';
 const label=job?(seconds?'炼制中 · 可离开页面':'领 取 丹 药'):block?changeDisciple?'更换空闲主炉':'暂不可开炉 · 查看材料':'开 炉 炼 丹';
 p.button('alchemy-main',label,117,936,516,64,action,true);

 if(job&&alchemyAt&&now-alchemyAt<1100){
  for(let i=0;i<materials.length;i++){
   const x=319+i*47,y=p.y(231),id=materials[i].id;
   const flight:Element=id==='herb'?{id:'alchemy-material-flight-'+i,kind:'icon',icon:'herb',x,y,w:32,h:32,color:'#F8DC9B'}:{id:'alchemy-material-flight-'+i,kind:'image',image:'alchemyItems',crop:alchemyIconCrop(id),fit:'contain',x,y,w:32,h:32};
   flight.transition={at:alchemyAt+i*160,duration:650,dx:61+i*materialSlot-x,dy:p.y(454)-y,scale:.7};p.e.push(flight);
  }
  p.e.push({id:'alchemy-ignition',kind:'image',image:'alchemyFlame',x:306,y:p.y(298),w:138,h:137*p.scale,fit:'contain',opacity:.68,motion:'impact',effectAt:alchemyAt});
 }
 return p.e;
}
