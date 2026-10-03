// Format/size optimization only; original generated files remain in the imagegen output directory.
const fs=require('node:fs');
const sharp=require(process.env.QINGYUN_SHARP || 'sharp');
const root='C:/Users/Administrator/.codex/generated_images/01a0c843-5531-7d52-b302-07ea1881dd2e/';
(async()=>{
  await sharp(root+'exec-2e94a59b-3995-43d6-b2e6-62ff1e2e2e03.png').resize(1024,1024).png({palette:true,quality:88,effort:10}).toFile('assets/resources/home/backgrounds/sect.png');
  await sharp(root+'exec-7d6e99bf-c878-4035-8e29-0bf167c298ef.png').resize({height:600}).png({palette:true,quality:90,effort:10}).toFile('assets/resources/home/character/guide.png');
  for(const p of ['backgrounds/sect','character/guide']){
    const f='assets/resources/home/'+p+'.png';const data=await sharp(f).metadata();
    const meta=JSON.parse(fs.readFileSync(f+'.meta','utf8'));Object.assign(meta.subMetas['f9941'].userData,{width:data.width,height:data.height,rawWidth:data.width,rawHeight:data.height});fs.writeFileSync(f+'.meta',JSON.stringify(meta,null,2)+'\n');
    console.log(f,fs.statSync(f).size);
  }
})();

