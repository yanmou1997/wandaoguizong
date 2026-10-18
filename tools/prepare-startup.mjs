import {copyFileSync,existsSync,readFileSync,readdirSync,unlinkSync,writeFileSync} from 'node:fs';
import {basename,join,relative} from 'node:path';
import {buildSync} from 'esbuild';

function startupArtworkPath(output){
  const source='assets/resources/startup/immortal-scroll.jpg';
  const {uuid}=JSON.parse(readFileSync(source+'.meta','utf8'));
  const find=(directory)=>{
    if(!existsSync(directory))return undefined;
    for(const entry of readdirSync(directory,{withFileTypes:true})){
      const path=join(directory,entry.name);
      if(entry.isDirectory()){const nested=find(path);if(nested)return nested;}
      else if(basename(path).startsWith(uuid)&&/\.jpe?g$/i.test(path))return path;
    }
  };
  // The resources bundle stays in the main package and is readable before Cocos starts.
  // Do not use an art/main subpackage here: WeChat has not mounted those packages yet.
  const native=find(join(output,'assets/resources/native'));
  const fallback=join(output,'qingyun-startup-scene.jpg');
  if(native){
    if(existsSync(fallback))unlinkSync(fallback);
    return relative(output,native).replaceAll('\\','/');
  }
  copyFileSync(source,fallback);
  return basename(fallback);
}

// Patch the generated WebGL first screen; never request 2D on the engine's main canvas.
export function prepareStartup(output){
  const path=join(output,'first-screen.js');
  let source=readFileSync(path,'utf8').replaceAll('\r\n','\n');
  if(/^\/\/ Qingyun startup v[123]\b/.test(source)){
    const template=source.indexOf('const VS_LOGO =');
    if(template<0)throw new Error('已安装的启动模板不匹配');
    source=source.slice(template);
  }
  const replace=(from,to)=>{if(source.includes(to))return;if(!source.includes(from))throw new Error('启动模板不匹配：'+from);source=source.replace(from,to);};
  const bundle=buildSync({entryPoints:['assets/scripts/ui/StartupCanvas.ts'],bundle:true,write:false,format:'iife',globalName:'QingyunBoot',minify:true,target:'es2018'}).outputFiles[0].text;
  source=source.replace(/let bgColor = \[[^\]]+\];/,'let bgColor = [29/255,49/255,54/255,1];');
  source=source.replace(/let bgName = [^\n]+;/,'let bgName = '+JSON.stringify(startupArtworkPath(output))+';');
  replace('let useLogo = true;','let useLogo = false;');
  replace('let useCustomBg = false;','let useCustomBg = true;');
  const begin=source.indexOf('function loadBackground('),end=source.indexOf('function loadImage(',begin);
  if(begin<0||end<0)throw new Error('启动背景模板不匹配');
  source=source.slice(0,begin)+`function loadBackground(bgPath) {
    bg = wx.createCanvas(); bg.width = 750; bg.height = Math.round(750 * canvas.height / canvas.width);
    QingyunBoot.drawStartupCanvas(bg, 0);
    return new Promise((resolve) => {
        const artwork = typeof wx.createImage === 'function' ? wx.createImage() : new Image();
        let settled = false;
        const finish = (loaded) => {
            if (settled) return;
            settled = true; clearTimeout(timeout); artwork.onload = artwork.onerror = null;
            if (loaded) bg.startupArtwork = artwork;
            QingyunBoot.drawStartupCanvas(bg, progress, '', false, false, bg.startupArtwork);
            resolve(bg);
        };
        // A broken decorative image must not prevent the game from opening.
        const timeout = setTimeout(() => finish(false), 5000);
        artwork.onload = () => finish(true);
        artwork.onerror = () => finish(false);
        artwork.src = bgPath;
    });
}
`+source.slice(end);
  if(!source.includes('progress = Math.max(progress, val * .35);'))replace('    progress = val;',`    progress = Math.max(progress, val * .35);
    if (bg) { QingyunBoot.drawStartupCanvas(bg, progress); updateBgTexture(); }`);
  source=source.replace('    drawProgressBar(gl, programProgress, vertexBufferProgress, 3, progress, progressBarColor, progressBackground);','    // The shared canvas paints the resource-progress light shards.');
  // Allocate/delete only the textures actually used.
  replace('    initLogoTexture();','    useLogo && initLogoTexture();');
  if(!source.includes('let startupFrameAt = 0;')){
    replace('function draw() {',`let startupFrameAt = 0;
function draw() {
    const now = Date.now();
    if (bg && now - startupFrameAt >= 50) {
        startupFrameAt = now;
        QingyunBoot.drawStartupCanvas(bg, progress);
        updateBgTexture();
    }`);
  }
  source=source.replaceAll('QingyunBoot.drawStartupCanvas(bg, progress);',"QingyunBoot.drawStartupCanvas(bg, progress, '', false, false, bg.startupArtwork);");
  replace('        gl.deleteProgram(programProgress);',`        gl.deleteProgram(programProgress);
        if (bg) { bg.startupArtwork = null; bg = null; }`);
  writeFileSync(path,'// Qingyun startup v3\n'+bundle+'\n'+source);
}
