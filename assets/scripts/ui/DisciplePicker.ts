import {Element} from './HomeView';
import {AdventureStore} from '../progression/AdventureStore';
import {realmName} from '../progression/RealmData';
import {discipleArt} from '../disciple/DiscipleDossier';
import {QUALITY_THEMES} from '../disciple/DisciplePresentation';
import {alchemistPickerView} from './AlchemyPicker';
import {RecipeId} from '../alchemy/AlchemyData';
import {luckArtifactMultiplier,luckOpportunityMultiplier} from '../progression/ExplorationData';
export interface DisciplePicker {kind:'alchemist'|'squad'|'formation'|'cultivation';slot:number;page:number;at:number}
export function pickerView(p:DisciplePicker,store:AdventureStore,current:string,height:number,recipeId:RecipeId='qi',exploreMap=0):Element[]{
 if(p.kind==='alchemist')return alchemistPickerView(p,store,current,height,recipeId);
 const e:Element[]=[],y=Math.max(30,(height-850)/2),list=[...store.disciples.state.disciples].sort((a,b)=>p.kind==='squad'?b.luck-a.luck||Number(!!store.explorationRequirement(exploreMap,a.id))-Number(!!store.explorationRequirement(exploreMap,b.id))||Number(store.busy(a.id))-Number(store.busy(b.id)):b.talent-a.talent),pages=Math.ceil(list.length/6);
 const panel=(id:string,x:number,yy:number,w:number,h:number,fill:string,action='blocked',stroke='#C5A56A')=>e.push({id,kind:'panel',x,y:yy,w,h,fill,stroke,radius:12,action});
 const text=(id:string,t:string,x:number,yy:number,w:number,h:number,size=24,color='#F8EACC')=>e.push({id,kind:'text',text:t,x,y:yy,w,h,size,color,align:'center'});
 panel('picker-scrim',0,0,750,height,'#061921CB');panel('picker-paper',45,y,660,840,'#203A40');
 text('picker-title',p.kind==='cultivation'?'选择培养弟子':`选择${p.kind==='squad'?'探索':'试炼'}弟子 · 第 ${p.slot+1} 席`,55,y+20,640,48,32);
 text('picker-hint','点击卡片确认选择 · 灰色卡片暂不可用',55,y+76,640,32,21,'#B9CEBF');
 list.slice(p.page*6,p.page*6+6).forEach((d,i)=>{
  const x=57+i%2*325,yy=y+125+Math.floor(i/2)*190,theme=QUALITY_THEMES[d.quality],busy=store.busy(d.id),requirement=p.kind==='squad'?store.explorationRequirement(exploreMap,d.id):'',duplicate=p.kind==='cultivation'?false:store.state[p.kind as 'squad'|'formation'].some((id,j)=>j!==p.slot&&id===d.id),blocked=busy||duplicate||!!requirement,reason=busy?'任务中':requirement|| (duplicate?'已在其他席位':d.id===current?'✓ 当前选择':'点击选择');
  panel('picker-card-'+d.id,x,yy,311,175,blocked?'#4B5552':theme.dark,blocked?undefined:'pick:'+d.id,d.id===current?'#FFE49D':theme.accent);
  e.push({id:'picker-face-'+d.id,kind:'image',image:discipleArt(d),x:x+8,y:yy+9,w:99,h:125,crop:{x:.1,y:.02,w:.65,h:.5},fit:'cover',clip:true,opacity:blocked?.4:1});
  text('picker-name-'+d.id,d.name,x+110,yy+10,193,35,27);text('picker-stat-'+d.id,`${d.quality} · ${realmName(store.cultivation(d.id))}`,x+110,yy+48,193,29,21);
  text('picker-aptitude-'+d.id,p.kind==='squad'?`气运 ${d.luck}`:`天赋 ${d.talent}`,x+110,yy+82,193,29,21);
  if(p.kind==='squad')text('picker-tendency-'+d.id,`机缘 ×${luckOpportunityMultiplier(d.luck).toFixed(2)} · 法宝 ×${luckArtifactMultiplier(d.luck).toFixed(2)}`,x+109,yy+112,196,24,17,'#D9D6AE');
  text('picker-state-'+d.id,reason,x+7,yy+137,297,29,requirement?17:21,d.id===current?'#FFE49D':'#C4DACB');
 });
 panel('picker-prev',57,y+706,145,48,'#456C70','picker:prev');text('picker-prev-label','‹ 上一页',57,y+706,145,48);
 text('picker-page',`${p.page+1} / ${pages}`,217,y+706,316,48);
 panel('picker-next',548,y+706,145,48,'#456C70','picker:next');text('picker-next-label','下一页 ›',548,y+706,145,48);
 panel('picker-close',390,y+777,280,48,'#456C70','picker:close');text('picker-close-label','关闭',390,y+777,280,48);
 if(p.kind!=='cultivation'){panel('picker-clear',80,y+777,280,48,'#705D49','pick:');text('picker-clear-label','清空当前席位',80,y+777,280,48);}
 for(const item of e)if(item.id!=='picker-scrim')item.transition={at:p.at,duration:320,dy:35,fade:true};
 return e;
}
