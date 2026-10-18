import {startupView} from './StartupView';

const startedAt=Date.now()/1000;
/** Used by the pre-engine WeChat canvas and the browser preview. */
export function drawStartupCanvas(canvas:{width:number;height:number;getContext:(type:'2d')=>any},progress:number,error='',slow=false,showRetry=true,artwork?:any,time=Date.now()/1000-startedAt){
  const ctx=canvas.getContext('2d');
  const h=750*canvas.height/canvas.width;
  ctx.save();ctx.scale(canvas.width/750,canvas.width/750);
  for(const e of startupView(h,progress,error,slow,time,!!artwork)){
    if(!showRetry&&e.id.startsWith('startup-retry'))continue;
    ctx.save();ctx.globalAlpha=e.opacity??1;
    if(e.motion==='breath')ctx.globalAlpha*=.86+.14*Math.sin(Date.now()/1000*Math.PI);
    if(e.motion==='cloud')ctx.translate(Math.sin(Date.now()/1000*.12+e.x)*35,0);
    ctx.fillStyle=e.fill??e.color??'#D7BB7F';ctx.strokeStyle=e.stroke??'#D7BB7F';ctx.lineWidth=e.strokeWidth??1;
    if(e.gradient){const gradient=ctx.createLinearGradient(e.x,e.y,e.x,e.y+e.h);gradient.addColorStop(0,e.gradient[0]);gradient.addColorStop(1,e.gradient[1]);ctx.fillStyle=gradient;}
    if(e.kind==='image'&&artwork){
      ctx.drawImage(artwork,e.x,e.y,e.w,e.h);
    }else if(e.kind==='panel'){
      ctx.beginPath();
      if(e.points){ctx.moveTo(e.x+e.points[0]*e.w,e.y+e.points[1]*e.h);for(let i=2;i<e.points.length;i+=2)ctx.lineTo(e.x+e.points[i]*e.w,e.y+e.points[i+1]*e.h);ctx.closePath();}
      else if((e.radius??0)>=Math.min(e.w,e.h)/2&&e.w===e.h)ctx.arc(e.x+e.w/2,e.y+e.h/2,e.w/2,0,Math.PI*2);
      else if(e.radius){
        // Older WeChat 2D contexts do not expose roundRect.
        const r=Math.min(e.radius,e.w/2,e.h/2),x=e.x,y=e.y;
        ctx.moveTo(x+r,y);ctx.lineTo(x+e.w-r,y);ctx.quadraticCurveTo(x+e.w,y,x+e.w,y+r);
        ctx.lineTo(x+e.w,y+e.h-r);ctx.quadraticCurveTo(x+e.w,y+e.h,x+e.w-r,y+e.h);
        ctx.lineTo(x+r,y+e.h);ctx.quadraticCurveTo(x,y+e.h,x,y+e.h-r);
        ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
      }else ctx.rect(e.x,e.y,e.w,e.h);
      ctx.fill();if(e.stroke)ctx.stroke();
    }else if(e.kind==='text'){
      ctx.font=`${e.size}px "KaiTi","STKaiti","Songti SC",serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(e.text,e.x+e.w/2,e.y+e.h/2,e.w);
    }else if(e.kind==='icon'){
      ctx.save();ctx.translate(e.x,e.y);ctx.scale(e.w/48,e.h/48);ctx.strokeStyle='#D7BB7F';ctx.lineWidth=1.5;
      for(const line of [[4,22,24,10,44,22,4,22],[13,25,13,39,35,39,35,25],[24,26,24,39],[8,43,40,43],[24,10,24,4]]){ctx.beginPath();ctx.moveTo(line[0],line[1]);for(let i=2;i<line.length;i+=2)ctx.lineTo(line[i],line[i+1]);ctx.stroke();}ctx.restore();
    }
    ctx.restore();
  }
  ctx.restore();
}
