// Atlas packing only: rectangular cropping, proportional resizing, and PNG encoding.
// Alpha is supplied by imagegen and is never inferred, keyed or removed here.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const sharp=require(process.env.QINGYUN_SHARP||'C:/Users/MYPC/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');
const root=path.resolve(__dirname,'../../..'),out=path.join(root,'assets/gameplay-art/world');
const source=path.join(__dirname,'source');
const template=JSON.parse(fs.readFileSync(path.join(out,'exploration-qingyun.jpg.meta'),'utf8'));
const artifacts=[
 ['sword_qingming_sword_box',0,0,568,538],
 ['sword_zhaxian_token',600,0,367,510],
 ['scholar_shanhe_scroll',981,0,555,512],
 ['scholar_heavenly_book',0,539,588,485],
 ['beast_wanshou_bell',591,511,469,513],
 ['beast_shanhai_codex',1060,515,476,509],
];
const ornamentRects=[[0,31,635,229],[634,31,620,229],[0,264,857,336],[883,251,294,313],[154,600,406,400],[0,1006,646,248],[650,1006,604,248]];
function meta(name){const file=path.join(out,name+'.png.meta');const m=structuredClone(template),uuid=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')).uuid:crypto.randomUUID();m.uuid=uuid;m.files=['.png','.json'];m.subMetas['6c48a'].uuid=uuid+'@6c48a';m.subMetas['6c48a'].displayName=name;m.subMetas['6c48a'].userData.imageUuidOrDatabaseUri=uuid;m.userData.hasAlpha=true;m.userData.redirect=uuid+'@6c48a';fs.writeFileSync(file,JSON.stringify(m,null,2)+'\n');}
async function audit(file){const m=await sharp(file).metadata(),{data,info}=await sharp(file).raw().toBuffer({resolveWithObject:true});let transparent=0,partial=0,opaque=0;for(let i=3;i<data.length;i+=info.channels){if(data[i]===0)transparent++;else if(data[i]===255)opaque++;else partial++;}if(!m.hasAlpha||!transparent||!partial)throw new Error('Invalid generated alpha: '+file);return {width:m.width,height:m.height,bytes:fs.statSync(file).size,alpha:{transparent,partial,opaque}};}
(async()=>{
 const ornament=path.join(out,'exploration-ornaments.png');
 const ornamentLayers=[];for(const [left,top,width,height]of ornamentRects){ornamentLayers.push({input:await sharp(path.join(source,'ornaments-transparent.png')).extract({left,top,width,height}).png().toBuffer(),left,top});}
 const jade=await sharp(path.join(source,'jade-card-transparent.png')).resize(420,400,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).png().toBuffer();ornamentLayers.push({input:jade,left:675,top:600});
 await sharp({create:{width:1254,height:1254,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(ornamentLayers).png({compressionLevel:9,adaptiveFiltering:true}).toFile(ornament);meta('exploration-ornaments');
 const layers=[];for(let i=0;i<artifacts.length;i++){const [id,left,top,width,height]=artifacts[i];const tile=await sharp(path.join(source,'artifacts-transparent.png')).extract({left,top,width,height}).resize(480,480,{fit:'inside'}).png().toBuffer();const m=await sharp(tile).metadata();layers.push({input:tile,left:i%3*512+Math.round((512-m.width)/2),top:Math.floor(i/3)*512+Math.round((512-m.height)/2)});}
 const artifact=path.join(out,'exploration-artifacts.png');
 await sharp({create:{width:1536,height:1024,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(layers).png({compressionLevel:9,adaptiveFiltering:true}).toFile(artifact);meta('exploration-artifacts');
 const spec=path.join(root,'assets/scripts/ui/ExplorationOrnaments.ts.meta');if(!fs.existsSync(spec))fs.writeFileSync(spec,JSON.stringify({ver:'4.0.24',importer:'typescript',imported:true,uuid:crypto.randomUUID(),files:[],subMetas:{},userData:{}},null,2)+'\n');
 const report={tool:'built-in image_gen; alpha preserved',ornaments:await audit(ornament),artifacts:await audit(artifact),artifactOrder:artifacts.map(v=>v[0]),artifactCells:{columns:3,rows:2,width:512,height:512,inset:16}};
 fs.writeFileSync(path.join(__dirname,'atlas-validation.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
 await sharp(ornament).flatten({background:'#D5E3DE'}).png().toFile(path.join(__dirname,'ornaments-packed-review.png'));
 await sharp(artifact).flatten({background:'#D5E3DE'}).png().toFile(path.join(__dirname,'artifacts-packed-review.png'));
})().catch(error=>{console.error(error);process.exitCode=1;});
