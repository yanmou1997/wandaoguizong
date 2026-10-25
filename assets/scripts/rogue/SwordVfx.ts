import {Element} from '../ui/HomeView';

/** Screen-space appearance only. Combat timings and damage stay in PathRun. */
export const SWORD_VFX = Object.freeze({
  bodyLength: 96,
  bodyWidth: 14,
  flightLift: 52,
  splitScale: .62,
  trailLength: 1.65,
  trailTravelFraction: .32,
  trailFade: .08,
  windup: .10,
  hitLifetime: .18,
  highFidelityCap: 24,
  liteCap: 48,
  formationLifetime: .12,
});

const BLADE=[0,.16,.14,0,.69,.08,1,.5,.69,.92,.14,1,0,.84,.04,.5];
const SILHOUETTE=[0,.38,.17,.38,.17,.03,.24,.12,.29,.22,.78,.24,1,.5,.78,.76,.29,.78,.24,.88,.17,.97,.17,.62,0,.62];
const DIAMOND=[0,.5,.5,0,1,.5,.5,1];
const STREAK=[0,.5,.72,0,1,.5,.72,1];

/** Scheme A: an opaque silver jian, facing +X, with a jade spine and bronze guard.
 * Lite removes facets, never the blade silhouette or its opacity. */
export function swordElements(id:string,x:number,y:number,angle:number,scale=1,lite=false,gold=false,opacity=1):Element[]{
  const l=SWORD_VFX.bodyLength*scale,w=SWORD_VFX.bodyWidth*scale;
  const parts:Element[]=[];
  const rad=angle*Math.PI/180,cs=Math.cos(rad),sn=Math.sin(rad);
  const add=(part:string,dx:number,dy:number,pw:number,ph:number,fill:string,points?:number[],alpha=opacity)=>parts.push({id:id+'-'+part,kind:'panel',x:x+dx*cs-dy*sn-pw/2,y:y+dx*sn+dy*cs-ph/2,w:pw,h:ph,fill,points,rotation:angle,opacity:alpha});
  add('outline',0,0,l,w*1.9,'#123E49',SILHOUETTE);
  add('blade',l*.12,0,l*.74,w,'#F4FFFF',BLADE);
  if(!lite)add('facet',l*.08,w*.23,l*.63,w*.48,'#8DBBC7',[0,0,1,.5,.84,1,.08,.85]);
  add('spine',l*.09,0,l*.61,w*.28,'#398E9F',[0,.5,.12,0,1,.5,.12,1]);
  add('guard',-l*.28,0,l*.085,w*1.55,gold?'#EAD69B':'#C8A76A',[0,.5,.20,0,.58,.12,.76,.37,1,.5,.76,.63,.58,.88,.20,1]);
  if(!lite){
    add('hilt',-l*.395,0,l*.14,w*.34,'#58B1AD');
    add('pommel',-l*.48,0,l*.065,w*.64,'#E7CD91',DIAMOND);
    add('edge',l*.08,-w*.29,l*.55,w*.10,'#FFFFFF',STREAK);
  }
  return parts;
}

/** A finite comet wake behind the hilt, grown by distance actually travelled.
 * It follows the current heading, never connects back to the moving player. */
export function swordTrail(id:string,x:number,y:number,angle:number,scale=1,lite=false,gold=false,opacity=1,travel=Infinity):Element[]{
  const body=SWORD_VFX.bodyLength*scale,l=Math.min(body*SWORD_VFX.trailLength,Math.max(0,travel)),w=SWORD_VFX.bodyWidth*scale;
  if(l<1||opacity<=0)return [];
  const parts:Element[]=[];
  const rad=angle*Math.PI/180,cs=Math.cos(rad),sn=Math.sin(rad);
  const add=(part:string,dx:number,pw:number,ph:number,fill:string,alpha:number,points:number[])=>parts.push({id:id+'-'+part,kind:'panel',x:x+dx*cs-pw/2,y:y+dx*sn-ph/2,w:pw,h:ph,fill,rotation:angle,opacity:alpha,points});
  const end=-body*.48;
  add('afterimage',end-l/2,l,w*(lite?.90:1.65),'#43D8E3',opacity*(lite?.48:.36),[0,.5,.72,.08,1,.34,1,.66,.72,.92]);
  if(!lite){
    add('trail-core',end-l*.36,l*.72,w*.44,gold?'#F5F5D7':'#DEFFFF',opacity*.78,[0,.5,.82,.16,1,.4,1,.6,.82,.84]);
    add('sheath',body*.03,body*1.12,w*2.35,'#64E4EF',opacity*.22,[0,.5,.27,.08,.77,.29,1,.5,.77,.71,.27,.92]);
  }
  return parts;
}

/** Short curved wakes stay on the orbit rather than pretending to be straight shots. */
export function swordOrbitTrail(id:string,x:number,y:number,phase:number,radius:number,direction=1,opacity=1):Element[]{
  const points:number[]=[],steps=6,arc=.55;
  for(let side=0;side<2;side++)for(let j=0;j<=steps;j++){
    const t=(side?steps-j:j)/steps,a=phase-direction*arc*(1-t),r=radius+(side?-1:1)*(1+t*3);
    points.push(.5+Math.cos(a)*r/(radius*2+12),.5+Math.sin(a)*r/(radius*2+12));
  }
  return [{id:id+'-arc',kind:'panel',x:x-radius-6,y:y-radius-6,w:radius*2+12,h:radius*2+12,fill:'#BDEFF2',opacity:opacity*.48,points}];
}

/** Local contact flash; all marks fade with the existing damage effect lifetime. */
export function swordImpact(id:string,x:number,y:number,angle:number,radius:number,progress:number,pierce=false,orbit=false):Element[]{
  const reach=Math.min(72,Math.max(52,radius*1.65))*(orbit?.75:1),parts:Element[]=[];
  const add=(suffix:string,dx:number,dy:number,length:number,width:number,rotation:number,fill:string,opacity=1)=>parts.push({id:'sword-hit-'+suffix+'-'+id,kind:'panel',x:x+dx-length/2,y:y+dy-width/2,w:length,h:width,rotation,fill,opacity,points:DIAMOND});
  add('mark',0,0,reach*(1+progress*.22),6,angle,'#F3FFFF');
  add('cross',0,0,reach*.66,3,angle+67,'#8DE9F2',.9);
  add('cut',0,0,reach*.50,3,angle-53,'#BDEFF2',.85);
  add('flash',0,0,15*(1-progress*.5),15*(1-progress*.5),45,'#FFFFFF');
  for(let i=0;i<(orbit?2:3);i++){
    const a=(angle+[-48,39,142][i])*Math.PI/180,d=(10+progress*24)*(i===2?.7:1);
    add('spark'+i,Math.cos(a)*d,Math.sin(a)*d,11*(1-progress*.55),2.5,a*180/Math.PI,'#BDEFF2',.8);
  }
  if(pierce)for(let i=0;i<2;i++){
    const a=angle*Math.PI/180,d=30+i*23;
    add('pierce'+i,-Math.cos(a)*d,-Math.sin(a)*d,17,3,angle,'#8DE9F2',.55-i*.15);
  }
  return parts;
}

export function routeIcon(id:string,route:string,x:number,y:number,size:number,color:string):Element[]{
  const e:Element[]=[];
  const sword=(suffix:string,px:number,py:number,a:number,s=.30)=>e.push(...swordElements(id+'-'+suffix,px,py,a,s*size/73,true,false,1));
  if(route==='sword-count'){for(let i=0;i<3;i++)sword('fan'+i,x+size*(.38+i*.12),y+size*(.38+(i-1)*.15),(i-1)*-25,.43);}
  else if(route==='sword-pierce'){sword('pierce',x+size*.54,y+size*.46,0,.65);for(let i=0;i<3;i++)e.push({id:id+'-target'+i,kind:'panel',x:x+size*(.23+i*.24),y:y+size*.65,w:size*.09,h:size*.09,fill:color,radius:size*.045});}
  else if(route==='sword-direction'){for(let i=0;i<8;i++){const a=i*Math.PI/4;sword('ray'+i,x+size*(.5+Math.cos(a)*.29),y+size*(.5+Math.sin(a)*.29),a*180/Math.PI,.23);}}
  else if(route==='sword-split'){sword('main',x+size*.34,y+size*.5,0,.43);for(let i=0;i<3;i++)sword('child'+i,x+size*.73,y+size*(.25+i*.25),(i-1)*32,.24);}
  else if(route==='sword-orbit'){e.push({id:id+'-ring',kind:'panel',x:x+size*.16,y:y+size*.16,w:size*.68,h:size*.68,fill:'#00000000',stroke:color,strokeWidth:1.5,radius:size*.34});for(let i=0;i<3;i++){const a=i*Math.PI*2/3;sword('orbit'+i,x+size*(.5+Math.cos(a)*.34),y+size*(.5+Math.sin(a)*.34),a*180/Math.PI+90,.26);}}
  else {const marks:Record<string,string>={power:'攻',health:'生',regen:'愈',speed:'速',pickup:'灵',cooldown:'时'};e.push({id:id+'-general',kind:'text',text:marks[route]??'道',x:x+size*.2,y:y+size*.13,w:size*.6,h:size*.74,size:size*.48,color,align:'center'});}
  return e;
}
