import {Element,IconName} from './HomeView';
import type {MaterialStock} from '../alchemy/MaterialData';
import type {ArtifactQuality} from '../progression/ArtifactData';
/** Already-collected expedition data; the result scene never awards or estimates loot. */
export interface ExplorationReceipt {
 map?:number;area:string;route:string;minutes:number;nodes:number;discipleName:string;
 stones:number;herbs:number;cultivation:number;materials:Partial<MaterialStock>;
 artifacts:{id:string;quality:ArtifactQuality}[];notes?:string[];
}
export interface RewardReceipt {title:string;subtitle:string;detail:string;rewards:{icon:IconName;label:string;value:number}[];at:number;exploration?:ExplorationReceipt}
export function rewardView(r:RewardReceipt,height:number):Element[]{
 const e:Element[]=[],h=Math.min(700,height*.65),y=(height-h)/2;
 const panel=(id:string,x:number,yy:number,w:number,hh:number,fill:string,action='blocked')=>e.push({id,kind:'panel',x,y:yy,w,h:hh,fill,stroke:'#CBB37D',radius:15,action});
 const text=(id:string,t:string,x:number,yy:number,w:number,hh:number,size=25,color='#F8EACA')=>e.push({id,kind:'text',text:t,x,y:yy,w,h:hh,size,color,align:'center'});
 panel('modal-scrim',0,0,750,height,'#0B202BCC');panel('modal-panel',55,y,640,h,'#203F43');
 text('modal-title',r.title,80,y+29,590,59,38,'#FFE5A0');text('modal-subtitle',r.subtitle,85,y+105,580,64,26,'#C6DDD1');
 r.rewards.forEach((reward,i)=>{const x=(750-r.rewards.length*194)/2+7+i*194;panel('reward-card-'+i,x,y+204,180,160,'#35585A');e.push({id:'reward-icon-'+i,kind:'icon',icon:reward.icon,x:x+61,y:y+222,w:58,h:58,color:'#F5D58C'});text('reward-label-'+i,reward.label,x,y+283,180,32,23);text('reward-value-'+i,'+'+reward.value,x,y+320,180,37,30);e[e.length-1].counter={from:0,to:reward.value,at:r.at+150+i*100,prefix:'+',duration:400};});
 text('modal-body',r.detail,90,y+396,570,100,25,'#CBD9CA');
 panel('modal-close',215,y+h-104,320,78,'#A58449','close');text('modal-close-label','收 入 库 房',215,y+h-104,320,78,29);
 for(const item of e)if(item.id!=='modal-scrim')item.transition={at:r.at+(item.id.startsWith('reward-')?150+Number(item.id.slice(-1))*100:0),duration:250,dy:15,fade:true};
 return e;
}
