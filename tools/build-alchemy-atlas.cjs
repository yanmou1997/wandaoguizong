/** Packs the separately painted alchemy assets into one Cocos SpriteFrame. */
const fs=require('node:fs');
const path=require('node:path');
const Jimp=require('../temp/wechat-auto/node_modules/jimp');

const order=[
 'spirit_stone','spirit_fruit','spirit_ore','beast_core','spring_essence','breakthrough_jade',
 'qi','break','body','blood','heal','burst','ward','war','revive','return','heart',
];
const source=path.resolve('temp/alchemy-icon-masters');
const output=path.resolve('temp/alchemy-items-v3.png');
async function run(){
 const atlas=new Jimp(1024,1280,0x00000000);
 for(let i=0;i<order.length;i++){
  const id=order[i],img=await Jimp.read(path.join(source,id+'.png'));
  let left=img.bitmap.width,top=img.bitmap.height,right=0,bottom=0;
  img.scan(0,0,img.bitmap.width,img.bitmap.height,(x,y,index)=>{
   if(img.bitmap.data[index+3]>16){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);}
  });
  if(right<=left||bottom<=top)throw new Error('No visible icon pixels: '+id);
  const icon=img.crop(left,top,right-left+1,bottom-top+1);
  const size=Math.min(212/icon.bitmap.width,212/icon.bitmap.height);
  icon.resize(Math.round(icon.bitmap.width*size),Math.round(icon.bitmap.height*size));
  const x=(i%4)*256+Math.round((256-icon.bitmap.width)/2);
  const y=Math.floor(i/4)*256+Math.round((256-icon.bitmap.height)/2);
  atlas.composite(icon,x,y);console.log(id,'→',i%4,Math.floor(i/4));
 }
 fs.mkdirSync(path.dirname(output),{recursive:true});
 await atlas.deflateLevel(9).writeAsync(output);
 console.log(output,fs.statSync(output).size);
}
run().catch(err=>{console.error(err);process.exitCode=1;});
