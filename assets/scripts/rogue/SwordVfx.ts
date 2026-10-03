import {Element} from '../ui/HomeView';

/** Screen-space appearance only. Combat timings and damage stay in PathRun. */
export const SWORD_VFX = Object.freeze({
  bodyLength: 65,
  bodyWidth: 7,
  splitScale: .60,
  trailLength: 2.4,
  trailFade: .14,
  windup: .10,
  hitLifetime: .11,
  highFidelityCap: 24,
  liteCap: 48,
  formationLifetime: .12,
});

/** The blade points along +X. All parts share one angle and retain a visible tip. */
export function swordElements(id:string,x:number,y:number,angle:number,scale=1,lite=false,gold=false,opacity=1):Element[]{
  const l=SWORD_VFX.bodyLength*scale,w=SWORD_VFX.bodyWidth*scale;
  const parts:Element[]=[];
  const rad=angle*Math.PI/180,cs=Math.cos(rad),sn=Math.sin(rad);
  const add=(part:string,dx:number,dy:number,pw:number,ph:number,fill:string,points?:number[],alpha=opacity)=>parts.push({id:id+'-'+part,kind:'panel',x:x+dx*cs-dy*sn-pw/2,y:y+dx*sn+dy*cs-ph/2,w:pw,h:ph,fill,points,rotation:angle,opacity:alpha});
  if(lite){
    add('blade',0,0,l,w*2.1,'#E9F8F5',[0,.43,.16,.43,.16,.12,.23,.12,.23,.27,.70,.17,1,.5,.70,.83,.23,.73,.23,.88,.16,.88,.16,.57,0,.57]);
    add('spine',l*.10,0,l*.64,w*.36,gold?'#EADBAA':'#BEDBE5',[0,.5,.13,.08,.88,.28,1,.5,.88,.72,.13,.92]);
    return parts;
  }
  // Long silver blade, narrow jade spine, explicit point, warm metal guard and pommel.
  add('blade',0,0,l*.98,w*1.7,'#EEF8F5',[0,.5,.12,.18,.70,.15,1,.5,.70,.85,.12,.82]);
  add('spine',l*.08,0,l*.72,w*.44,gold?'#E6D59B':'#BDDDE9',[0,.5,.12,.05,.90,.24,1,.5,.90,.76,.12,.95]);
  add('guard',-l*.46,0,l*.10,w*2.56,'#C8AA6C',[0,.5,.16,0,.8,.12,1,.5,.8,.88,.16,1]);
  add('hilt',-l*.63,0,l*.18,w*.54,'#6A817D');
  add('pommel',-l*.73,0,l*.075,w*.88,gold?'#EAD7A2':'#D8CE9C');
  return parts;
}

export function swordTrail(id:string,x:number,y:number,angle:number,scale=1,lite=false,gold=false,opacity=1):Element[]{
  const l=SWORD_VFX.bodyLength*scale*(lite?1.45:SWORD_VFX.trailLength),w=SWORD_VFX.bodyWidth*scale;
  const parts:Element[]=[];
  const rad=angle*Math.PI/180,cs=Math.cos(rad),sn=Math.sin(rad);
  const add=(part:string,dx:number,pw:number,ph:number,fill:string,alpha:number)=>parts.push({id:id+'-'+part,kind:'panel',x:x+dx*cs-pw/2,y:y+dx*sn-ph/2,w:pw,h:ph,fill,rotation:angle,opacity:alpha,points:[0,.5,.18,.08,1,.42,1,.58,.18,.92]});
  add('mist',-l*.55,l,w*.68,gold?'#D9C58F':'#A5C4D8',opacity*(lite?.24:.34));
  if(!lite)add('core',-l*.31,l*.62,w*.32,gold?'#FFF1C9':'#EDF5FF',opacity*.68);
  return parts;
}

export function routeIcon(id:string,route:string,x:number,y:number,size:number,color:string):Element[]{
  const e:Element[]=[];
  const sword=(suffix:string,px:number,py:number,a:number,s=.30)=>e.push(...swordElements(id+'-'+suffix,px,py,a,s,true,false,1));
  if(route==='sword-count'){for(let i=0;i<3;i++)sword('fan'+i,x+size*(.38+i*.12),y+size*(.38+(i-1)*.15),(i-1)*-25,.43);}
  else if(route==='sword-pierce'){sword('pierce',x+size*.54,y+size*.46,0,.65);for(let i=0;i<3;i++)e.push({id:id+'-target'+i,kind:'panel',x:x+size*(.23+i*.24),y:y+size*.65,w:size*.09,h:size*.09,fill:color,radius:size*.045});}
  else if(route==='sword-direction'){for(let i=0;i<8;i++){const a=i*Math.PI/4;sword('ray'+i,x+size*(.5+Math.cos(a)*.29),y+size*(.5+Math.sin(a)*.29),a*180/Math.PI,.23);}}
  else if(route==='sword-split'){sword('main',x+size*.34,y+size*.5,0,.43);for(let i=0;i<3;i++)sword('child'+i,x+size*.73,y+size*(.25+i*.25),(i-1)*32,.24);}
  else if(route==='sword-orbit'){e.push({id:id+'-ring',kind:'panel',x:x+size*.16,y:y+size*.16,w:size*.68,h:size*.68,fill:'#00000000',stroke:color,strokeWidth:1.5,radius:size*.34});for(let i=0;i<3;i++){const a=i*Math.PI*2/3;sword('orbit'+i,x+size*(.5+Math.cos(a)*.34),y+size*(.5+Math.sin(a)*.34),a*180/Math.PI+90,.26);}}
  else {const marks:Record<string,string>={power:'攻',health:'生',regen:'愈',speed:'速',pickup:'灵',cooldown:'时'};e.push({id:id+'-general',kind:'text',text:marks[route]??'道',x:x+size*.2,y:y+size*.13,w:size*.6,h:size*.74,size:size*.48,color,align:'center'});}
  return e;
}
