import type {Element,IconName} from './HomeView';
import type {RewardReceipt} from './RewardReceipt';
import {MATERIALS} from '../alchemy/MaterialData';
import {AlchemyArtId,alchemyIconCrop,alchemyIconImage} from '../alchemy/AlchemyIcons';
import {artifactDefinition,artifactArtCrop,ArtifactQuality,ARTIFACT_QUALITY_NAMES,qualityIndex} from '../progression/ArtifactData';
import {REGION_ART} from './ExploreMap';
import {ExplorationCanvas,exploreCutout,explorationScrollMarker,EXPLORE_INK as INK,EXPLORE_MUTED as MUTED} from './ExplorationTheme';
interface ArtifactGroup {id:string;quality:ArtifactQuality;count:number}
interface Loot {id:string;label:string;value:number;art?:AlchemyArtId;icon?:IconName;artifact?:ArtifactGroup}

/** A physical travel scroll grows with the real loot; the hero never shrinks to fit it. */
export function exploreResultView(receipt:RewardReceipt,height:number,portrait?:Element['image'],top=56,bottom=32):Element[]{
 const data=receipt.exploration,frame=new ExplorationCanvas(),header=new ExplorationCanvas(),headerTop=Math.max(90,top+4),bodyTop=headerTop+190,bodyBottom=height-bottom-180;
 const p=new ExplorationCanvas(headerTop,true),footer=new ExplorationCanvas(),groups:ArtifactGroup[]=[],loot:Loot[]=[];
 for(const item of data?.artifacts??[]){const group=groups.find(g=>g.id===item.id&&g.quality===item.quality);if(group)group.count++;else groups.push({...item,count:1});}
 groups.sort((a,b)=>qualityIndex(b.quality)-qualityIndex(a.quality));
 const featured=groups.find(g=>artifactDefinition(g.id)),def=featured&&artifactDefinition(featured.id);
 if(data){
  if(data.stones>0)loot.push({id:'stone',label:'灵石',value:data.stones,art:'spirit_stone'});
  if(data.herbs>0)loot.push({id:'herb',label:'灵草',value:data.herbs,icon:'herb'});
  for(const m of MATERIALS){const value=data.materials[m.id]??0;if(value>0)loot.push({id:m.id,label:m.name,value,art:m.id});}
  for(const [i,item]of groups.entries())if(item!==featured)loot.push({id:'artifact-'+i,label:artifactDefinition(item.id)?.name??'法宝',value:item.count,artifact:item});
 }
 const notes=(data?.notes??[]).filter(Boolean),columns=3,rows=Math.max(1,Math.ceil(loot.length/columns));
 const notesH=notes.length?notes.length*31+18:0,scrollY=683,scrollH=data?271+rows*160+notesH:Math.max(400,receipt.detail.split('\n').length*33+150),bodyH=scrollY+scrollH+35;
 const region=Math.max(0,Math.min(3,data?.map??0));
 frame.panel('explore-result-paper',0,0,750,height,'#DFE9E1');
 frame.image('explore-result-landscape',REGION_ART[region],0,0,750,height,undefined,'cover');
 // The return heading belongs to the fixed header. Scrolling it into the
 // fixed cloud/back/capsule region made a clipped fragment look like overlap.
 header.ornament('explore-result-header-cloud','cloud',-120,headerTop-160,990,356,.96);
 header.button('explore-result-back','‹',3,Math.max(6,top-113),122,103,'explore:adjust',false,50);
 header.text('explore-result-title','游历归来',106,headerTop,538,98,84,INK,'brush');
 header.text('explore-result-route',data?data.area+' · '+data.route:receipt.subtitle,81,headerTop+106,588,39,28,INK);
 header.text('explore-result-tagline',data?data.nodes+'处机缘，尽入行囊':'山河有遇，平安归宗',100,headerTop+152,550,32,24,MUTED);
 // Preserve the selected disciple's original face and clothes through a true alpha cutout.
 if(portrait)p.image('explore-result-disciple',exploreCutout(portrait),-58,190,455,555);
 if(data?.discipleName){
  p.ornament('explore-result-disciple-tag','jadeCard',20,208,86,228);
  p.text('explore-result-disciple-name',Array.from(data.discipleName).join('\n'),38,252,49,147,28,'#FFF0CE','brush').lineHeight=33;
 }
 p.ornament('explore-result-treasure-cloud','cloud',332,188,448,192,.82);
 if(featured&&def){
  p.text('explore-result-treasure-heading',qualityIndex(featured.quality)>=4?'灵宝随行':'此行偶得',397,218,300,55,45,INK,'brush');
  p.ornament('explore-result-treasure-pedestal','altar',371,535,352,157);
  p.image('explore-result-treasure-model','explorationArtifacts',377,285,247,303,artifactArtCrop(featured.id),'contain').motion='float';
  p.ornament('explore-result-treasure-quality-plaque','ivoryCard',616,290,113,309);
  p.text('explore-result-treasure-quality',ARTIFACT_QUALITY_NAMES[featured.quality],636,343,72,34,25,'#55745A','brush');
  p.text('explore-result-treasure-name',Array.from(def.name).join('\n'),646,384,52,174,28,INK,'brush').lineHeight=32;
 }else{
  p.ornament('explore-result-return-seal','pendant',469,252,182,312);
  p.text('explore-result-return-seal-caption','归\n宗',535,360,50,90,36,INK,'brush');
  p.text('explore-result-return-poem','山河有遇',401,590,310,56,43,INK,'brush');
 }
 p.ornament('explore-result-hero-cloud','cloud',-38,584,797,235,.82);
 if(featured&&def)p.text('explore-result-treasure-count','法宝 ×'+featured.count,425,647,253,33,26,INK);
 else p.text('explore-result-return-caption','此行所得，皆已入囊',380,647,348,34,26,INK);
 p.silk('explore-result-earnings',1,scrollY,748,scrollH);
 p.text('explore-result-earnings-title','此行所得',211,scrollY+58,328,48,39,INK,'brush');
 if(data){
  p.text('explore-result-cultivation','修为 +'+data.cultivation,150,scrollY+111,450,58,43,'#315D4E','brush');
  if(!loot.length)p.text('explore-result-empty-rewards','此行见闻，亦是修行',111,scrollY+188,528,68,32,MUTED,'brush');
  loot.forEach((item,i)=>{
   const row=Math.floor(i/columns),count=Math.min(columns,loot.length-row*columns),cw=174,x=(750-count*cw)/2+(i%columns)*cw,y=scrollY+185+row*160;
   if(item.art)p.image('explore-result-loot-art-'+item.id,alchemyIconImage(item.art),x+48,y,78,78,alchemyIconCrop(item.art));
   else if(item.artifact&&artifactDefinition(item.artifact.id))p.image('explore-result-loot-art-'+item.id,'explorationArtifacts',x+41,y-5,92,90,artifactArtCrop(item.artifact.id));
   else p.push({id:'explore-result-loot-art-'+item.id,kind:'icon',icon:item.icon??'gift',x:x+52,y:p.origin+y+8,w:70,h:70,color:'#437558'});
   p.text('explore-result-loot-name-'+item.id,item.label,x-6,y+83,cw+12,33,item.label.length>5?23:26,INK);
   p.text('explore-result-loot-value-'+item.id,item.artifact?ARTIFACT_QUALITY_NAMES[item.artifact.quality]+' ×'+item.value:'+'+item.value,x,y+117,cw,33,26,'#315D4E');
  });
  if(notes.length)p.text('explore-result-detail',notes.join('\n'),121,scrollY+scrollH-notesH-75,508,notesH,23,MUTED).lineHeight=31;
 }else p.text('explore-result-detail',receipt.detail,122,scrollY+103,506,scrollH-153,26,MUTED).lineHeight=33;
 footer.ornament('explore-result-footer-cloud','cloud',-38,bodyBottom-20,826,260,.98);
 footer.text('explore-result-next-route',data?data.route+' · '+data.minutes+'分钟':'收获已入库 · 再访山河',144,bodyBottom+34,462,34,25,INK);
 footer.button('explore-result-again','再次游历',7,bodyBottom+65,366,121,'explore:again',true,37);
 footer.button('explore-result-close','调整后出发',377,bodyBottom+65,366,121,'explore:adjust',false,33);
 footer.text('explore-scroll-hint','',185,bodyBottom+5,380,26,21,MUTED);
 return [...frame.e,explorationScrollMarker('result:'+receipt.at,bodyTop,bodyBottom,Math.max(bodyH-190,bodyBottom-bodyTop)),...p.e,...footer.e,...header.e];
}
