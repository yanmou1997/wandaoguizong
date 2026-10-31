/** Original transparent components generated for the approved jade-and-gold prototype. */
export const FRIEND_ATLAS_UUID='dd7ef4d8-260d-432d-9ec3-70bf33bba374';
export const FRIEND_RANKING_ART={
 gold:{x:28,y:48,w:496,h:510},
 silver:{x:539,y:58,w:465,h:498},
 bronze:{x:1023,y:53,w:469,h:503},
 header:{x:17,y:662,w:526,h:237},
 podium:{x:544,y:602,w:440,h:381},
 row:{x:995,y:718,w:532,h:175},
} as const;
export const friendArtCrop=(name:keyof typeof FRIEND_RANKING_ART)=>{
 const r=FRIEND_RANKING_ART[name];return {x:r.x/1536,y:r.y/1024,w:r.w/1536,h:r.h/1024};
};

export const FRIENDS_PAGE_SIZE=5;
/** The first page reserves the same three podium places even when fewer friends have joined. */
export function friendCanvasLayout(width:number,height:number){
 const scale=width/720,h=height/scale,compact=h<900,selfH=compact?128:142,rowH=compact?92:108;
 const pageY=h-22,row2Y=h-48-rowH,row1Y=row2Y-rowH-8;
 const podiumTop=selfH+8,podiumH=Math.max(260,row1Y-podiumTop-12);
 return {scale,height:h,compact,selfH,rowH,pageY,row1Y,row2Y,podiumTop,podiumH};
}
export function friendBoardLayout(height:number,top:number,bottom:number){
 const x=14,w=722,y=Math.max(104,top+3),end=height-bottom-15;
 const footerY=end-164,canvas={x:x+18,y:y+124,w:w-36,h:Math.max(350,footerY-y-149)};
 const inner=friendCanvasLayout(canvas.w,canvas.h);
 return {x,y,w,h:end-y,end,footerY,header:{x:x+12,y:y-104,w:w-24,h:185},canvas,inner};
}
