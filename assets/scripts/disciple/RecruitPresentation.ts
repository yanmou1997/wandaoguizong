import {Element} from '../ui/HomeView';
import {Disciple,RECRUIT_RULES} from './DiscipleData';
import {discipleArt} from './DiscipleDossier';
import {TRAITS,TRAIT_GLYPHS,TRAIT_COLORS} from './TraitData';
import {CultivationPage} from './CultivationPage';
import {ink,gold,jade} from './DiscipleTheme';

/** One illustrated invitation scene; every candidate remains a live saved offer. */
export function recruitPresentation(ds:Disciple[],chosen:number,height:number,result=false,at=0,tokens=0,count=0):Element[]{
 const p=new CultivationPage();p.items=[];
 const d=ds[result?0:Math.max(0,Math.min(ds.length-1,chosen))];if(!d)return [];
 const trait=TRAITS[d.trait],rarity=trait.rarity,theme=TRAIT_COLORS[rarity];
 const affordable=tokens>=RECRUIT_RULES.cost,full=count>=RECRUIT_RULES.capacity;
 p.paper('recruit-scroll',26,40,698,1039);
 p.image('recruit-title-art','rosterJade',145,64,460,111,{fit:'stretch',crop:{x:0,y:.1,w:1,h:.8}});
 p.text('recruit-title',result?'仙缘已至':'山门求道',211,85,328,62,47,'#FFF0CD');p.items[p.items.length-1].font='brush';
 p.text('recruit-kicker',result?'仙契已成 · 同修大道':'一纸仙契 · 共问长生',100,186,550,37,24,ink);
 p.text('recruit-intro',result?`${d.name} 已入宗门 · 门下 ${count}/${RECRUIT_RULES.capacity}`:`招募令 ${tokens} 枚 · 本次消耗 ${RECRUIT_RULES.cost} 枚 · 门下 ${count}/${RECRUIT_RULES.capacity}`,65,232,620,35,23,ink);
 p.image('reveal-portrait',discipleArt(d),46,290,300,537,{fit:'cover',crop:{x:0,y:0,w:.78,h:.7}});
 p.frame('recruit-portrait',43,287,306,543);
 p.image('recruit-name-art','rosterJade',65,747,263,73,{fit:'stretch',crop:{x:0,y:.1,w:1,h:.8}});
 p.text('reveal-name',d.name,94,759,205,47,34,'#FFF0CD');p.items[p.items.length-1].font='brush';
 if(!result){
  ds.forEach((candidate,i)=>{
   const x=373,y=289+i*183,active=i===chosen;
   if(active)p.image('candidate-'+i,'rosterJade',x,y,326,168,{fit:'stretch',crop:{x:.02,y:.12,w:.96,h:.76},action:'candidate:'+i});
   else {p.paper('candidate-'+i,x+7,y+8,312,152);p.items.find(e=>e.id==='candidate-'+i)!.action='candidate:'+i;}
   p.text('candidate-mark-'+i,candidate.name,x+40,y+24,240,43,33,active?'#FFF0C9':ink);p.items[p.items.length-1].font='brush';
   p.text('candidate-quality-'+i,candidate.quality+' · '+candidate.path,x+30,y+72,266,30,23,active?'#F5DC9B':ink);
   p.text('candidate-stats-'+i,`天赋 ${candidate.talent} · 炼丹 ${candidate.alchemy} · 气运 ${candidate.luck}`,x+26,y+108,274,29,20,active?'#F6EACF':'#536C60');
  });
  p.section('recruit-trait-heading','命 格',94,849,562);
  p.text('modal-trait',trait.name,92,893,565,40,31,rarity==='red'?'#A64F38':ink);p.items[p.items.length-1].font='brush';
  p.text('recruit-trait-description',trait.description,68,938,614,39,22,ink);
  p.button('modal-cancel','暂且等等',50,996,302,71,'close','jade',31);
  p.button('modal-confirm',full?'名额已满':affordable?'邀入宗门':'招募令不足',379,996,321,71,'confirm-recruit','gold',31);
  p.items.find(e=>e.id==='modal-confirm')!.disabled=!affordable||full;
 }else{
  p.seal('reveal-seal',533,394,215,true);
  p.text('reveal-trait-glyph',TRAIT_GLYPHS[d.trait],491,348,84,90,67,rarity==='red'?'#A64F38':jade);p.items[p.items.length-1].font='brush';
  if(rarity!=='normal')for(let i=0;i<6;i++){const a=i*Math.PI/3;p.diamond((rarity==='red'?'reveal-dao-rune-':'reveal-gold-rune-')+i,528+Math.cos(a)*113,389+Math.sin(a)*113,10,theme.edge);}
  p.text('reveal-quality',d.quality+' · '+d.path,386,521,299,36,28,ink);
  p.text('reveal-realm','练气初期',388,565,295,38,30,ink);p.items[p.items.length-1].font='brush';
  const stats:[string,number][]=[['天赋',d.talent],['炼丹',d.alchemy],['气运',d.luck]];
  stats.forEach(([name,value],i)=>{const y=623+i*60;p.image('reveal-stat-icon-'+i,(['rosterTalent','rosterAlchemy','rosterFortune'] as const)[i],398,y,43,43,{fit:'contain'});p.text('reveal-stat-label-'+i,name,451,y,90,43,25,ink);p.text('reveal-stat-value-'+i,String(value),566,y,87,43,34,jade);});
  p.section('reveal-trait-heading','命 格 觉 醒',94,849,562);
  p.text('modal-trait',trait.name,92,893,565,40,31,rarity==='red'?'#A64F38':ink);p.items[p.items.length-1].font='brush';
  p.text('reveal-trait-effect',trait.description,68,938,614,39,22,ink);
  p.button('modal-close',full||!affordable?'返回名册':'继续招募',50,996,302,71,full||!affordable?'recruit:roster':'recruit:again','jade',31);
  p.button('modal-view','查看并培养',379,996,321,71,'view-recruited','gold',31);
 }
 const scale=Math.min(1,(height-180)/1100),offset=(height-1100*scale)/2;
 for(const item of p.items){item.x=375+(item.x-375)*scale;item.y=offset+item.y*scale;item.w*=scale;item.h*=scale;if(item.size)item.size*=scale;if(item.strokeWidth)item.strokeWidth*=scale;if(item.radius)item.radius*=scale;if(item.kind==='text'){item.font??='roster';item.lineHeight=(item.size??22)*1.15;}}
 return [{id:'modal-scrim',kind:'panel',x:0,y:0,w:750,h:height,fill:'#091F28D9',action:'blocked'},...p.items];
}
