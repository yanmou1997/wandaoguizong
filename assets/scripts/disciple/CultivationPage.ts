import {Element} from '../ui/HomeView';
import {Disciple} from './DiscipleData';
import {Page,portrait,ink,jade,gold} from './DiscipleTheme';

/** 750 × 1334 reference composition, rendered as individual live controls. */
export class CultivationPage extends Page {
  constructor(){super(1334,1334);}
  ceremonyScene(id='ceremony-scene'){
    this.items.length=0;
    this.image(id,'breakthroughCeremony',0,0,750,1334,{fit:'cover'});
  }
  header(title:string,action:string){
    this.image('disciple-header-plaque','rosterHeader',0,0,424,118,{fit:'stretch'});
    this.panel('disciple-header-back',18,20,83,63,'#FFFFFF00',undefined,0,action);
    this.text('disciple-header-title',title,112,24,247,57,43,'#F9ECCE');
  }
  scene(d:Disciple){this.image('detail-art',portrait(d),0,72,750,792,{crop:{x:0,y:0,w:1,h:.75}});}
  paper(id:string,x:number,y:number,w:number,h:number){
    this.parchment(id,x,y,w,h);
    this.items=this.items.filter(e=>!e.id.startsWith(id+'-corner')&&e.id!==id+'-inner');
    this.frame(id,x,y,w,h);
  }
  frame(id:string,x:number,y:number,w:number,h:number){
    // Fixed-size corners prevent the roster ornaments from stretching into text.
    const corner=Math.min(39,w*.22,h*.28),edge=7;
    this.image(id+'-frame-top','rosterFrame',x+corner,y,w-2*corner,edge,{fit:'stretch',crop:{x:.48,y:0,w:.25,h:.05}});
    this.image(id+'-frame-bottom','rosterFrame',x+corner,y+h-edge,w-2*corner,edge,{fit:'stretch',crop:{x:.48,y:.95,w:.25,h:.05}});
    this.image(id+'-frame-left','rosterFrame',x,y+corner,edge,h-2*corner,{fit:'stretch',crop:{x:0,y:.4,w:.025,h:.2}});
    this.image(id+'-frame-right','rosterFrame',x+w-edge,y+corner,edge,h-2*corner,{fit:'stretch',crop:{x:.975,y:.4,w:.025,h:.2}});
    for(const [i,cx,cy] of [[0,0,0],[1,1,0],[2,0,1],[3,1,1]])this.image(id+'-frame-corner-'+i,'rosterFrame',x+cx*(w-corner),y+cy*(h-corner),corner,corner,{fit:'stretch',crop:{x:cx*.9,y:cy*.68,w:.1,h:.32}});
  }
  bar(id:string,x:number,y:number,w:number,h:number,ratio:number){
    super.bar(id,x,y,w,h,ratio);
    this.items.find(e=>e.id===id+'-track')!.fill='#294546';
    if(ratio>0)this.panel(id+'-glint',x+5,y+3,Math.max(1,(w-10)*Math.min(1,ratio)),2,'#C9F6CCB3',undefined,1);
  }
  button(id:string,label:string,x:number,y:number,w:number,h:number,action:string,theme:'jade'|'gold'='jade',size=32){
    this.image(id,theme==='jade'?'rosterJade':'rosterRecruit',x,y,w,h,{fit:'stretch',action,crop:theme==='jade'?{x:0,y:.1,w:1,h:.8}:{x:0,y:.12,w:1,h:.76}});
    const inset=theme==='gold'?w*.25:30;
    this.text(id+'-label',label,x+inset,y+9,w-inset-30,h-18,size,'#FFF2D5');
    this.items[this.items.length-1].font='brush';
  }
  /** Existing alpha artwork supplies carved edges; live text stays unobscured. */
  seal(id:string,cx:number,cy:number,size:number,pale=false){
    this.image(id+'-art','rosterTalent',cx-size/2,cy-size/2,size,size,{fit:'contain'});
    const r=size*.29;
    this.panel(id+'-face',cx-r,cy-r,r*2,r*2,pale?'#F8F1D9':'#174A43','#DCC582',r);
    this.panel(id+'-bevel',cx-r+5,cy-r+5,r*2-10,r*2-10,'#FFFFFF00',pale?'#BCA065':'#698C6C',r-5);
  }
  finishContent(height:number,contentBottom:number,topInset=0):Element[]{
    const offset=Math.max(0,topInset-90),scale=Math.min(1,(contentBottom-offset)/1194);
    const extra=Math.max(0,contentBottom-offset-1194);
    for(const e of this.items){
      if(e.id==='disciple-scene-bg'){e.h=height;continue;}
      if(e.kind==='text'&&/^(training-name|training-progress-title|training-resource-title|break-name-plaque-label|break-current-label|break-target-label)$/.test(e.id))e.font='brush';
      if(e.id==='detail-art'){e.h+=e.y;e.y=0;}
      // Expand the scenic interval on tall phones; never stretch faces or circles.
      const portraitBlend=e.id==='break-hero-art'||e.id.startsWith('break-portrait-mist-');
      e.x=375+(e.x-375)*scale;e.y=offset+e.y*scale+(e.y>=600&&!portraitBlend?extra:0);
      e.w*=scale;e.h*=scale;
      if(e.id==='detail-art')e.h+=extra;
      if(e.id==='break-hero-art')e.y+=extra*.45;
      else if(portraitBlend)e.y+=extra;
      if(e.fadeBottom)e.fadeBottom*=scale;
      if(e.size)e.size*=scale;if(e.lineHeight)e.lineHeight*=scale;
      if(e.radius)e.radius*=scale;if(e.strokeWidth)e.strokeWidth*=scale;
      if(e.kind==='text'&&!e.font)e.font='roster';
    }
    for(const e of this.items)if(e.kind==='text'){e.font??='roster';e.lineHeight??=(e.size??23)*1.15;}
    return this.items;
  }
  section(id:string,label:string,x:number,y:number,w:number){
    this.rule(id+'-rule',x,y+19,w);
    this.panel(id+'-wash',x+w/2-83,y,166,38,'#F9F5E9');
    this.text(id,label,x+w/2-83,y,166,38,25,ink);
  }
  resources(stones:number|string='—',pills:number|string='—'){
    [String(stones),String(pills)].forEach((value,i)=>{
      const x=400+i*176;
      this.panel('page-resource-'+i,x,20,i?159:169,38,'#183B3CEB','#768D82',19,i?'training:alchemy':'training:resources');
      this.image('page-resource-art-'+i,'alchemyItems',x+7,20,31,38,{crop:{x:i?.5:0,y:i?.2:0,w:.25,h:.2},fit:'contain'});
      this.text('page-resource-value-'+i,(i?'聚气丹 ':'灵石 ')+value,x+39,22,i?97:112,34,18,'#F5F0DC','left');
      this.text('page-resource-plus-'+i,'+',x+(i?135:146),22,22,34,23,'#F5DEA0');
    });
  }
  finish(height:number,bottomInset=32):Element[]{
    const scale=(height-Math.max(0,bottomInset-28*height/1334))/1334;
    for(const e of this.items){e.y*=scale;e.h*=scale;if(e.size)e.size*=Math.min(1,scale);if(e.lineHeight)e.lineHeight*=Math.min(1,scale);if(e.kind==='text'&&!e.font)e.font='roster';}
    this.items[0].h=height;
    return this.items;
  }
  finishCeremony(height:number,topInset=0,contentBottom=height-32):Element[]{
    const offset=Math.max(0,topInset-90),scale=Math.min(1,(contentBottom-offset)/1240),extra=Math.max(0,contentBottom-offset-1240);
    for(const e of this.items){
      if(e.id==='ceremony-scene'||e.id==='break-scene-art'||e.id==='success-hero-art'||e.id==='success-light-wash'||e.id==='break-failure-wash'){e.h=height;continue;}
      e.x=375+(e.x-375)*scale;e.y=offset+e.y*scale+(e.y>=780?extra:0);e.w*=scale;e.h*=scale;
      if(e.size)e.size*=scale;if(e.lineHeight)e.lineHeight*=scale;
      if(e.radius)e.radius*=scale;if(e.strokeWidth)e.strokeWidth*=scale;
      if(e.kind==='text'){e.font??='roster';e.lineHeight??=(e.size??23)*1.15;}
    }
    return this.items;
  }
}
