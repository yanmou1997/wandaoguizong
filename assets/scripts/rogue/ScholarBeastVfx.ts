import {Element} from '../ui/HomeView';
import {PathEffect,PathRun,Summon} from './PathRun';
import {smooth,presentation,animalSprite} from './CombatPresentation';

type Panel=(id:string,x:number,y:number,w:number,h:number,fill:string,stroke?:string,opacity?:number,rotation?:number,radius?:number,points?:number[])=>void;
type Glyph=(id:string,cell:number,x:number,y:number,size:number,opacity?:number,rotation?:number)=>void;
const petal=[.5,0,.86,.31,1,.73,.5,1,0,.73,.14,.31];
const stroke=[0,.46,.28,.12,1,.38,1,.62,.28,.88];
const inkEdge=[0,.44,.07,.24,.17,.28,.23,.09,.34,.15,.47,0,.57,.12,.73,.07,.77,.24,.94,.23,.89,.40,1,.53,.89,.65,.95,.79,.77,.82,.68,.97,.51,.90,.37,1,.30,.85,.12,.89,.15,.71,.02,.64];
const clamp=(n:number)=>Math.max(0,Math.min(1,n));

/** Target-centered ink, brush and verse effects. Geometry is pooled by RogueRenderer. */
export function scholarEffect(f:PathEffect,run:PathRun,cx:number,cy:number,panel:Panel,glyph:Glyph,e:Element[]):boolean{
 const {kind,radius:r}=f,x=f.x+cx,y=f.y+cy,p=clamp(f.ttl/f.total),t=1-p,id=String(f.id),main=f.owner===0,lite=presentation(run).fidelity==='Lite'&&!main;
 const ink=(key:string,cell:number,xx:number,yy:number,w:number,h:number,opacity:number)=>e.push({id:key+'-'+id,kind:'image',image:'combatInkAtlas',x:xx-w/2,y:yy-h/2,w,h,opacity,fit:'contain',crop:{x:cell%2/2,y:Math.floor(cell/2)/2,w:.5,h:.5}});
 const line=(part:string,ax:number,ay:number,bx:number,by:number,width:number,color:string,alpha=1)=>{const dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy);panel(part+'-'+id,(ax+bx-len)/2,(ay+by-width)/2,len,width,color,undefined,alpha,Math.atan2(dy,dx)*180/Math.PI,0,stroke);};
 if(kind==='scholar-writing'){
  const tx=f.tx+cx,ty=f.ty+cy;for(let i=0;i<3;i++){const a=i*2.4+f.id,rr=17+i*13;panel('ink-start-'+id+'-'+i,tx+Math.cos(a)*rr-rr*.42,ty+Math.sin(a)*rr*.65-rr*.17,rr*.84,rr*.34,'#172024','#D0AD68',(.38+i*.11)*p,a*31,rr*.17);}
  line('brush-flick',tx-r*.4,ty-r*.35,tx+r*.16,ty-r*.52,4,'#F4E7C8',p*.7);return true;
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
  const n=kind==='ink-hit'?3:lite?4:7;for(let i=0;i<n;i++){const a=i*2.399+f.id,dist=r*(.15+t*.68),w=kind==='ink-hit'?15:29;panel('burst-ink-'+id+'-'+i,x+Math.cos(a)*dist-w*.5,y+Math.sin(a)*dist*.65-4,w,8,i%3===0?'#EED69A':'#161D20',undefined,p*.8,a*180/Math.PI,1,stroke);}if(kind==='scholar-burst')panel('burst-gold-'+id,x-r*(.28+t*.43),y-r*(.16+t*.22),r*(.56+t*.86),r*(.32+t*.44),'#00000000','#EBD49E',p*.7,0,r);return true;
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
export function scholarBeastRouteIcon(id:string,route:string,x:number,y:number,size:number,color:string):Element[]|null{
 if(!route.startsWith('scholar-')&&!route.startsWith('beast-'))return null;
 const e:Element[]=[],p=(key:string,dx:number,dy:number,w:number,h:number,fill:string,rotation=0,radius=0,points?:number[])=>e.push({id:id+'-'+key,kind:'panel',x:x+dx*size,y:y+dy*size,w:w*size,h:h*size,fill,rotation,radius:radius*size,points});
 const ring=(key:string,dx:number,dy:number,r:number,stroke:string)=>e.push({id:id+'-'+key,kind:'panel',x:x+dx*size,y:y+dy*size,w:r*2*size,h:r*2*size,fill:'#00000000',stroke,strokeWidth:2,radius:r*size});
 const word=(key:string,char:string,dx=.28,dy=.2,scale=.46)=>e.push({id:id+'-'+key,kind:'text',text:char,x:x+dx*size,y:y+dy*size,w:scale*size,h:scale*size,size:scale*size*.78,color,align:'center'});
 if(route==='scholar-range'){ring('domain',.13,.13,.37,color);ring('inner',.26,.26,.24,'#E9D8AD');word('chapter','文');for(let i=0;i<4;i++)p('rule'+i,i%2?.08:.82,i<2?.47:.73,.1,.025,color,i%2?90:0);}
 else if(route==='scholar-multicast'){for(let i=0;i<3;i++){ring('seal'+i,.08+i*.29,.27+(i%2)*.13,.15,color);word('mark'+i,'言',.07+i*.29,.25+(i%2)*.13,.31);}}
 else if(route==='scholar-chain'){for(let i=0;i<4;i++)p('bolt'+i,.08+i*.22,.56+(i%2?-.17:.02),.3,.055,i%2?'#F7E6BA':color,i%2?-35:35,0,stroke);}
 else if(route==='scholar-ink'){p('pool',.08,.48,.84,.32,'#172024',0,.16);for(let i=0;i<6;i++){const a=i*Math.PI/3;p('lotus'+i,.5+Math.cos(a)*.17-.06,.42+Math.sin(a)*.14-.14,.12,.28,'#E5C77A',a*180/Math.PI,.02,petal);}}
 else if(route==='scholar-control'){word('heavy','镇',.2,.15,.6);for(let i=0;i<3;i++)p('bind'+i,.15,.76+i*.055,.7,.025,color,(i-1)*9);}
 else if(route==='scholar-echo'){for(let i=0;i<3;i++){word('verse'+i,['诗','成','章'][i],.08+i*.28,.19+i*.11,.31);p('verse-rule'+i,.12+i*.28,.7+i*.05,.22,.02,color);}}
 else if(route==='beast-count'){for(let i=0;i<3;i++)e.push(animalSprite(id+'-pack-'+i,'wolf',i===1?4:0,x+size*(.26+i*.25),y+size*(.68+(i%2)*.12),size*.56));}
 else if(route==='beast-codex'){(['eagle','fox','turtle','deer'] as const).forEach((kind,i)=>e.push(animalSprite(id+'-species-'+i,kind,0,x+size*(.28+(i%2)*.43),y+size*(.48+Math.floor(i/2)*.43),size*.5)));}
 else if(route==='beast-blood'){e.push(animalSprite(id+'-ancestor','wolf',4,x+size*.5,y+size*.8,size*.9));for(let i=0;i<3;i++)p('crest'+i,.36+i*.12,.08,.08,.26,'#E4C678',(i-1)*25,0,petal);}
 else if(route==='beast-fury'){for(let i=0;i<3;i++)p('claw'+i,.24+i*.19,.15,.11,.66,'#C5805D',(i-1)*14,0,petal);}
 else if(route==='beast-guard'){ring('shell',.14,.14,.36,color);p('shell-body',.29,.28,.42,.42,'#697E60',0,.18);for(let i=0;i<3;i++)p('plate'+i,.32+i*.12,.32,.1,.31,'#B2B895',i*21,0,petal);}
 else if(route==='beast-breed'){e.push(animalSprite(id+'-adult','wolf',0,x+size*.34,y+size*.82,size*.76),animalSprite(id+'-pup','wolf',2,x+size*.76,y+size*.87,size*.43));p('soul',.7,.17,.10,.18,'#B6CDA3',0,.03,petal);}
 return e;
}

/** Species-specific impact cues; the animal remains the visual subject. */
export function beastEffect(f:PathEffect,run:PathRun,cx:number,cy:number,panel:Panel,e:Element[]):boolean{
 const {kind,radius:r}=f,x=f.x+cx,y=f.y+cy,p=clamp(f.ttl/f.total),t=1-p,id=String(f.id);
 const animal=(cell:number,xx:number,yy:number,size:number,alpha:number,angle=0)=>e.push(animalSprite('animal-fx-'+id,(['wolf','eagle','fox','turtle','deer','mythic'] as const)[cell],4,xx,yy,size,alpha,angle));
 const mark=(key:string,dx:number,dy:number,w:number,h:number,fill:string,rotation=0,alpha=p,shape?:number[])=>panel(key+'-'+id,x+dx,y+dy,w,h,fill,undefined,alpha,rotation,0,shape);
 if(kind==='wolf-claw'||kind==='claw-hit'||kind==='pet-hit'){
  for(let i=0;i<3;i++)mark('claw-'+i,(i-1)*r*.31-r*.1,-r*.7,r*.17,r*1.22,i%2?'#F1E7CA':'#D8BA83',(i-1)*14,p,stroke);
  for(let i=0;i<3;i++)mark('claw-dust-'+i,Math.cos(i*2.4)*r*.6,Math.sin(i*2.4)*r*.3,17,9,'#B4A181',i*23,p*.55,petal);return true;
 }
 if(kind==='fox-spell'){
  mark('fox-ember',-r*.48,-r*.28,r*.96,r*.56,'#BD7C5E',0,p*.18,inkEdge);
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3+run.time*2;mark('fox-tail-flame-'+i,Math.cos(a)*r*.5-12,Math.sin(a)*r*.45-16,24,32,i%2?'#E8B786':'#F3DDAC',a*180/Math.PI,p*.8,petal);}return true;
 }
 if(kind==='eagle-dive'){
  const px=x+(f.tx-f.x)*t,py=y+(f.ty-f.y)*t;
  panel('eagle-dive-shadow-'+id,px-32,py+9,64,13,'#28302B88',undefined,p*.55,0,7);
  for(let i=0;i<2;i++)panel('eagle-wing-flash-'+id+'-'+i,px+(i?4:-58),py-35,54,11,i?'#E9D9B3':'#D3C29A',undefined,p,(i?26:-26),0,petal);
  animal(1,px,py,86,p,-18+36*t);return true;
 }
 if(kind==='turtle-guard'||kind==='beast-sacrifice'){
  mark('shell-barrier',-r*.72,-r*.68,r*1.44,r*1.36,'#56735D77',0,p*.62,[.25,0,.75,0,1,.5,.75,1,.25,1,0,.5]);if(kind==='beast-sacrifice')animal(5,x,y-25+Math.sin(t*Math.PI)*32,r*1.2,p);
  for(let i=0;i<6;i++){const a=i*Math.PI/3;mark('shell-edge-'+i,Math.cos(a)*r*.53-11,Math.sin(a)*r*.5-11,22,22,'#D1D5AA',a*180/Math.PI,p*.75,petal);}if(kind==='beast-sacrifice')mark('sacrifice-core',-19,-19,38,38,'#E7C783',0,p,petal);return true;
 }
 if(kind==='deer-heal'){
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5;mark('deer-leaf-'+i,Math.cos(a)*r*.5-6,Math.sin(a)*r*.3-13,12,26,'#A9C498',a*180/Math.PI,p*.75,petal);}mark('deer-life',-10,-r*.45,20,32,'#ECE6B1',0,p,petal);return true;
 }
 if(kind==='beast-summon'||kind==='beast-soul'||kind==='beast-fade'){
  mark('summon-earth',-r*.72,-r*.25,r*1.44,r*.5,'#293B32',0,p*.34);
  for(let i=0;i<4;i++){const a=i*Math.PI/2+f.id;mark('soul-spark-'+i,Math.cos(a)*r*.5-5,Math.sin(a)*r*.3-10-t*19,10,20,i%2?'#E4D6A2':'#9CB8A0',a*180/Math.PI,p*.7,petal);}return true;
 }
 if(kind==='beast-stampede-lane'){
  const px=x+(f.tx-f.x)*t,py=y+(f.ty-f.y)*t;
  for(let i=0;i<3;i++)panel('stampede-hoof-'+id+'-'+i,px-23-i*28,py+11+(i%2)*8,22,8,'#A99572',undefined,p*.65,-15,4);
  animal(0,px,py,82,p,-5+Math.sin(t*28)*4);return true;
 }
 return false;
}
