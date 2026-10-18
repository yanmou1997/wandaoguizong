import type {Element,IconName} from '../ui/HomeView';
import type {Expedition,ExplorationEvent} from './ExplorationData';
import {EXPLORATION_AREAS,EXPLORATION_ROUTES} from './ExplorationData';
import {artifactDefinition,artifactArtCrop,ArtifactInstance,ARTIFACT_COLORS,ARTIFACT_QUALITY_NAMES,qualityIndex} from './ArtifactData';
import {MATERIALS} from '../alchemy/MaterialData';
import {AlchemyArtId,alchemyIconCrop,alchemyIconImage} from '../alchemy/AlchemyIcons';
import {REGION_ART,exploreNodeName} from '../ui/ExploreMap';
import {ExplorationCanvas,explorationScrollMarker,EXPLORE_INK as INK,EXPLORE_MUTED as MUTED} from '../ui/ExplorationTheme';

/** Explicit lines keep Canvas and Cocos equally legible instead of squeezing long prose. */
function journalLines(value:string,width:number,size:number){
 const limit=width/size,lines:string[]=[];
 for(const paragraph of value.split('\n')){
  let line='',used=0;
  for(const char of Array.from(paragraph)){
   const units=/[\x00-\xff]/.test(char)?.58:1;
   if(line&&used+units>limit){lines.push(line);line='';used=0;}
   line+=char;used+=units;
  }
  lines.push(line);
 }
 return lines;
}
function journalNarrative(event:ExplorationEvent){
 if(event.detail&&event.detail!=='山河有灵，游历所得已记入见闻。')return event.detail;
 const stories:Record<ExplorationEvent['type'],string>={gather:'沿途采集，所得已收入行囊。',cultivation:'驻足参悟，山间所感皆化作修行。',rare:'偶遇机缘，携所得续行山河。',path:'循迹而行，于此地有所领悟。',danger:event.dangerFailure?'涉险失利，舍弃部分采集，平安脱险。':'化险为夷，带回沿途所得。',artifact:'山河藏珍，此行偶得法宝一件。',breakthrough:'此地有所感悟，记下此番修行所得。'};
 return stories[event.type];
}
interface JournalLoot {id:string;label:string;value:number;art?:AlchemyArtId;icon?:IconName}

/** Extend only a clean strip of silk; the painted scroll ends retain their height. */
function journalPaper(paper:ExplorationCanvas,height:number){
 const sourceX=[0,164,656,857],sourceY=[264,410,425,600];
 const x=[0,132,618,750],y=[0,128,height-153,height];
 for(let row=0;row<3;row++)for(let col=0;col<3;col++){
  paper.image(row===1&&col===1?'journal-scroll':`journal-scroll-${row}-${col}`,'explorationOrnaments',x[col],y[row],x[col+1]-x[col],y[row+1]-y[row],{
   x:sourceX[col]/1254,y:sourceY[row]/1254,w:(sourceX[col+1]-sourceX[col])/1254,h:(sourceY[row+1]-sourceY[row])/1254,
  },'stretch');
 }
}

/** One continuous silk travelogue; only events already encountered are put to paper. */
export function journalView(job:Expedition,now:number,height:number,top=56,bottom=32,multiplier=1):Element[]{
 const ready=now>=job.endsAt,route=EXPLORATION_ROUTES[job.route],visited=job.events.filter(event=>event.at<=now);
 const bodyTop=Math.max(92,top+4),bodyBottom=height-bottom-184;
 const frame=new ExplorationCanvas(),paper=new ExplorationCanvas(bodyTop,true),p=new ExplorationCanvas(bodyTop,true),footer=new ExplorationCanvas();
 frame.image('journal-landscape',REGION_ART[job.map],0,0,750,height,undefined,'cover');
 frame.panel('journal-landscape-wash',0,0,750,height,'#183E3B57');
 frame.ornament('journal-header-cloud','cloud',-54,bodyTop-158,858,265,.82);
 p.text('journal-title','游历见闻',146,106,458,75,58,INK,'brush');
 p.text('journal-place',`${EXPLORATION_AREAS[job.map].name} · ${route.name}`,128,190,494,37,27,INK);
 p.text('journal-progress',ready?`此行已结 · 共记 ${visited.length} 处见闻`:`已行经 ${visited.length} / ${route.nodes} 处机缘`,128,235,494,32,23,MUTED);
 p.panel('journal-heading-rule',146,284,458,1.5,'#B99A5B80');
 if(multiplier>1)p.text('journal-fortune-note','气运之子 · 资源收获加倍',146,304,458,31,23,'#8C7145');
 let cursor=multiplier>1?357:309;
 const paragraph=(id:string,value:string,y:number,size=25,color=INK,font:Element['font']='roster')=>{
  const lines=journalLines(value,458,size),lineHeight=size*1.42,h=lines.length*lineHeight;
  p.text(id,lines.join('\n'),146,y,458,h,size,color,font,'left').lineHeight=lineHeight;
  return h;
 };
 visited.forEach((event,i)=>{
  const id='journal-event-'+i,chapter=['一','二','三','四','五','六','七'][event.node-1]??String(event.node);
  p.text(id,`第${chapter}程 · ${exploreNodeName(job.map,job.route,event.node-1)}`,146,cursor,458,32,23,MUTED,'roster','left');
  cursor+=39;
  // Event names are dynamic; the roster font can render glyphs outside the title atlas.
  cursor+=paragraph('journal-name-'+i,event.title,cursor,36,event.dangerFailure?'#895239':INK)+9;
  cursor+=paragraph('journal-detail-'+i,journalNarrative(event),cursor,25,MUTED)+18;
  const loot:JournalLoot[]=[];
  if(event.stones>0)loot.push({id:'stones',label:'灵石',value:event.stones*multiplier,art:'spirit_stone'});
  if(event.herbs>0)loot.push({id:'herbs',label:'灵草',value:event.herbs*multiplier,icon:'herb'});
  for(const m of MATERIALS)if((event.materials[m.id]??0)>0)loot.push({id:m.id,label:m.name,value:event.materials[m.id]!*multiplier,art:m.id});
  if(event.xp>0)loot.push({id:'xp',label:'基础修为',value:event.xp*multiplier,icon:'meditate'});
  if(loot.length||event.artifact){
   p.text(id+'-loot-caption','此处所得',146,cursor,458,29,22,'#8C7145','roster','left');cursor+=35;
  }
  for(let row=0;row<Math.ceil(loot.length/2);row++){
   const pair=loot.slice(row*2,row*2+2),captions=pair.map(item=>journalLines(`${item.label} +${item.value}`,185,24));
   const rowH=Math.max(...captions.map(lines=>lines.length))*31;
   pair.forEach((item,col)=>{
    const x=146+col*238,key=id+'-loot-'+item.id;
    if(item.art)p.image(key+'-art',alchemyIconImage(item.art),x,cursor,32,34,alchemyIconCrop(item.art));
    else p.push({id:key+'-art',kind:'icon',icon:item.icon,x,y:p.origin+cursor+3,w:29,h:29,color:'#4C7354'});
    p.text(key,captions[col].join('\n'),x+37,cursor,185,rowH,24,INK,'roster','left').lineHeight=31;
   });
   cursor+=rowH+9;
  }
  if(event.artifact){
   const artifact=event.artifact,def=artifactDefinition(artifact.id);
   if(def)p.image(id+'-artifact-art','explorationArtifacts',143,cursor,83,95,artifactArtCrop(artifact.id));
   p.text(id+'-artifact-name',def?.name??'法宝',242,cursor+6,362,42,31,INK,'roster','left');
   p.text(id+'-artifact-quality',`${ARTIFACT_QUALITY_NAMES[artifact.quality]} · 法宝一件`,242,cursor+51,362,32,24,'#8C7145','roster','left');
   cursor+=106;
  }
  if(!loot.length&&!event.artifact)cursor+=paragraph(id+'-no-loot','此处未得物资，见闻亦是修行。',cursor,24,MUTED);
  p.panel(id+'-rule',146,cursor+19,458,1,'#B99A5B65');cursor+=46;
 });
 if(!ready){
  const waiting=job.events.some(event=>event.at>now);
  p.text('journal-pending-title',waiting?'前路待续':'归途待续',146,cursor,458,55,39,INK,'brush','left');cursor+=65;
  cursor+=paragraph('journal-pending-detail',waiting?(visited.length?'余下机缘尚在云深处，行至彼处再续此卷。':'此行方启，尚无来信。待行至第一处机缘，再落笔记下山河见闻。'):'此番见闻已录，正循山路归宗。',cursor,25,MUTED)+23;
 }else{
  p.text('journal-finished','山河有遇，平安归来',146,cursor+3,458,50,36,INK,'brush');cursor+=73;
 }
 const scrollH=cursor+175,bodyH=Math.max(scrollH+26,bodyBottom-bodyTop);
 journalPaper(paper,scrollH);
 footer.ornament('journal-footer-cloud','cloud',-38,bodyBottom+5,826,246,.98);
 footer.text('explore-scroll-hint','',150,bodyBottom+23,450,30,22,MUTED);
 if(ready){
  footer.button('journal-close','返回山河',9,bodyBottom+64,352,119,'journal:close',false,34);
  footer.button('journal-collect','领取游历收获',369,bodyBottom+64,374,119,'explore:collect',true,31);
 }else footer.button('journal-close','返回游历',88,bodyBottom+57,574,133,'journal:close',false,43);
 return [...frame.e,explorationScrollMarker('journal:'+job.startedAt,bodyTop,bodyBottom,bodyH),...paper.e,...p.e,...footer.e];
}
export function artifactRevealView(item:ArtifactInstance,height:number,at:number):Element[]{const def=artifactDefinition(item.id);if(!def||qualityIndex(item.quality)<4)return [];const red=item.quality==='红',color=ARTIFACT_COLORS[qualityIndex(item.quality)],e:Element[]=[],y=height*.31,panel=(id:string,x:number,yy:number,w:number,h:number,fill:string,stroke=color)=>e.push({id,kind:'panel',x,y:yy,w,h,fill,stroke,radius:16}),text=(id:string,value:string,x:number,yy:number,w:number,h:number,size=26,c='#FFF5DC')=>e.push({id,kind:'text',text:value,x,y:yy,w,h,size,color:c,align:'center'});
 panel('reveal-artifact-aura',118,y-18,514,287,red?'#702B35D9':'#655129D9');panel('reveal-artifact-card',145,y,460,252,red?'#442630':'#423A28');for(let i=0;i<6;i++){const x=170+i*80;panel('reveal-artifact-ray-'+i,x,y+13,3,211,red?'#F9A7A488':'#F9E5AE88');}
 text('reveal-artifact-quality',red?'至 宝 现 世':'灵 宝 现 世',161,y+15,428,44,32,color);text('reveal-artifact-glyph',def.icon,299,y+55,152,100,78,color);text('reveal-artifact-name',def.name,160,y+163,430,43,36);text('reveal-artifact-path',`${def.path} · ${ARTIFACT_QUALITY_NAMES[item.quality]} · 已归宗门法宝库`,165,y+204,420,33,19,'#F0DEBD');for(const part of e)part.transition={at:at+180,duration:red?680:520,fade:true,scale:red?1.15:1.08};return e;
}
