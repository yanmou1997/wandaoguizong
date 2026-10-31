import {FRIEND_RANKING_CHANNEL,FRIEND_RANKING_KEY,FriendRankingEntry,readFriendRanking,sectRankingTitle} from '../../assets/scripts/social/FriendRankingData';
import {FRIEND_RANKING_ART,FRIENDS_PAGE_SIZE,friendCanvasLayout} from '../../assets/scripts/social/FriendRankingArt';
import {formatCombatPower} from '../../assets/scripts/ui/CombatPowerBadge';

interface CanvasSurface {width:number;height:number;getContext(type:'2d'):CanvasRenderingContext2D}
interface OpenDataPlatform {
 getSharedCanvas():CanvasSurface;
 onMessage(callback:(message:Record<string,unknown>)=>void):void;
 getFriendCloudStorage(options:{keyList:string[];success:(res:{data:unknown})=>void;fail:()=>void}):void;
 getUserInfo?(options:{openIdList:string[];withCredentials:boolean;lang:string;success:(res:{data?:{avatarUrl?:string}[];userInfo?:{avatarUrl?:string}})=>void;fail:()=>void}):void;
 createImage?():HTMLImageElement;
}
declare const QINGYUN_RANKING_ATLAS:string;
declare const QINGYUN_RANKING_FLAME:string;
const atlasSource=typeof QINGYUN_RANKING_ATLAS==='string'?QINGYUN_RANKING_ATLAS:'/assets/gameplay-art/home/ui/friend-ranking-atlas-v1.png';
const flameSource=typeof QINGYUN_RANKING_FLAME==='string'?QINGYUN_RANKING_FLAME:'/assets/gameplay-art/home/ui/power-flame-b.png';
type Picture={image:HTMLImageElement;ready:boolean;failed:boolean};

/** Friend identities and WeChat avatars are fetched and painted exclusively inside the open data context. */
export function startFriendRanking(platform:OpenDataPlatform,canvas=platform.getSharedCanvas()){
 const ctx=canvas.getContext('2d'),pictures=new Map<string,Picture>();
 let entries:FriendRankingEntry[]=[],visible=false,page=0,state:'loading'|'ready'|'error'='loading',request=0,selfAvatar='',selfRequest=0;
 const pages=()=>Math.max(1,Math.ceil(entries.length/FRIENDS_PAGE_SIZE));
 const avatarUrl=(url:unknown)=>typeof url==='string'&&/^https?:\/\//.test(url)?url.replace(/^http:/,'https:'):'';
 function picture(url:string){return pictures.get(url)?.ready?pictures.get(url)!.image:undefined;}
 function loadPicture(url:string){
  if(!url||pictures.has(url)||!platform.createImage)return;
  try{
   const image=platform.createImage(),entry:Picture={image,ready:false,failed:false};pictures.set(url,entry);
   image.onload=()=>{entry.ready=image.width>0&&image.height>0;draw();};image.onerror=()=>{entry.failed=true;draw();};image.src=url;
  }catch{/* A missing avatar uses a neutral silhouette; game portraits are never substituted. */}
 }
 function text(value:string,x:number,y:number,size=25,color='#254B43',align:CanvasTextAlign='left',max=720,family='KaiTi, STKaiti, serif'){
  ctx.font=size+'px '+family;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';
  let copy=value;while(copy&&ctx.measureText(copy+(copy===value?'':'…')).width>max)copy=Array.from(copy).slice(0,-1).join('');
  ctx.fillText(copy+(copy===value?'':'…'),x,y,max);
 }
 function art(name:keyof typeof FRIEND_RANKING_ART,x:number,y:number,w:number,h:number){
  const image=picture(atlasSource),r=FRIEND_RANKING_ART[name];if(!image)return false;
  ctx.drawImage(image,r.x,r.y,r.w,r.h,x,y,w,h);return true;
 }
 function plate(x:number,y:number,w:number,h:number){
  const image=picture(atlasSource),r=FRIEND_RANKING_ART.row;
  if(!image){ctx.fillStyle='#FFF6DF';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#C1A164';ctx.strokeRect(x,y,w,h);return;}
  const sx=[0,.13,.87,1],sy=[0,.26,.74,1],edge=Math.min(24,h/3),dx=[0,edge,w-edge,w],dy=[0,edge,h-edge,h];
  for(let row=0;row<3;row++)for(let col=0;col<3;col++)ctx.drawImage(image,r.x+sx[col]*r.w,r.y+sy[row]*r.h,(sx[col+1]-sx[col])*r.w,(sy[row+1]-sy[row])*r.h,x+dx[col],y+dy[row],dx[col+1]-dx[col],dy[row+1]-dy[row]);
 }
 function portrait(url:string,cx:number,cy:number,r:number){
  const image=picture(avatarUrl(url));ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.clip();
  if(image){const side=Math.min(image.width,image.height);ctx.drawImage(image,(image.width-side)/2,(image.height-side)/2,side,side,cx-r,cy-r,r*2,r*2);}
  else{
   ctx.fillStyle='#D7E4DD';ctx.fillRect(cx-r,cy-r,r*2,r*2);ctx.fillStyle='#9BB6AC';ctx.beginPath();ctx.arc(cx,cy-r*.2,r*.27,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.ellipse(cx,cy+r*.57,r*.62,r*.49,0,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();ctx.strokeStyle='#D5BA78';ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,r+2,0,Math.PI*2);ctx.stroke();
 }
 function power(value:number,x:number,y:number,w:number,size:number,champion=false){
  const label=formatCombatPower(value);ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='italic bold '+size+'px Georgia, serif';
  if(champion){const flame=picture(flameSource);if(flame)ctx.drawImage(flame,0,flame.height*.12,flame.width,flame.height*.76,x-w*.06,y-size*.66,w*1.12,size*1.65);ctx.strokeStyle='#852205';ctx.lineWidth=4;ctx.strokeText(label,x+w/2,y,w-12);const fill=ctx.createLinearGradient(0,y-size/2,0,y+size/2);fill.addColorStop(0,'#FFFCD1');fill.addColorStop(.55,'#FFEBA8');fill.addColorStop(1,'#E5AF3A');ctx.fillStyle=fill;}
  else{plate(x,y-size*.68,w,size*1.32);ctx.fillStyle='#813115';}
  ctx.fillText(label,x+w/2,y,w-12);ctx.restore();
 }
 function badge(rank:number,cx:number,cy:number,r:number){
  const fill=ctx.createLinearGradient(0,cy-r,0,cy+r);fill.addColorStop(0,rank===1?'#E6B740':rank===2?'#83B2C5':'#D08B4B');fill.addColorStop(1,rank===1?'#9B5B14':rank===2?'#284D70':'#8C4F2C');
  ctx.fillStyle=fill;ctx.strokeStyle='#F1D596';ctx.lineWidth=2.3;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();ctx.stroke();text(String(rank),cx,cy+1,r*1.7,'#FFF4C8','center',r*2,'Georgia, serif');
 }
 function podium(entry:FriendRankingEntry,rank:number,cx:number,top:number,areaH:number,compact:boolean){
  const first=rank===1,frameW=first?Math.min(268,areaH*.49):Math.min(228,areaH*.445),frameH=frameW*1.03,frameY=top+(first?7:areaH*.16);
  const nameY=frameY+frameH-6,realmY=nameY+39,powerY=realmY+36,base=top+areaH-2,pedestalY=powerY+12;
  art('podium',cx-frameW*.57,pedestalY,frameW*1.14,Math.max(50,base-pedestalY));
  const centerY=frameY+frameH*.55;portrait(entry.avatarUrl,cx,centerY,frameW*.31);
  if(!art(first?'gold':rank===2?'silver':'bronze',cx-frameW/2,frameY,frameW,frameH)){ctx.strokeStyle=first?'#DBB345':rank===2?'#8DA9C0':'#BC874D';ctx.lineWidth=6;ctx.beginPath();ctx.arc(cx,centerY,frameW*.36,0,Math.PI*2);ctx.stroke();}
  badge(rank,cx,nameY-3,compact?21:25);
  plate(cx-frameW*.52,nameY+15,frameW*1.04,39);text(entry.nickname,cx,nameY+34,compact?24:27,'#153F3E','center',frameW*.85);
  ctx.fillStyle='#255D5B';ctx.strokeStyle='#DDC88C';ctx.lineWidth=1.6;ctx.fillRect(cx-frameW*.45,realmY+16,frameW*.9,31);ctx.strokeRect(cx-frameW*.45,realmY+16,frameW*.9,31);text(sectRankingTitle(entry.realm),cx,realmY+32,compact?22:24,'#FFF4D6','center',frameW*.83);
  const powerW=first?Math.min(238,frameW*1.12):frameW*1.12;
  power(entry.power,cx-powerW/2,powerY+40,powerW,first?(compact?39:47):(compact?35:42),first);
 }
 function row(entry:FriendRankingEntry,rank:number,y:number,h:number){
  plate(10,y,700,h);const cy=y+h/2;
  ctx.fillStyle='#D4E2D5';ctx.beginPath();ctx.arc(55,cy,28,0,Math.PI*2);ctx.fill();text(String(rank),55,cy,36,'#20453D','center',50,'Georgia, serif');
  portrait(entry.avatarUrl,151,cy,h*.40);ctx.strokeStyle='#B68E48';ctx.lineWidth=3;ctx.beginPath();ctx.arc(151,cy,h*.42,0,Math.PI*2);ctx.stroke();
  text(entry.nickname,217,cy-17,30,'#174540','left',238);text(sectRankingTitle(entry.realm),217,cy+22,25,'#5B705B','left',235);
  power(entry.power,472,cy+1,218,38);
 }
 function draw(){
  if(!visible)return;
  ctx.clearRect(0,0,canvas.width,canvas.height);const g=friendCanvasLayout(canvas.width,canvas.height);ctx.save();ctx.scale(g.scale,g.scale);
  const ownY=g.selfH/2+1;portrait(selfAvatar,80,ownY,49);art('gold',2,ownY-88,154,164);
  if(state!=='ready'||!entries.length){
   const cy=g.selfH+(g.height-g.selfH)*.44;
   text(state==='loading'?'正在查阅好友榜…':state==='error'?'好友榜暂时未能载入':'还没有同玩好友上榜',360,cy,31,'#365F52','center');
   if(state!=='loading')text(state==='error'?'请检查微信授权与网络后刷新':'邀好友开启宗门，再来切磋实力',360,cy+48,25,'#66775C','center');
  }else{
   page=Math.max(0,Math.min(page,pages()-1));const current=entries.slice(page*FRIENDS_PAGE_SIZE,(page+1)*FRIENDS_PAGE_SIZE);
   if(page===0){
    for(const [index,cx]of [[1,129],[2,591],[0,360]])if(current[index])podium(current[index],index+1,cx,g.podiumTop,g.podiumH,g.compact);
    if(current[3])row(current[3],4,g.row1Y,g.rowH);if(current[4])row(current[4],5,g.row2Y,g.rowH);
   }else{
    const gap=9,available=g.height-g.selfH-70,rh=Math.min(128,(available-gap*4)/5),start=g.selfH+18;
    current.forEach((entry,i)=>row(entry,page*FRIENDS_PAGE_SIZE+i+1,start+i*(rh+gap),rh));
   }
   text(`第 ${page+1} / ${pages()} 页 · 共 ${entries.length} 位道友`,360,g.pageY,24,'#566547','center');
  }
  ctx.restore();
 }
 function loadVisiblePictures(){
  loadPicture(atlasSource);loadPicture(flameSource);loadPicture(avatarUrl(selfAvatar));
  const current=entries.slice(page*FRIENDS_PAGE_SIZE,(page+1)*FRIENDS_PAGE_SIZE);current.forEach(entry=>loadPicture(avatarUrl(entry.avatarUrl)));
  if(pictures.size>70){const keep=new Set([atlasSource,flameSource,avatarUrl(selfAvatar),...current.map(e=>avatarUrl(e.avatarUrl))]);for(const url of pictures.keys())if(!keep.has(url))pictures.delete(url);}
 }
 function loadSelfAvatar(){
  if(!platform.getUserInfo)return;const id=++selfRequest;
  try{platform.getUserInfo({openIdList:['self'],withCredentials:false,lang:'zh_CN',success:res=>{if(id!==selfRequest||!visible)return;selfAvatar=avatarUrl(res.data?.[0]?.avatarUrl??res.userInfo?.avatarUrl);loadVisiblePictures();draw();},fail:()=>{}});}catch{/* No extra authorization dialog is needed to keep the board usable. */}
 }
 function refresh(){
  const id=++request;state='loading';for(const [url,pic]of pictures)if(pic.failed)pictures.delete(url);loadSelfAvatar();loadVisiblePictures();draw();
  try{platform.getFriendCloudStorage({keyList:[FRIEND_RANKING_KEY],success:res=>{if(id!==request||!visible)return;entries=readFriendRanking(res.data);page=Math.min(page,pages()-1);state='ready';loadVisiblePictures();draw();},fail:()=>{if(id!==request||!visible)return;state='error';draw();}});}catch{if(id===request){state='error';draw();}}
 }
 platform.onMessage(message=>{
  if(message?.channel!==FRIEND_RANKING_CHANNEL)return;
  if(message.action==='hide'){visible=false;request++;selfRequest++;ctx.clearRect(0,0,canvas.width,canvas.height);return;}
  if(message.action==='resize'){
   if(typeof message.width==='number'&&Number.isSafeInteger(message.width)&&message.width>=513&&message.width<=2048&&typeof message.height==='number'&&Number.isSafeInteger(message.height)&&message.height>0&&message.height<=4096){canvas.width=message.width;canvas.height=message.height;draw();loadVisiblePictures();}return;
  }
  if(message.action==='show'){visible=true;page=0;refresh();return;}
  if(message.action==='refresh'&&visible){refresh();return;}
  if(message.action==='page'&&visible&&state==='ready'&&(message.delta===1||message.delta===-1)){page=Math.max(0,Math.min(pages()-1,page+message.delta));loadVisiblePictures();draw();}
 });
}

const platform=(globalThis as unknown as {wx?:OpenDataPlatform}).wx;
if(platform&&typeof platform.getSharedCanvas==='function'&&typeof platform.onMessage==='function')startFriendRanking(platform);
