import type {Element} from './HomeView';

/** Progress measures completed required resources, never elapsed download time. */
export class StartupProgress {
  value=.35;
  elapsed=0;
  completeFor=0;
  done=false;
  tick(dt:number, fraction:number, ready:boolean, failed:boolean){
    this.elapsed+=Math.min(dt,.1);
    const target=ready&&!failed?1:.35+.64*Math.max(0,Math.min(1,fraction));
    this.value=Math.max(this.value,Math.min(target,this.value+Math.min(dt,.1)*.8));
    if(ready&&!failed&&this.value>=1)this.completeFor+=Math.min(dt,.1);else this.completeFor=0;
    this.done=this.completeFor>=.18&&this.elapsed>=.65;
  }
}

/** No downloaded textures or fonts: the opening remains intact on a cold/offline start. */
export function startupView(h:number,progress:number,error='',slow=false,time=Date.now()/1000):Element[]{
  progress=Math.max(0,Math.min(1,progress));
  const p=Math.floor(progress*100),y=h*.73,cx=375,cy=h*.46;
  const items:Element[]=[
    {id:'startup-bg',kind:'panel',x:0,y:0,w:750,h,fill:'#142F35',radius:0},
    {id:'startup-far',kind:'panel',x:-35,y:h*.42,w:820,h:h*.38,fill:'#25474A',radius:0,points:[0,.65,.16,.24,.27,.46,.43,0,.57,.4,.73,.12,.88,.46,1,.25,1,1,0,1]},
    {id:'startup-mid',kind:'panel',x:-30,y:h*.51,w:810,h:h*.33,fill:'#1D3E43',radius:0,points:[0,.3,.14,.5,.3,.06,.46,.53,.62,.2,.76,.58,.91,.18,1,.48,1,1,0,1]},
    {id:'startup-near',kind:'panel',x:0,y:h*.62,w:750,h:h*.38,fill:'#142F35',radius:0,points:[0,.18,.2,0,.42,.24,.68,.07,1,.25,1,1,0,1]},
    {id:'startup-mist-left',kind:'panel',x:-80,y:h*.55,w:470,h:65,fill:'#B5C8B810',motion:'cloud',points:[0,.8,.18,.55,.38,.6,.61,.24,.79,.45,1,.66,.68,.6,.35,.85]},
    {id:'startup-mist-right',kind:'panel',x:430,y:h*.62,w:420,h:52,fill:'#B5C8B812',motion:'cloud',points:[0,.8,.18,.55,.38,.6,.61,.24,.79,.45,1,.66,.68,.6,.35,.85]},
    {id:'startup-title',kind:'text',x:50,y:h*.17,w:650,h:92,text:'万 道 归 宗 录',font:'serif',size:54,color:'#F1E5C7',align:'center'},
    {id:'startup-subtitle',kind:'text',x:70,y:h*.17+95,w:610,h:48,text:'聚 天 地 灵 气 · 启 万 道 仙 途',font:'serif',size:21,color:'#B8C6BC',align:'center'},
    {id:'startup-track',kind:'panel',x:150,y,w:450,h:5,fill:'#365056',radius:2},
    {id:'startup-progress',kind:'panel',x:150,y,w:Math.max(2,450*progress),h:5,fill:'#D7BB7F',radius:2},
    {id:'startup-state',kind:'text',x:65,y:y+24,w:620,h:48,text:error||(p===100?'山门已启 · 即刻入宗':slow?'云路稍远，请稍候…':p<65?'聚拢云海 · 寻访山门':'展开画卷 · 恭候归来'),size:23,color:error?'#F1C0A6':'#D7DDCD',align:'center'},
    {id:'startup-percent',kind:'text',x:275,y:y+73,w:200,h:36,text:error?'':p+'%',size:20,color:'#A6B8B0',align:'center'},
    {id:'startup-footer',kind:'text',x:80,y:h-94,w:590,h:36,text:'云海深处，静候仙缘',font:'serif',size:19,color:'#809E98',align:'center'},
  ];
  // Insert behind the progress UI; all shapes are available before any asset download.
  const aura:Element[]=[
    {id:'startup-moon',kind:'panel',x:cx-185,y:cy-185,w:370,h:370,radius:185,fill:'#6CE4CC',opacity:.035},
    {id:'startup-halo',kind:'panel',x:cx-77,y:cy-77,w:154,h:154,radius:77,fill:'#153F42',stroke:'#CFDDA0',strokeWidth:1,opacity:.8},
  ];
  const diamond=[.5,0,1,.5,.5,1,0,.5];
  for(let i=0;i<2;i++)aura.push({id:'startup-seal-'+i,kind:'panel',x:cx-113,y:cy-113,w:226,h:226,fill:'#FFFFFF00',stroke:i?'#82CDBD':'#D9C991',strokeWidth:1,points:i?[.15,.15,.85,.15,.85,.85,.15,.85]:diamond,opacity:.28+.1*Math.sin(time+i)});
  for(let i=0;i<5;i++){
    const r=66+i*20;
    aura.push({id:'startup-aura-'+i,kind:'panel',x:cx-r,y:cy-r,w:r*2,h:r*2,radius:r,fill:'#6CE4CC',opacity:(.015+.006*Math.sin(time*2-i*.6)),stroke:'#81CFC5',strokeWidth:.6});
  }
  for(const [i,r] of [100,135,164].entries())aura.push({id:'startup-ring-'+i,kind:'panel',x:cx-r,y:cy-r,w:r*2,h:r*2,radius:r,fill:'#FFFFFF00',stroke:i===1?'#D6BD7C':'#72AFA4',strokeWidth:i===1?1.6:1,opacity:.55});
  // Counter-rotating constellations and comet tails keep animating at stalled progress.
  for(let ring=0;ring<2;ring++)for(let i=0;i<32;i++){
    const a=i*Math.PI/16+time*(ring?-.32:.24),r=ring?164:135;
    const size=i%8===0?7:3,alpha=.22+.7*Math.pow((i%8)/7,2);
    aura.push({id:'startup-orbit-'+ring+'-'+i,kind:'panel',x:cx+Math.cos(a)*r-size/2,y:cy+Math.sin(a)*r-size/2,w:size,h:size,radius:size/2,fill:ring?'#A4F1DD':'#F6DA91',opacity:alpha});
  }
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5-Math.PI/2+Math.sin(time*.4)*.08,r=100;
    aura.push({id:'startup-rune-'+i,kind:'text',x:cx+Math.cos(a)*r-20,y:cy+Math.sin(a)*r-20,w:40,h:40,text:['金','木','水','火','土'][i],font:'serif',size:22,color:'#E9D6A0',align:'center',opacity:.72+.2*Math.sin(time*2+i)});
  }
  aura.push({id:'startup-core',kind:'text',x:cx-60,y:cy-58,w:120,h:116,text:'道',font:'serif',size:76,color:'#FFF0BB',align:'center',opacity:.85+.15*Math.sin(time*2)});
  for(let i=0;i<18;i++){
    const phase=(time*.1+i/18)%1,x=150+(i*137%450)+Math.sin(time*.6+i)*18,z=cy+240-phase*420;
    aura.push({id:'startup-dust-'+i,kind:'panel',x,y:z,w:3,h:3,radius:1.5,fill:i%2?'#B2EFDC':'#F8DEA0',opacity:Math.sin(phase*Math.PI)*.65});
  }
  aura.push({id:'startup-orbit-caption',kind:'text',x:100,y:cy+195,w:550,h:40,text:error?'仙途暂歇 · 静候重连':'灵 气 汇 聚 · 山 门 将 启',size:19,color:'#ABCABF',align:'center'});
  items.splice(items.findIndex(e=>e.id==='startup-track'),0,...aura);
  if(!error){
    const tip=150+450*progress;
    items.push({id:'startup-progress-glow',kind:'panel',x:tip-8,y:y-6,w:16,h:16,radius:8,fill:'#E8D39B',opacity:.25+.15*Math.sin(time*4)},
      {id:'startup-progress-tip',kind:'panel',x:tip-3,y:y-1,w:6,h:7,radius:3,fill:'#FFF2C5',opacity:.95});
  }
  if(error)items.push({id:'startup-retry',kind:'panel',x:255,y:y+88,w:240,h:66,fill:'#2B514F',stroke:'#B79F70',radius:8,action:'page:retry'},{id:'startup-retry-label',kind:'text',x:255,y:y+88,w:240,h:66,text:'重新连接',size:25,color:'#F1E5C7',align:'center'});
  return items;
}
