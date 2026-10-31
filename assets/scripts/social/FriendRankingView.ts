import {Element} from '../ui/HomeView';
import {formatCombatPower} from '../ui/CombatPowerBadge';
import {powerTextWidth} from '../ui/PowerFontData';
import {FriendRanking} from './FriendRanking';
import {SectRanking,sectRankingTitle} from './FriendRankingData';
import {FRIEND_RANKING_ART,friendArtCrop,friendBoardLayout} from './FriendRankingArt';

export function friendRankingView(board:FriendRanking,profile:SectRanking,height:number,top:number,bottom:number):Element[]{
 const e:Element[]=[],g=friendBoardLayout(height,top,bottom),{x,y,w,h,footerY,header,canvas,inner}=g;
 const panel=(id:string,px:number,py:number,pw:number,ph:number,fill:string,action?:string,stroke='#C2A464',radius=8)=>{
  const item:Element={id:'friends-'+id,kind:'panel',x:px,y:py,w:pw,h:ph,fill,stroke,radius,action,strokeWidth:1.7};e.push(item);return item;
 };
 const text=(id:string,value:string,px:number,py:number,pw:number,ph:number,size:number,color='#183F3D',align:'left'|'center'='center',font:Element['font']='roster')=>e.push({id:'friends-'+id,kind:'text',text:value,x:px,y:py,w:pw,h:ph,size,lineHeight:size*1.1,color,align,font});
 const art=(id:string,name:keyof typeof FRIEND_RANKING_ART,px:number,py:number,pw:number,ph:number,opacity=1)=>e.push({id:'friends-'+id,kind:'image',image:'friendRankingAtlas',x:px,y:py,w:pw,h:ph,crop:friendArtCrop(name),fit:'stretch',opacity});
 const framed=(id:string,px:number,py:number,pw:number,ph:number,edge=35,center=true)=>{
  const c=friendArtCrop('row'),sx=[0,.13,.87,1],sy=[0,.26,.74,1],dx=[0,edge,pw-edge,pw],dy=[0,Math.min(edge,ph/3),ph-Math.min(edge,ph/3),ph];
  for(let row=0;row<3;row++)for(let col=0;col<3;col++)if(center||row!==1||col!==1)e.push({id:`friends-${id}-${row}-${col}`,kind:'image',image:'friendRankingAtlas',x:px+dx[col],y:py+dy[row],w:dx[col+1]-dx[col],h:dy[row+1]-dy[row],fit:'stretch',crop:{x:c.x+sx[col]*c.w,y:c.y+sy[row]*c.h,w:(sx[col+1]-sx[col])*c.w,h:(sy[row+1]-sy[row])*c.h}});
 };
 const jewel=(id:string,cx:number,cy:number,size:number)=>{const item=panel(id,cx-size/2,cy-size/2,size,size,'#367C78',undefined,'#E8CC7F',0);item.points=[.5,0,1,.5,.5,1,0,.5];};
 e.push({id:'friends-background',kind:'image',image:'sect',x:0,y:0,w:750,h:height,fit:'cover'});
 panel('scrim',0,0,750,height,'#082A3B9C','blocked','#00000000',0);
 panel('paper',x,y,w,h,'#FBF8EB','blocked','#DCC88E',20);
 e.push({id:'friends-inner-landscape',kind:'image',image:'sect',x:x+9,y:y+91,w:w-18,h:h-100,fit:'cover',opacity:.88,clip:true});
 panel('paper-wash',x+8,y+92,w-16,h-100,'#FCF9EB00',undefined,'#00000000',0).gradient=['#FCF9EB77','#FCF9EBEF'];
 framed('outer-frame',x,y,w,h,37,false);
 panel('outer-jade-line',x+5,y+5,w-10,h-10,'#FFFFFF00',undefined,'#417D75',16).strokeWidth=1;
 art('header','header',header.x,header.y,header.w,header.h);
 text('title','微信好友榜',151,header.y+54,448,83,72,'#174B4A','center','brush');
 const closeY=Math.max(top+4,header.y+67),close=panel('close',654,closeY,69,69,'#154D54','friends:close','#E6C675',0);
 close.points=[.5,0,.87,.15,1,.5,.87,.85,.5,1,.13,.85,0,.5,.13,.15];close.strokeWidth=2.8;
 text('close-label','×',654,closeY-2,69,69,49,'#FFF0C7');
 text('subtitle','与同玩好友一较宗门实力',136,y+66,478,39,27,'#334E40');
 for(const [i,left]of [73,624].entries()){panel('subtitle-rule-'+i,left,y+87,53,1,'#A49364',undefined,'#00000000',0);jewel('subtitle-jewel-'+i,i?619:131,y+87,7);}
 framed('self-background',canvas.x,canvas.y+5,canvas.w,inner.selfH*inner.scale-6,25);
 if(board.available)e.push({id:'friends-canvas',kind:'panel',x:canvas.x,y:canvas.y,w:canvas.w,h:canvas.h,fill:'#FFFFFF00',openData:true});
 else{
  const s=inner.scale;panel('self-avatar-placeholder',canvas.x+21*s,canvas.y+14*s,118*s,118*s,'#DCE5D9',undefined,'#B69A61',70);
  e.push({id:'friends-self-avatar-icon',kind:'icon',icon:'disciple',x:canvas.x+52*s,y:canvas.y+45*s,w:56*s,h:56*s,color:'#7B9686'});
  const bodyY=canvas.y+inner.selfH*s,bodyH=canvas.h-inner.selfH*s;
  text('offline-title','前往微信查看好友榜',x+70,bodyY+bodyH*.35,w-140,50,32);
  text('offline-body','微信小游戏中可查看好友头像、\n宗门境界与宗门总战力',x+65,bodyY+bodyH*.35+62,w-130,94,25,'#61715D');
 }
 const s=inner.scale,infoX=canvas.x+158*s;
 text('self-label','我的宗门',infoX,canvas.y+18*s,220*s,35*s,26*s,'#294B41','left');
 const realmTitle=sectRankingTitle(profile.realm);
 text('self-realm',realmTitle,infoX,canvas.y+58*s,248*s,57*s,(realmTitle.length>4?36:44)*s,'#183F3D','left','brush');
 text('self-power-caption','宗门总战力',canvas.x+416*s,canvas.y+16*s,258*s,35*s,26*s,'#294B41');
 e.push({id:'friends-self-flame',kind:'image',image:'powerFlame',x:canvas.x+358*s,y:canvas.y+44*s,w:350*s,h:88*s,fit:'stretch',crop:{x:0,y:.12,w:1,h:.76}});
 const powerCopy=formatCombatPower(profile.power),powerSize=Math.min(44,244/Math.max(1,powerTextWidth(powerCopy,1)));
 text('self-power',powerCopy,canvas.x+424*s,canvas.y+62*s,247*s,53*s,powerSize*s,'#FFFFFF','center','power');
 const button=(id:string,label:string,bx:number,bw:number,gold=false)=>{
  framed(id+'-border',bx,footerY,bw,83,24);
  const face=panel(id,bx+11,footerY+11,bw-22,61,gold?'#E2BC58':'#145C61',board.available?'friends:'+id:'blocked',gold?'#E9D18D':'#E5CA7B',7);
  face.gradient=gold?['#FFF0B7','#CAA04A']:['#257D7B','#0A3D4D'];face.strokeWidth=2;
  text(id+'-label',label,bx+16,footerY+15,bw-32,53,29,gold?'#5B3D11':'#FFF1CB','center','brush');
 };
 button('prev','‹ 上一页',x+33,205);button('refresh','刷新榜单',x+251,220,true);button('next','下一页 ›',x+484,205);
 const status=board.status==='syncing'?'正在同步宗门实力…':board.status==='error'?'同步未完成，点击刷新重试':board.available?'按宗门总战力排序 · 展示最近同步的数据':'微信好友榜仅在微信小游戏中开放';
 text('status',status,x+25,footerY+94,w-50,33,21,'#66715B');
 return e;
}
