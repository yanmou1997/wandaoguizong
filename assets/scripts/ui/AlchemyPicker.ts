import {Element} from './HomeView';
import {AdventureStore} from '../progression/AdventureStore';
import {realmName} from '../progression/RealmData';
import {discipleArt} from '../disciple/DiscipleDossier';
import {QUALITY_THEMES} from '../disciple/DisciplePresentation';
import {qualityChances,RECIPES,RecipeId,timeLabel} from '../alchemy/AlchemyData';

/** The main-furnace picker gives one disciple a clear portrait and keeps candidates compact. */
export function alchemistPickerView(p:{page:number;at:number},store:AdventureStore,current:string,height:number,recipeId:RecipeId='qi'):Element[]{
 const e:Element[]=[],all=[...store.disciples.state.disciples].sort((a,b)=>b.alchemy-a.alchemy||Number(b.trait==='alchemy_genius')-Number(a.trait==='alchemy_genius')||Number(store.busy(a.id))-Number(store.busy(b.id))),list=all.slice(p.page*6,p.page*6+6),pages=Math.max(1,Math.ceil(all.length/6));
 const rows=Math.max(1,Math.ceil(list.length/2)),h=476+rows*112,y=(height-h)/2,featured=all.find(d=>d.id===current)??list[0],chance=featured?qualityChances(featured):null,recipe=RECIPES.find(r=>r.id===recipeId)!;
 const panel=(id:string,x:number,yy:number,w:number,hh:number,fill:string,stroke='#C6AF7B',action?:string,radius=10)=>e.push({id,kind:'panel',x,y:yy,w,h:hh,fill,stroke,radius,action});
 const text=(id:string,value:string,x:number,yy:number,w:number,hh:number,size=23,color='#294841',align:'left'|'center'='left')=>e.push({id,kind:'text',text:value,x,y:yy,w,h:hh,size,color,align});
 panel('picker-scrim',0,0,750,height,'#071B20D6','#071B20D6','blocked',0);
 panel('picker-paper',43,y,664,h,'#F5EEDC','#B79C68',undefined,16);
 panel('picker-heading',43,y,664,83,'#234540','#BDA16B');
 text('picker-title','择 主 炉 弟 子',77,y+12,596,43,33,'#F6E8BE','center');
 text('picker-hint','炼丹资质影响成丹机会 · 选定后方可开炉',88,y+54,574,24,19,'#D1DCC7','center');
 panel('picker-feature',58,y+98,634,204,'#E2EAD9','#B9C7AA');
 panel('picker-feature-portrait-well',69,y+108,143,184,'#CFDFD0','#AEBC9B');
 if(featured)e.push({id:'picker-feature-face',kind:'image',image:discipleArt(featured),x:75,y:y+114,w:131,h:172,crop:{x:.1,y:.02,w:.65,h:.5},fit:'cover',clip:true});
 text('picker-feature-label',featured?.id===current?'当 前 主 炉':'候 选 主 炉',231,y+114,430,26,19,'#92794A');
 text('picker-feature-name',featured?.name??'暂无弟子',230,y+144,431,43,31,'#254640');
 text('picker-feature-realm',featured?`${featured.quality} · ${realmName(store.cultivation(featured.id))} · ${featured.path}`:'请先招募弟子',231,y+190,432,29,21,'#677D6C');
 panel('picker-feature-rule',230,y+229,425,2,'#B8C7B1','#B8C7B1',undefined,0);
 text('picker-feature-chance',chance?`炼丹 ${featured!.alchemy}   成丹 ${Math.round(chance.success*100)}%   上品 ${chance.上品}%`:'',231,y+241,432,36,21,'#977841');
 text('picker-candidates-title','可 选 弟 子',61,y+310,312,31,23,'#365E51');
 text('picker-candidates-hint','点选弟子即刻设为主炉',386,y+310,298,30,18,'#7A8E78','center');
 list.forEach((d,i)=>{
  const x=57+i%2*325,yy=y+345+Math.floor(i/2)*112,busy=store.busy(d.id),active=d.id===current,theme=QUALITY_THEMES[d.quality];
  panel('picker-card-'+d.id,x,yy,311,101,busy?'#D7DBD2':active?'#E2E8DA':'#F1EBDD',active?'#AF8948':'#C8BCA0',busy?undefined:'pick:'+d.id,10);
  panel('picker-card-seal-'+d.id,x+9,yy+11,52,78,busy?'#AEB9AC':theme.accent,busy?'#AEB9AC':theme.dark,undefined,8);
  text('picker-card-seal-label-'+d.id,d.name.slice(0,1),x+13,yy+22,44,55,30,'#FFF7E7','center');
  text('picker-name-'+d.id,d.name,x+74,yy+8,216,32,25,'#264740');
  const next=qualityChances(d),oldTime=chance?timeLabel(Math.ceil(recipe.seconds/chance.speed)):'—',newTime=timeLabel(Math.ceil(recipe.seconds/next.speed));
  text('picker-stat-'+d.id,busy?'任务中 · 暂不可选':`成丹${Math.round((chance?.success??next.success)*100)}→${Math.round(next.success*100)}% · 上品${chance?.上品??next.上品}→${next.上品}%`,x+74,yy+40,218,25,16,'#748071');
  text('picker-aptitude-'+d.id,busy?`${d.quality} · ${realmName(store.cultivation(d.id))}`:`耗时 ${oldTime}→${newTime} · 炼丹${d.alchemy}`,x+74,yy+68,222,25,16,active?'#9B763E':'#4B7569');
 });
 const close=y+h-132,nav=y+h-73;
 panel('picker-close',262,close,226,48,'#E4E3CF','#C4B487','picker:close');text('picker-close-label','返 回 丹 炉',262,close,226,48,22,'#355D51','center');
 panel('picker-prev',59,nav,144,53,'#416D63','#A8C1AB','picker:prev');text('picker-prev-label','‹ 上一页',59,nav,144,53,22,'#FFF5DE','center');
 text('picker-page',`${p.page+1} / ${pages}`,228,nav,295,53,22,'#826C43','center');
 panel('picker-next',548,nav,144,53,'#416D63','#A8C1AB','picker:next');text('picker-next-label','下一页 ›',548,nav,144,53,22,'#FFF5DE','center');
 for(const item of e)if(item.id!=='picker-scrim')item.transition={at:p.at,duration:280,dy:20,fade:true};
 return e;
}
