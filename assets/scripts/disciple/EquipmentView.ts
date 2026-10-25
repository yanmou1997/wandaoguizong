import {Element} from '../ui/HomeView';
import {DaoPath} from './DiscipleData';
import {CultivationPage} from './CultivationPage';
import {EquipmentSlot,EquipmentItem,equipmentDefinition,equipmentPercent} from '../progression/EquipmentData';
import {ArtifactQuality,ARTIFACT_COLORS,ARTIFACT_QUALITY_NAMES,qualityIndex} from '../progression/ArtifactData';
import {ink} from './DiscipleTheme';

export type AttributeArt='hp'|'attack'|'talent'|'alchemy'|'luck';
const SLOT_ART:Record<Exclude<EquipmentSlot,'weapon'>,number>={robe:3,trousers:4,shoulders:5,gloves:6,boots:7};
const ATTRIBUTE_ART:Record<AttributeArt,number>={hp:8,attack:9,talent:10,alchemy:11,luck:12};
export const equipmentAtlasCrop=(index:number)=>({x:(index%4)/4,y:Math.floor(index/4)/4,w:.25,h:.25});
export const equipmentArtCrop=(slot:EquipmentSlot,path:DaoPath)=>equipmentAtlasCrop(slot==='weapon'?(path==='剑修'?0:1):SLOT_ART[slot]);
export const attributeArtCrop=(kind:AttributeArt)=>equipmentAtlasCrop(ATTRIBUTE_ART[kind]);
const DARK=['#60716C','#376C3E','#245A92','#72439D','#99631E','#AB382F'];
export const equipmentColor=(quality:ArtifactQuality)=>ARTIFACT_COLORS[qualityIndex(quality)];
export const equipmentDark=(quality:ArtifactQuality)=>DARK[qualityIndex(quality)];

export function attributeArt(p:CultivationPage,id:string,kind:AttributeArt,x:number,y:number,size:number){
 p.image(id,'equipmentAtlas' as Element['image'],x,y,size,size,{crop:attributeArtCrop(kind),fit:'contain'});
}
export function rarityPlaque(p:CultivationPage,id:string,quality:ArtifactQuality,x:number,y:number,w:number,h:number,size=22){
 const color=equipmentColor(quality),dark=equipmentDark(quality);
 p.panel(id,x,y,w,h,dark,color,0);p.items[p.items.length-1].points=[.1,0,.9,0,1,.25,1,.75,.9,1,.1,1,0,.75,0,.25];
 p.panel(id+'-edge',x+4,y+4,w-8,h-8,'#FFFFFF00',color,0);p.items[p.items.length-1].points=[.1,0,.9,0,1,.25,1,.75,.9,1,.1,1,0,.75,0,.25];
 p.text(id+'-label',ARTIFACT_QUALITY_NAMES[quality],x+4,y+1,w-8,h-2,size,'#FFF9E9');
}

/** Per-slot values are rounded for the item preview; the overall bonus is rounded once. */
export function equipmentCard(p:CultivationPage,slot:EquipmentSlot,path:DaoPath,item:EquipmentItem,base:{maxHp:number;attack:number},x:number,y:number,w:number,h:number){
 const id='detail-equipment-'+slot,def=equipmentDefinition(slot,path),accent=equipmentColor(item.quality),dark=equipmentDark(item.quality),pct=equipmentPercent(item.quality,item.level),attack=slot==='weapon';
 p.panel(id+'-shadow',x+2,y+4,w,h,'#183C3B22',undefined,9);
 p.panel(id+'-paper',x,y,w,h,'#FFFCF1F5',accent,9);p.items[p.items.length-1].strokeWidth=3;
 p.panel(id+'-wash',x+5,y+5,w-10,h-10,accent+'22',undefined,7);
 p.panel(id+'-inset',x+6,y+6,w-12,h-12,'#FFFFFF00',accent,5);
 [0,1].forEach(i=>{p.diamond(id+'-gem-'+i,x+(i?w-17:8),y+(i?h-18:8),10,accent);});
 p.text(id+'-slot',def.label,x+13,y+10,w-26,25,20,ink,'left');
 const art=Math.min(w-32,h*.47);
 p.panel(id+'-aura',x+(w-art*.83)/2,y+31,art*.83,art*.83,accent+'31',undefined,art*.42);
 p.image(id+'-art','equipmentAtlas' as Element['image'],x+(w-art)/2,y+25,art,art,{crop:equipmentArtCrop(slot,path),fit:'contain'});
 rarityPlaque(p,id+'-rarity',item.quality,x+30,y+h-111,95,29,21);
 p.text(id+'-level','Lv.'+item.level,x+129,y+h-109,w-139,25,18,dark);
 p.text(id+'-name',def.name,x+8,y+h-79,w-16,30,24,ink);p.items[p.items.length-1].font='brush';
 p.text(id+'-bonus',(attack?'攻击':'生命')+' +'+pct+'%',x+10,y+h-49,w-20,25,21,dark);
 const value=Math.round((attack?base.attack:base.maxHp)*pct/100);
 p.text(id+'-flat','约 +'+value+(attack?' 攻击':' 生命'),x+10,y+h-25,w-20,21,17,ink);
 if(item.level===10){
  const capped=item.quality==='红';
  p.tag(id+'-ready',capped?'已满级':'可突破',x+w-85,y+10,72,23,capped?'paper':'gold',15);
 }
 p.panel(id,x,y,w,h,'#FFFFFF00',undefined,8,'equipment:open:'+slot);
}

/** Keep the composition centered on short screens and use the extra height for scenery. */
export function finishEquipmentLayout(p:CultivationPage,height:number,contentBottom:number,topInset:number,referenceHeight=1304):Element[]{
 const offset=Math.max(0,topInset-90),scale=Math.min(1,(contentBottom-offset)/referenceHeight),extra=Math.max(0,contentBottom-offset-referenceHeight);
 for(const e of p.items){
  if(e.id==='disciple-scene-bg'){e.h=height;continue;}
  const id=e.id;
  const stretch=id.startsWith('disciple-header')?0:
   /^detail-(cultivate|growth)/.test(id)?1:id.startsWith('detail-progress')?.88:id.startsWith('detail-artifact')?.72:
   id.startsWith('detail-equipment')?.43:id.startsWith('detail-combat')?.30:id.startsWith('detail-aptitude')?.23:
   id==='equipment-confirm'||id.startsWith('equipment-confirm-')?1:/^equipment-(source|hint)/.test(id)?.8:
   id==='equipment-growth-rule'?.67:/^equipment-(cost|result)/.test(id)?.5:
   /^equipment-(stat|current|next|upgrade|base)/.test(id)?.3:.1;
  e.x=375+(e.x-375)*scale;e.y=offset+e.y*scale+extra*stretch;e.w*=scale;e.h*=scale;
  if(e.size)e.size*=scale;if(e.radius)e.radius*=scale;if(e.strokeWidth)e.strokeWidth*=scale;
  if(e.kind==='text'){e.font??='roster';e.lineHeight=e.font==='power'?(e.lineHeight??e.h/scale)*scale:(e.size??23)*1.15;}
 }
 return p.items;
}
