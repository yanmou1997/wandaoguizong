import {Element,IconName} from '../ui/HomeView';
import {Disciple,Quality} from './DiscipleData';
// Live layout only. Prototype screenshots are never rendered.
export const W=750,ink='#183C3B',jade='#20554F',gold='#C7A768',lightGold='#E8D5A1',muted='#63766F';
export const portrait=(d:Disciple):Element['image']=>d.order%4===0?'discipleFemaleV2':d.order%4===1?'discipleMale':d.order%4===2?'discipleFemale':'discipleMaleV2';
export const motto=(d:Disciple)=>d.id==='d2'?'心有明月，落笔生花。':d.id==='d3'?'与山海为伴，听万物之声。':d.id==='d4'?'与剑同行，心向云巅。':'以道养人，与天同修。';
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
export const pathIcon=(d:Disciple):IconName=>d.path==='剑修'?'sword':d.path==='儒修'?'book':'beast';
// These are the actual three saved attributes; vocation does not rename alchemy.
export const secondary=(_d:Disciple)=>'炼丹';
export class Page {
  items:Element[]=[];navY:number;
  constructor(readonly h:number,navTop=h-140){this.navY=navTop;this.image('disciple-scene-bg','discipleLandscape',0,0,W,h);}
  panel(id:string,x:number,y:number,w:number,h:number,fill:string,stroke?:string,radius=0,action?:string,gradient?:[string,string]){
    this.items.push({id,kind:'panel',x,y,w,h,fill,stroke,strokeWidth:stroke?1.5:0,radius,action,gradient});
  }
  text(id:string,value:string,x:number,y:number,w:number,h:number,size=23,color=ink,align:'left'|'center'='center'){
    this.items.push({id,kind:'text',x,y,w,h,text:value,size,color,align,font:/^(disciple-header-title|roster-name-|detail-name$|training-realm$|break-vertical-title$|success-glyph$)/.test(id)?'brush':undefined});
  }
  image(id:string,image:Element['image'],x:number,y:number,w:number,h:number,extra:Partial<Element>={}){
    this.items.push({id,kind:'image',image,x,y,w,h,fit:'cover',clip:true,...extra});
  }
  icon(id:string,name:IconName,x:number,y:number,w:number,h:number,color=jade){this.items.push({id,kind:'icon',icon:name,x,y,w,h,color});}
  diamond(id:string,x:number,y:number,s:number,color=gold){this.panel(id,x,y,s,s,'#FFFFFF00',color,0);const e=this.items[this.items.length-1];e.points=[.5,0,1,.5,.5,1,0,.5];}
  flower(id:string,x:number,y:number,s=16){
    for(let i=0;i<5;i++){const a=i*Math.PI*2/5;this.panel(id+'-petal-'+i,x+Math.cos(a)*s*.3-s*.23,y+Math.sin(a)*s*.3-s*.23,s*.46,s*.46,'#F9E9BFCC',undefined,s*.23);}
    this.panel(id+'-heart',x-2,y-2,4,4,'#BA924A',undefined,2);
  }
  rule(id:string,x:number,y:number,w:number){this.panel(id,x,y,w,1,'#C9B588');this.diamond(id+'-gem',x+w/2-5,y-5,11,'#B6945C');}
  corners(id:string,x:number,y:number,w:number,h:number){
    [[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]].forEach(([cx,cy,dx,dy],i)=>{
      this.panel(id+'-line-a-'+i,cx+(dx<0?-31:0),cy,31,2,gold);
      this.panel(id+'-line-b-'+i,cx,cy+(dy<0?-31:0),2,31,gold);
      this.panel(id+'-curl-'+i,cx+dx*11-7,cy+dy*11-7,14,14,'#FFFFFF00','#AC8849',7);
      this.diamond(id+'-jewel-'+i,cx+dx*21-5,cy+dy*8-5,10,'#D1B16A');
    });
  }
  heading(id:string,value:string,x:number,y:number,w:number){
    this.diamond(id+'-mark',x,y+10,17,'#B89B63');
    this.text(id,value,x+27,y,170,38,27,ink,'left');
    this.panel(id+'-line',x+207,y+22,Math.max(10,w-229),1,'#BCA97C');
    this.diamond(id+'-end',x+196,y+17,10,'#B89B63');
  }
  tag(id:string,value:string,x:number,y:number,w:number,h:number,theme:'paper'|'jade'|'gold'='paper',size=20){
    this.panel(id,x,y,w,h,theme==='jade'?jade:theme==='gold'?'#9D7240':'#F8F4E9',theme==='jade'||theme==='gold'?'#E3CC8B':'#C8B58D',0);
    const e=this.items[this.items.length-1];e.points=[0,.25,.07,0,.93,0,1,.25,1,.75,.93,1,.07,1,0,.75];
    this.text(id+'-label',value,x+3,y+1,w-6,h-2,size,theme==='paper'?ink:'#FFF0CF');
  }
  parchment(id:string,x:number,y:number,w:number,h:number){
    this.panel(id,x,y,w,h,'#FAF6EAF5','#BDA36F',12);this.items[this.items.length-1].skin='paper';
    // A faint mountain wash keeps the scroll related to the painted landscape.
    if(h>130)this.image(id+'-landscape','discipleLandscape',x+w*.62,y+8,w*.36,h-16,{crop:{x:.58,y:.68,w:.4,h:.25},opacity:.11});
    this.panel(id+'-inner',x+6,y+6,w-12,h-12,'#FFFFFF00','#D8C99E',2);
    this.corners(id+'-corner',x+7,y+7,w-14,h-14);
  }
  button(id:string,label:string,x:number,y:number,w:number,h:number,action:string,theme:'jade'|'gold'='jade',size=29){
    this.panel(id,x,y,w,h,theme==='jade'?jade:'#A57B43','#D6BC79',0,action,theme==='jade'?['#184D49','#2B6E61']:['#926632','#B78B48']);
    this.items[this.items.length-1].points=[.07,0,.93,0,1,.5,.93,1,.07,1,0,.5];
    this.items[this.items.length-1].strokeWidth=2.5;
    this.panel(id+'-line',x+5,y+5,w-10,h-10,'#FFFFFF00','#F2DFAB',0);
    this.items[this.items.length-1].points=[.07,0,.93,0,1,.5,.93,1,.07,1,0,.5];
    if(w>160){
      this.diamond(id+'-left',x+17,y+h/2-5,10,'#E3D09B');
      this.diamond(id+'-right',x+w-27,y+h/2-5,10,'#E3D09B');
      if(h>=73){this.flower(id+'-blossom',x+34,y+h-19,22);this.flower(id+'-bud',x+w-34,y+18,15);}
    }
    this.text(id+'-label',label,x+19,y+3,w-38,h-6,size,'#FFF2D5');
  }
  quality(id:string,value:Quality,x:number,y:number,w:number,h:number,vertical=false){
    const shade=value==='上品'?'#746382':value==='极品'?'#987138':value==='良品'?'#477B86':'#698277';
    this.panel(id,x,y,w,h,shade,'#DEC88B',0);
    this.items[this.items.length-1].points=vertical?[.5,0,1,.15,1,.84,.5,1,0,.84,0,.15]:[.08,0,.92,0,1,.2,1,.8,.92,1,.08,1,0,.8,0,.2];
    this.panel(id+'-inner',x+4,y+4,w-8,h-8,'#FFFFFF00','#F0E1B2A0',0);
    this.items[this.items.length-1].points=vertical?[.5,0,1,.15,1,.84,.5,1,0,.84,0,.15]:[.08,0,.92,0,1,.2,1,.8,.92,1,.08,1,0,.8,0,.2];
    this.text(id+'-label',vertical?value.split('').join('\n'):value,x+4,y+5,w-8,h-10,vertical?21:24,'#FFF2D7');
  }
  header(title:string,action:string){
    this.panel('disciple-header-plaque',0,0,424,75,'#173F3BDD','#BCA66C');
    this.items[this.items.length-1].points=[0,0,1,0,.96,.35,.86,.77,.72,1,0,1];
    this.panel('disciple-header-rule',0,70,365,2,'#BDA569');
    this.panel('disciple-header-back',18,4,83,63,'#FFFFFF00',undefined,0,action);
    this.text('disciple-header-arrow','❮',27,6,53,58,43,'#F4E2B5');
    this.diamond('disciple-header-back-gem',87,29,9,'#DAC78D');
    this.text('disciple-header-title',title,115,6,230,60,39,'#F9ECCE','left');
    this.diamond('disciple-header-decor',355,26,17,'#DAC78D');
  }
  nav(){
    this.panel('disciple-nav-bg',0,this.navY,W,this.h-this.navY,'#123735F4','#BCAA77');
    this.panel('disciple-nav-top-line',0,this.navY+2,W,1,'#D9BC7A');
    (['home','disciple','alchemy','exploration','dungeon'] as const).forEach((name,i)=>{
      const x=i*150,selected=name==='disciple';
      if(selected){this.panel('disciple-nav-selected-'+name,x+9,this.navY+2,132,100,'#37726966',gold,9);this.corners('disciple-nav-frame',x+14,this.navY+7,122,90);this.diamond('disciple-nav-glint',x+71,this.navY+95,9,'#EEDBA3');}
      this.panel('disciple-nav-hit-'+name,x,this.navY,150,108,'#FFFFFF00',undefined,0,'nav:'+name);
      this.icon('disciple-nav-icon-'+name,name,x+51,this.navY+(selected?9:15),48,48,selected?lightGold:'#8FAEAA');
      this.text('disciple-nav-label-'+name,['宗门','弟子','炼丹','探索','副本'][i],x,this.navY+64,150,32,23,selected?'#F8E6BC':'#A8BDB5');
    });
  }
  hero(d:Disciple,height:number,nameId='disciple-hero-name',artId='disciple-hero-art'){
    this.image(artId,portrait(d),0,62,W,height-62,{crop:{x:0,y:0,w:1,h:Math.min(.76,(height-62)/1125)}});
    this.panel('disciple-hero-wash',433,87,317,height-87,'#F7F5E328');
    const plaqueH=Math.min(278,height-203);
    this.panel('disciple-hero-name-plaque',49,114,65,plaqueH,jade,gold,0);
    this.items[this.items.length-1].points=[.5,0,1,.06,1,.93,.5,1,0,.93,0,.06];
    this.panel('disciple-hero-name-inset',54,124,55,plaqueH-22,'#FFFFFF00','#E3CB86',0);
    this.items[this.items.length-1].points=[.5,0,1,.04,1,.93,.5,1,0,.93,0,.04];
    this.diamond('disciple-hero-plaque-top',77,104,12,'#E6CC84');
    this.text(nameId,d.name.split('').join('\n'),56,134,51,plaqueH-107,Math.min(34,(plaqueH-109)/(d.name.length*1.5-.5)),'#FFEBC5');
    this.tag('disciple-hero-path',d.path.split('').join('\n'),62,114+plaqueH-82,39,65,'paper',20);
    this.panel('disciple-hero-tassel',80,114+plaqueH,3,44,'#D9BC78');
    this.diamond('disciple-hero-tassel-jewel',75,121+plaqueH,14,'#71A99A');
    for(let i=0;i<6;i++)this.panel('disciple-hero-silk-'+i,75+i*3,150+plaqueH,1,48-i%3*5,'#83B6AAA0');
  }
  bar(id:string,x:number,y:number,w:number,h:number,ratio:number){
    this.panel(id+'-track',x,y,w,h,'#D9DCCB','#B59C69',h/2);
    if(ratio>0)this.panel(id,x+2,y+2,Math.max(4,(w-4)*clamp(ratio)),h-4,'#2D9C89',undefined,(h-4)/2,undefined,['#51B39A','#187B70']);
  }
}
