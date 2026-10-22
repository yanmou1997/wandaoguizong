import {Element} from '../ui/HomeView';
import {PathRun} from './PathRun';

const circle=(id:string,x:number,y:number,r:number,fill:string,stroke:string,opacity=1):Element=>({id,kind:'panel',x:x-r,y:y-r,w:r*2,h:r*2,radius:r,fill,stroke,strokeWidth:2,opacity});

/** Arena cues stay in world coordinates so camera scrolling never detaches a safe zone. */
export function tribulationArenaElements(run:PathRun,cx:number,cy:number):Element[]{
 const e:Element[]=[],safe=run.tribulationSafeUntil>run.time;
 for(const [i,p] of run.tribulationPlatforms.entries()){
  const x=p.x+cx,y=p.y+cy,chosen=safe&&i===run.tribulationSafeIndex;
  if(x< -120||x>870||y< -120||y>2200)continue;
  e.push(circle('tribulation-platform-halo-'+i,x,y,86,chosen?'#57DCD122':'#1D729522',chosen?'#E6FFDA':'#91E8FF',chosen?.9:.65));
  e.push(circle('tribulation-platform-'+i,x,y,66,chosen?'#4C978855':'#345F7666',chosen?'#F5E7B2':'#D1BA83',.94));
  e.push(circle('tribulation-platform-core-'+i,x,y,25,chosen?'#B9FFD744':'#88DFF244','#FFF3C9',.85));
  for(let j=0;j<8;j++){const a=j*Math.PI/4+run.time*(chosen?.4:.12),px=x+Math.cos(a)*53,py=y+Math.sin(a)*53;e.push({id:'tribulation-platform-rune-'+i+'-'+j,kind:'panel',x:px-5,y:py-8,w:10,h:16,points:[.5,0,1,.5,.5,1,0,.5],fill:chosen?'#E7FFE1':'#B9E9FF',opacity:chosen?.9:.55});}
  if(chosen)e.push({id:'tribulation-platform-safe-label',kind:'text',text:'安全石台',x:x-68,y:y-110,w:136,h:32,size:21,color:'#E6FFE9',align:'center'});
 }
 if(safe)e.push({id:'tribulation-platform-counter',kind:'text',text:`连续雷劫 · 石台庇护 ${Math.ceil(run.tribulationSafeUntil-run.time)}秒`,x:run.x+cx-150,y:run.y+cy-185,w:300,h:32,size:19,color:'#D9FFEC',align:'center'});
 return e;
}
