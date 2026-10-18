import {Element} from './HomeView';
import {RECIPES} from '../alchemy/AlchemyData';
import {alchemyIconCrop} from '../alchemy/AlchemyIcons';
import {RewardReceipt} from './RewardReceipt';
const INK='#213C3A';
export {formalAlchemy} from './AlchemyPresentation';
export {formalExplore} from './ExplorationPresentation';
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
