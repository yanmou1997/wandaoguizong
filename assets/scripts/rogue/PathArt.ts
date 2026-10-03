import {DaoPath} from '../disciple/DiscipleData';
import {Element} from '../ui/HomeView';
export const PATH_COLORS:Record<DaoPath,string>={剑修:'#D9E9F1',儒修:'#E6C98A',御兽:'#B4C097'};
export const PATH_TITLES:Record<DaoPath,string>={剑修:'御剑诀',儒修:'浩然法印',御兽:'御兽诀'};
export const PATH_CAPTIONS:Record<DaoPath,string>={剑修:'飞剑出鞘 · 长虹贯阵',儒修:'文气镇邪 · 墨印破敌',御兽:'灵兽随行 · 万灵共战'};
/** Small bespoke medallions; battlefield attacks have their own separate rendering. */
export function pathIcon(id:string,path:DaoPath,x:number,y:number,size:number):Element[]{
 const c=PATH_COLORS[path],e:Element[]=[{id:id+'-base',kind:'panel',x,y,w:size,h:size,fill:'#16383BCF',stroke:c,strokeWidth:2,radius:size*.25}];
 if(path==='剑修')e.push({id:id+'-sword',kind:'image',image:'spriteAtlas',x:x+size*.17,y:y+size*.06,w:size*.66,h:size*.82,crop:{x:.75,y:.5,w:.25,h:.5},fit:'contain',clip:true,rotation:-24});
 if(path==='儒修'){e.push({id:id+'-paper',kind:'panel',x:x+size*.19,y:y+size*.14,w:size*.62,h:size*.72,fill:'#E9DFC6',stroke:c,radius:3},{id:id+'-mark',kind:'text',text:'镇',x:x+size*.21,y:y+size*.23,w:size*.58,h:size*.5,size:size*.41,color:'#624937',align:'center'});}
 if(path==='御兽'){for(const [i,px,py] of [[0,.18,.24],[1,.43,.13],[2,.68,.24]] as const)e.push({id:id+'-toe-'+i,kind:'panel',x:x+size*px,y:y+size*py,w:size*.18,h:size*.19,fill:c,radius:size*.1});e.push({id:id+'-paw',kind:'panel',x:x+size*.24,y:y+size*.49,w:size*.53,h:size*.34,fill:c,stroke:'#E8F4CE',radius:size*.2});}
 return e;
}
