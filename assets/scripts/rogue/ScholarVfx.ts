import {Element} from '../ui/HomeView';
import {PathEffect,PathRun} from './PathRun';
import {smooth,presentation} from './CombatPresentation';

type Panel=(id:string,x:number,y:number,w:number,h:number,fill:string,stroke?:string,opacity?:number,rotation?:number,radius?:number,points?:number[])=>void;
type Glyph=(id:string,cell:number,x:number,y:number,size:number,opacity?:number,rotation?:number)=>void;
const petal=[.5,0,.86,.31,1,.73,.5,1,0,.73,.14,.31];
const stroke=[0,.46,.28,.12,1,.38,1,.62,.28,.88];
const clamp=(n:number)=>Math.max(0,Math.min(1,n));

/** Target-centered ink, brush and verse effects. Geometry is pooled by RogueRenderer. */
export function scholarEffect(f:PathEffect,run:PathRun,cx:number,cy:number,panel:Panel,glyph:Glyph,e:Element[]):boolean{
 const {kind,radius:r}=f,x=f.x+cx,y=f.y+cy,p=clamp(f.ttl/f.total),t=1-p,id=String(f.id),main=f.owner===0,lite=presentation(run).fidelity==='Lite'&&!main;
 const ink=(key:string,cell:number,xx:number,yy:number,w:number,h:number,opacity:number)=>e.push({id:key+'-'+id,kind:'image',image:'combatInkAtlas',x:xx-w/2,y:yy-h/2,w,h,opacity,fit:'contain',crop:{x:cell%2/2,y:Math.floor(cell/2)/2,w:.5,h:.5}});
 const line=(part:string,ax:number,ay:number,bx:number,by:number,width:number,color:string,alpha=1)=>{const dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy);panel(part+'-'+id,(ax+bx-len)/2,(ay+by-width)/2,len,width,color,undefined,alpha,Math.atan2(dy,dx)*180/Math.PI,0,stroke);};
 if(kind==='scholar-writing'){
  const tx=f.tx+cx,ty=f.ty+cy,travel=smooth(t*1.55),tail=Math.max(0,travel-.18),hx=x+(tx-x)*travel,hy=y+(ty-y)*travel;
  const sx=x+(tx-x)*tail,sy=y+(ty-y)*tail;
  line('brush-flight-shadow',sx,sy,hx,hy,15,'#111D22',p*.26);
  line('brush-flight-light',sx,sy,hx,hy,5,'#F6E5BA',p*.83);
  panel('brush-nib-'+id,hx-7,hy-7,14,14,'#FFF3CF',undefined,p*.8,45,2,petal);
  for(let i=0;i<3;i++){const a=i*2.4+f.id,rr=19+i*11;line('ink-entry-'+i,tx+Math.cos(a)*rr,ty+Math.sin(a)*rr*.6,tx+Math.cos(a+.7)*rr*.32,ty+Math.sin(a+.7)*rr*.2,3,i===1?'#D5B878':'#1D2528',p*.46*travel);}
  return true;
 }
 if(kind==='scholar-seal'||kind==='scholar-echo'){
  const echo=kind==='scholar-echo',s=main?1:.57,rr=r*s,formed=smooth((f.total-f.ttl)/.15),spread=rr*(.72+formed*.28),alpha=echo?.38+.4*smooth(1-f.ttl/.22):.78;
  ink('ink-ground',0,x,y,spread*2.25,spread*2.25,alpha*.82);ink('seal-calligraphy',1,x,y,spread*2.1,spread*2.1,formed*.68);
  for(let i=0;i<(lite?2:4);i++){const a=i*Math.PI/2+Math.PI/4,px=x+Math.cos(a)*spread*.8,py=y+Math.sin(a)*spread*.55;panel('seal-corner-'+id+'-'+i,px-11,py-3,22,6,i%2?'#EAD7AE':'#B69759',undefined,formed*.8,a*180/Math.PI,0,stroke);}
  if(main){glyph('seal-ink-character-'+id,echo?4:0,x-rr*.39,y-rr*.57-t*rr*.12,rr*.78,formed*.82);if(run.lv('scholar-range')>=2){const outer=rr*(1.13+t*.12);ink('article-domain',1,x,y,outer*2.2,outer*2.2,formed*.42);for(let i=0;i<4;i++){const a=i*Math.PI/2;glyph('article-script-'+id+'-'+i,4,x+Math.cos(a)*outer*.84-12,y+Math.sin(a)*outer*.47-12,24,formed*.43,a*180/Math.PI);}}}
  else {line('minor-seal',x-rr*.35,y-rr*.14,x+rr*.35,y+rr*.14,5,'#EFDBAC',formed*.76);}
  if(echo){for(let i=0;i<3;i++)e.push({id:'verse-'+id+'-'+i,kind:'text',text:['山河','有道','成章'][i],x:x-rr*.72+i*rr*.44,y:y-rr*.42-i*9,w:rr*.6,h:22,size:Math.min(20,rr*.22),color:'#F2E4C4',opacity:.25+.55*smooth(1-f.ttl/.24),align:'center'});}return true;
 }
 if(kind==='scholar-burst'||kind==='ink-hit'){
  const n=kind==='ink-hit'?3:lite?4:7;for(let i=0;i<n;i++){const a=i*2.399+f.id,dist=r*(.15+t*.68),w=kind==='ink-hit'?15:29;panel('burst-ink-'+id+'-'+i,x+Math.cos(a)*dist-w*.5,y+Math.sin(a)*dist*.65-4,w,8,i%3===0?'#EED69A':'#161D20',undefined,p*.8,a*180/Math.PI,1,stroke);}
  if(kind==='scholar-burst'){
   panel('seal-impact-flash-'+id,x-14,y-14,28,28,'#FFF1CC',undefined,p*.72,45,3,petal);
   for(let i=0;i<5;i++){const a=i*Math.PI*2/5+f.id*.3,from=r*.28,to=r*(.7+t*.18);line('seal-impact-ray-'+i,x+Math.cos(a)*from,y+Math.sin(a)*from*.6,x+Math.cos(a)*to,y+Math.sin(a)*to*.6,4,'#EBD49E',p*.65);}
  }
  return true;
 }
 if(kind==='ink-pool'){
  const rr=r*(.84+.07*Math.sin(run.time*1.4+f.id));ink('ink-sea',0,x,y,rr*2.3,rr*2.3,.76);

  for(let i=0;i<4;i++){const a=i*1.57+f.id,dr=rr*(.48+.08*Math.sin(run.time+i));panel('ink-ripple-'+id+'-'+i,x+Math.cos(a)*dr-13,y+Math.sin(a)*dr*.55-2,26,4,i%2?'#C5B285':'#E9D9B5',undefined,p*.35,a*180/Math.PI,1,stroke);}
  if(run.lv('scholar-ink')>=4){const bloom=.6+.4*smooth((f.total-f.ttl)%1);ink('pool-lotus',2,x,y,rr*.9*bloom,rr*.9*bloom,.72);}return true;
 }
 if(kind==='scholar-chain'||kind==='scholar-skybolt'||kind==='scholar-lightning-burst'){
  if(kind==='scholar-chain'){const tx=f.tx+cx,ty=f.ty+cy,dx=tx-x,dy=ty-y,n=4;let px=x,py=y;for(let i=1;i<=n;i++){const q=i/n,ox=i===n?0:(i%2?-1:1)*Math.min(16,Math.hypot(dx,dy)*.09),nx=x+dx*q-dy/Math.max(1,Math.hypot(dx,dy))*ox,ny=y+dy*q+dx/Math.max(1,Math.hypot(dx,dy))*ox;line('brush-thunder-'+i,px,py,nx,ny,i%2?5:3,i%2?'#F7ECCF':'#C49C4C',p);px=nx;py=ny;}for(const [j,xx,yy] of [[0,x,y],[1,tx,ty]])panel('thunder-point-'+id+'-'+j,xx-8,yy-8,16,16,'#FFF1C8','#B89859',p,0,8);}
  else {const n=kind==='scholar-skybolt'?4:5;for(let i=0;i<n;i++){const a=i*Math.PI*2/n,fromX=x+Math.cos(a)*r*.12,fromY=y+Math.sin(a)*r*.12,toX=x+Math.cos(a)*r*.8,toY=y+Math.sin(a)*r*.7;line('sky-brush-'+i,fromX,fromY,toX,toY,i%2?6:4,i%2?'#E8C57C':'#FFF1CD',p);}if(kind==='scholar-skybolt')glyph('thunder-script-'+id,1,x-26,y-36,52,p);}
  return true;
 }
 if(kind==='scholar-lotus'){const bloom=.65+.35*smooth(t/.45);ink('gold-lotus',2,x,y,r*2*bloom,r*2*bloom,p);return true;}
 if(kind==='scholar-control'){
  const heavy=f.owner>=5,bound=f.owner>=3&&!heavy,cell=heavy?0:bound?3:2,size=r*(heavy?1.25:.96),drop=heavy?-(1-smooth(t/.36))*r*.48:0;
  panel('control-ground-'+id,x-r*.7,y-r*.32,r*1.4,r*.64,'#161D20A9','#D2B676',p*.65,0,r*.32);
  glyph('control-word-'+id,cell,x-size*.5,y-size*.62-drop,size,p*.86);
  if(bound)for(let i=0;i<3;i++){const a=i*2*Math.PI/3+run.time*.8;line('binding-'+i,x+Math.cos(a)*r*.67,y+Math.sin(a)*r*.44,x+Math.cos(a+1.5)*r*.38,y+Math.sin(a+1.5)*r*.25,4,'#E2C78C',p*.8);}
  if(heavy)for(let i=0;i<4;i++){const a=i*Math.PI/2;line('suppress-'+i,x+Math.cos(a)*r*.25,y+Math.sin(a)*r*.2,x+Math.cos(a)*r*.8,y+Math.sin(a)*r*.5,5,'#D8B36B',p);}
  return true;
 }
 return false;
}

/** Card art echoes each route's combat silhouette instead of a generic character. */
export function scholarRouteIcon(id:string,route:string,x:number,y:number,size:number,color:string):Element[]|null{
 if(!route.startsWith('scholar-'))return null;
 const e:Element[]=[],p=(key:string,dx:number,dy:number,w:number,h:number,fill:string,rotation=0,radius=0,points?:number[])=>e.push({id:id+'-'+key,kind:'panel',x:x+dx*size,y:y+dy*size,w:w*size,h:h*size,fill,rotation,radius:radius*size,points});
 const ring=(key:string,dx:number,dy:number,r:number,stroke:string)=>e.push({id:id+'-'+key,kind:'panel',x:x+dx*size,y:y+dy*size,w:r*2*size,h:r*2*size,fill:'#00000000',stroke,strokeWidth:2,radius:r*size});
 const word=(key:string,char:string,dx=.28,dy=.2,scale=.46)=>e.push({id:id+'-'+key,kind:'text',text:char,x:x+dx*size,y:y+dy*size,w:scale*size,h:scale*size,size:scale*size*.78,color,align:'center'});
 if(route==='scholar-range'){ring('domain',.13,.13,.37,color);ring('inner',.26,.26,.24,'#E9D8AD');word('chapter','文');for(let i=0;i<4;i++)p('rule'+i,i%2?.08:.82,i<2?.47:.73,.1,.025,color,i%2?90:0);}
 else if(route==='scholar-multicast'){for(let i=0;i<3;i++){ring('seal'+i,.08+i*.29,.27+(i%2)*.13,.15,color);word('mark'+i,'言',.07+i*.29,.25+(i%2)*.13,.31);}}
 else if(route==='scholar-chain'){for(let i=0;i<4;i++)p('bolt'+i,.08+i*.22,.56+(i%2?-.17:.02),.3,.055,i%2?'#F7E6BA':color,i%2?-35:35,0,stroke);}
 else if(route==='scholar-ink'){p('pool',.08,.48,.84,.32,'#172024',0,.16);for(let i=0;i<6;i++){const a=i*Math.PI/3;p('lotus'+i,.5+Math.cos(a)*.17-.06,.42+Math.sin(a)*.14-.14,.12,.28,'#E5C77A',a*180/Math.PI,.02,petal);}}
 else if(route==='scholar-control'){word('heavy','镇',.2,.15,.6);for(let i=0;i<3;i++)p('bind'+i,.15,.76+i*.055,.7,.025,color,(i-1)*9);}
 else if(route==='scholar-echo'){for(let i=0;i<3;i++){word('verse'+i,['诗','成','章'][i],.08+i*.28,.19+i*.11,.31);p('verse-rule'+i,.12+i*.28,.7+i*.05,.22,.02,color);}}
 return e;
}
