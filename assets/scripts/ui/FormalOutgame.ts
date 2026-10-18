import {Element} from './HomeView';
import {RECIPES} from '../alchemy/AlchemyData';
import {alchemyIconCrop} from '../alchemy/AlchemyIcons';
import {RewardReceipt} from './RewardReceipt';
const INK='#213C3A';
export {formalAlchemy} from './AlchemyPresentation';
export {formalExplore} from './ExplorationPresentation';
export {exploreResultView} from './ExplorationResult';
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
