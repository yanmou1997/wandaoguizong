import {Element} from './HomeView';
import {AdventureStore} from '../progression/AdventureStore';
import {MAPS} from '../progression/AdventureData';
import {EXPLORATION_ROUTES} from '../progression/ExplorationData';

/** Fixed viewport, separate regional compositions; no UI transforms on map selection. */
export const REGION_CROPS = [
 {x:1/3,y:0,w:1/3,h:.36},
 {x:1/3,y:.22,w:1/3,h:.36},
 {x:1/3,y:.50,w:1/3,h:.36},
 {x:2/3,y:.14,w:1/3,h:.46},
];
const LANDMARKS = [
 ['山门','石阶','听风亭','云桥','问道台','仙山','云顶'],
 ['竹径','溪岸','竹海','灵泉','幽谷','花溪','隐庐'],
 ['古道','残垣','断碑','遗迹','石阵','古殿','秘藏'],
 ['隘口','赤崖','焚谷','深渊','悬桥','天门','禁地'],
];
const PATHS = [
 [[.13,.76],[.25,.64],[.43,.72],[.52,.49],[.70,.52],[.77,.30],[.86,.21]],
 [[.12,.70],[.24,.46],[.38,.59],[.50,.35],[.64,.49],[.74,.67],[.88,.36]],
 [[.13,.73],[.29,.60],[.42,.73],[.51,.49],[.63,.36],[.79,.48],[.86,.23]],
 [[.12,.76],[.29,.66],[.37,.45],[.54,.55],[.65,.37],[.78,.47],[.87,.22]],
];
export function exploreMapScene(store:AdventureStore,selected:number,routeIndex:number,now:number,origin:number,scale:number){
 const e:Element[]=[],job=store.state.expedition,area=MAPS[selected],route=EXPLORATION_ROUTES[routeIndex];
 const y=(v:number)=>origin+v*scale;
 const panel=(id:string,x:number,yy:number,w:number,h:number,fill:string,stroke?:string,action?:string,radius=8)=>{const item:Element={id,kind:'panel',x,y:y(yy),w,h:h*scale,fill,stroke,action,radius};e.push(item);return item;};
 const text=(id:string,value:string,x:number,yy:number,w:number,h:number,size=22,color='#213C3A')=>{const item:Element={id,kind:'text',text:value,x,y:y(yy),w,h:h*scale,size:Math.max(19,size*Math.min(1,scale)),color,align:'center',font:'roster',lineHeight:Math.max(21,size*Math.min(1,scale)*1.15)};e.push(item);return item;};
 const traveler=store.disciples.find(job?.ids[0]??store.state.squad[0]);
 MAPS.forEach((m,i)=>{
  const chosen=i===selected,x=28+i*175,locked=!!traveler&&!!store.explorationRequirement(i,traveler.id);
  const tab=panel('map-'+i,x,0,169,67,chosen?'#24544C':'#F8F3E5','#B8A16A',job?undefined:'map:'+i,2);tab.points=[.06,0,.94,0,1,.16,1,.84,.94,1,.06,1,0,.84,0,.16];tab.strokeWidth=2;
  const inner=panel('map-inner-'+i,x+4,4,161,59,'#FFFFFF00',chosen?'#DBC589':'#D0C398',undefined,1);inner.points=tab.points;
  text('map-name-'+i,m.name,x+3,7,163,29,25,chosen?'#F7E7B8':'#23483F');
  text('map-realm-'+i,locked?'需'+m.realm:m.realm,x+3,38,163,22,19,chosen?'#E8D49E':'#62776B');
  if(chosen)panel('map-selected-'+i,x+49,64,71,3,'#E5C784');
 });
 const mapX=0,mapY=79,mapW=750,mapH=510;
 e.push({id:'world-map-art',kind:'image',image:'gameplayAtlas',x:mapX,y:y(mapY),w:mapW,h:mapH*scale,crop:REGION_CROPS[selected],fit:'cover',clip:true});
 panel('explore-landscape-shade',mapX,mapY,mapW,mapH,selected===3?'#F8F3E509':'#F8F3E510');
 const plaque=panel('explore-landscape-title-bg',26,98,315,87,'#FBF6E8F2','#B8A16A',undefined,4);plaque.skin='paper';plaque.strokeWidth=2;
 panel('explore-landscape-title-inner',31,103,305,77,'#FFFFFF00','#D9CDA7',undefined,2);
 const title=text('explore-landscape-title',area.name,39,105,289,42,34);title.font='brush';
 text('explore-landscape-subtitle',area.subtitle,39,150,289,27,19,'#526E62');
 panel('explore-landscape-index-bg',639,99,87,42,'#214A41E8','#C5AF7C');
 text('explore-landscape-index',`0${selected+1} / 04`,639,100,87,40,20,'#FAEAC2');
 const indices=routeIndex===0?[0,3,6]:routeIndex===1?[0,1,3,5,6]:[0,1,2,3,4,5,6];
 const points=indices.map(i=>({x:mapX+PATHS[selected][i][0]*mapW,y:y(mapY+PATHS[selected][i][1]*mapH)}));
 const start={x:Math.max(42,points[0].x-42),y:Math.min(y(544),points[0].y+42*scale)},journeyPoints=[start,...points];
 const progress=job?Math.max(0,Math.min(1,(now-job.startedAt)/Math.max(1,job.endsAt-job.startedAt))):0;
 // Polygon strokes use screen-space coordinates in both Canvas and Cocos.
 const line=(id:string,a:{x:number;y:number},b:{x:number;y:number},width:number,fill:string)=>{
  const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)||1,nx=-dy/length*width/2,ny=dx/length*width/2;
  const x=Math.min(a.x,b.x)-width,y=Math.min(a.y,b.y)-width,w=Math.abs(dx)+width*2,h=Math.abs(dy)+width*2;
  e.push({id,kind:'panel',x,y,w,h,fill,points:[(a.x+nx-x)/w,(a.y+ny-y)/h,(b.x+nx-x)/w,(b.y+ny-y)/h,(b.x-nx-x)/w,(b.y-ny-y)/h,(a.x-nx-x)/w,(a.y-ny-y)/h]});
 };
 journeyPoints.slice(1).forEach((b,i)=>{const a=journeyPoints[i];line('explore-path-shadow-'+i,a,b,10,'#12362CE0');line('explore-path-'+i,a,b,4,'#F4D894');
  const t=Math.min(1,Math.max(0,progress*points.length-i));if(t>0)line('explore-path-lit-'+i,a,{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t},4,'#FFF6D3');
 });
 points.forEach((point,i)=>{const visited=!!job&&job.events[i]?.at<=now;
  e.push({id:'explore-node-'+i,kind:'panel',x:point.x-17,y:point.y-17,w:34,h:34,fill:visited?'#DAC084':'#244D43',stroke:'#F0D798',radius:17});
  e.push({id:'explore-node-number-'+i,kind:'text',text:visited?'✓':String(i+1),x:point.x-17,y:point.y-17,w:34,h:34,size:20,color:visited?'#183A32':'#FFEDC1',align:'center',font:'roster'});
  e.push({id:'explore-node-caption-bg-'+i,kind:'panel',x:point.x-46,y:point.y+20,w:92,h:27,fill:'#FBF6E9F2',stroke:'#B69A5B',strokeWidth:1.4,radius:4});
  e.push({id:'explore-node-caption-'+i,kind:'text',text:LANDMARKS[selected][indices[i]],x:point.x-45,y:point.y+20,w:90,h:27,size:20,color:'#23483F',align:'center',font:'roster'});
 });
 const footer=panel('explore-landscape-footer',24,556,702,41,'#FAF5E6F5','#B8A16A',undefined,4);footer.skin='paper';footer.strokeWidth=2;
 text('explore-landscape-route',`${route.name} · ${route.nodes}处机缘 · ${route.minutes}分钟`,41,560,668,32,23);
 if(job){const journey={startedAt:job.startedAt,endsAt:job.endsAt,points:journeyPoints},seg=Math.min(points.length-1,Math.floor(progress*points.length)),t=progress*points.length-seg,a=journeyPoints[seg],b=journeyPoints[seg+1],x=a.x+(b.x-a.x)*t,yy=a.y+(b.y-a.y)*t;
  e.push({id:'explore-disciple-ring',kind:'panel',x:x-23,y:yy-23,w:46,h:46,fill:'#FAE5A4',stroke:'#315D50',radius:23,motion:'journey',journey},{id:'explore-disciple-marker',kind:'icon',icon:'disciple',x:x-16,y:yy-16,w:32,h:32,color:'#284E43',motion:'journey',journey});
 }
 return {elements:e,points:journeyPoints};
}

export interface ExploreSwitch {at:number;from:number;to:number;kind:'map'|'route'}
export const EXPLORE_SWITCH_MS=720;
export function animateExploreMap(items:Element[],change:ExploreSwitch|null,now:number){
 if(!change||now-change.at>=EXPLORE_SWITCH_MS)return;
 const art=items.find(e=>e.id==='world-map-art');if(!art)return;
 if(change.kind==='map'){
  art.camera={at:change.at,duration:EXPLORE_SWITCH_MS,scale:1.16,dx:change.to>change.from?40:-40,dy:16};
  // Old scenery dissolves above the incoming camera, inside exactly the same viewport.
  const previous:Element={...art,id:'explore-map-outgoing',crop:REGION_CROPS[change.from],camera:undefined,transition:{at:change.at,duration:480,exit:true}};
  if(now-change.at<480)items.splice(items.indexOf(art)+1,0,previous);
 }
 for(const item of items){
  if(item.id.startsWith('explore-node-')||item.id.startsWith('explore-path-')){
   const i=Number(item.id.match(/(\d+)$/)?.[1]??0);
   item.transition={at:change.at+Math.min(i,6)*35,duration:440,fade:true};
  }else if(change.kind==='map'&&/^explore-landscape-(title|subtitle|index)$/.test(item.id))item.transition={at:change.at+100,duration:440,fade:true};
 }
}
