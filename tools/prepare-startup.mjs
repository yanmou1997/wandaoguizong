import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {buildSync} from 'esbuild';

// Patch the generated WebGL first screen; never request 2D on the engine's main canvas.
export function prepareStartup(output){
  const path=join(output,'first-screen.js');
  let source=readFileSync(path,'utf8');
  const patched=/^\/\/ Qingyun startup v[12]/.test(source);
  if(patched){
    const template=source.indexOf('const VS_LOGO =');
    if(template<0)throw new Error('已安装的启动模板不匹配');
    source=source.slice(template);
  }
  const replace=(from,to)=>{if(!source.includes(from))throw new Error('启动模板不匹配：'+from);source=source.replace(from,to);};
  const bundle=buildSync({entryPoints:['assets/scripts/ui/StartupCanvas.ts'],bundle:true,write:false,format:'iife',globalName:'QingyunBoot',minify:true,target:'es2018'}).outputFiles[0].text;
  if(!patched){
  replace('let useLogo = true;','let useLogo = false;');
  replace('let useCustomBg = false;','let useCustomBg = true;');
  source=source.replace(/let bgColor = \[[^\]]+\];/,'let bgColor = [20/255,47/255,53/255,1];');
  const begin=source.indexOf('function loadBackground(bgPath) {'),end=source.indexOf('function loadImage(',begin);
  if(begin<0||end<0)throw new Error('启动背景模板不匹配');
  source=source.slice(0,begin)+`function loadBackground() {
    bg = wx.createCanvas(); bg.width = 750; bg.height = Math.round(750 * canvas.height / canvas.width);
    QingyunBoot.drawStartupCanvas(bg, 0);
    return Promise.resolve(bg);
}
`+source.slice(end);
  replace('    progress = val;',`    progress = Math.max(progress, val * .35);
    if (bg) { QingyunBoot.drawStartupCanvas(bg, progress); updateBgTexture(); }`);
  replace('    drawProgressBar(gl, programProgress, vertexBufferProgress, 3, progress, progressBarColor, progressBackground);','    // The shared canvas paints the progress bar at the same position as GameApp.');
  // Allocate/delete only the textures actually used.
  replace('    initLogoTexture();','    useLogo && initLogoTexture();');
  }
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
  writeFileSync(path,'// Qingyun startup v2\n'+bundle+'\n'+source);
}
