// Storage-only sprite atlas packing. All artwork and transparency come from image_gen.
// Usage: QINGYUN_SHARP=<sharp module path> node docs/art-source/equipment-20261019/pack-atlas.cjs
const fs = require('node:fs');
const path = require('node:path');
const {randomUUID} = require('node:crypto');
const sharp = require(process.env.QINGYUN_SHARP || 'sharp');
const root = path.resolve(__dirname, '../../..');
const source = path.join(__dirname, 'atlas-generated.png');
const output = path.join(root, 'assets/gameplay-art/world/disciple-equipment-atlas.png');
const names = ['weapon-sword','weapon-brush','weapon-flute','upper','lower','shoulder','gloves','boots','health','attack','talent','alchemy','luck','breakthrough-crystal'];
async function main() {
 const {width,height,hasAlpha} = await sharp(source).metadata();
 if (!hasAlpha || width !== height) throw new Error('Expected square generated RGBA atlas.');
 const layers = [];
 for(let index=0; index<names.length; index++) {
  const col=index%4,row=Math.floor(index/4);
  const left=Math.round(col*width/4),top=Math.round(row*height/4);
  const right=Math.round((col+1)*width/4),bottom=Math.round((row+1)*height/4);
  const input=await sharp(source).extract({left,top,width:right-left,height:bottom-top}).resize(224,224,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).png().toBuffer();
  layers.push({input,left:col*256+16,top:row*256+16});
 }
 const png=await sharp({create:{width:1024,height:1024,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(layers).png({palette:true,colours:256,quality:90,compressionLevel:9,dither:.2}).toBuffer();
 fs.writeFileSync(output,png);
 const metaFile=output+'.meta';
 const uuid=fs.existsSync(metaFile)?JSON.parse(fs.readFileSync(metaFile,'utf8')).uuid:randomUUID();
 const meta={ver:'1.0.27',importer:'image',imported:true,uuid,files:['.json','.png'],subMetas:{'6c48a':{importer:'texture',uuid:uuid+'@6c48a',displayName:'disciple-equipment-atlas',id:'6c48a',name:'texture',userData:{wrapModeS:'clamp-to-edge',wrapModeT:'clamp-to-edge',minfilter:'linear',magfilter:'linear',mipfilter:'none',anisotropy:0,isUuid:true,imageUuidOrDatabaseUri:uuid,visible:false},ver:'1.0.22',imported:true,files:['.json'],subMetas:{}}},userData:{type:'texture',fixAlphaTransparencyArtifacts:false,hasAlpha:true,redirect:uuid+'@6c48a'}};
 fs.writeFileSync(metaFile,JSON.stringify(meta,null,2)+'\n');
 const mapping={imageKey:'equipmentAtlas',file:'assets/gameplay-art/world/disciple-equipment-atlas.png',width:1024,height:1024,columns:4,rows:4,cellSize:256,padding:16,slots:names.map((name,index)=>({name,index,pixel:{x:index%4*256,y:Math.floor(index/4)*256,w:256,h:256},normalized:{x:index%4*.25,y:Math.floor(index/4)*.25,w:.25,h:.25}})),emptyIndices:[14,15]};
 fs.writeFileSync(path.join(__dirname,'atlas-map.json'),JSON.stringify(mapping,null,2)+'\n');
 const raw=await sharp(output).ensureAlpha().raw().toBuffer();
 let transparent=0,partial=0,opaque=0;for(let i=3;i<raw.length;i+=4){if(raw[i]===0)transparent++;else if(raw[i]===255)opaque++;else partial++;}
 const report={width:1024,height:1024,bytes:png.length,hasAlpha:true,transparentPixels:transparent,partialAlphaPixels:partial,opaquePixels:opaque,under450KiB:png.length<=450*1024,source:{width,height}};
 fs.writeFileSync(path.join(__dirname,'packing-report.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(report,null,2));
 if(!report.under450KiB) throw new Error('Atlas exceeds byte budget.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
