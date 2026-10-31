import {buildSync} from 'esbuild';
import {copyFileSync,existsSync,mkdirSync,readFileSync,readdirSync,unlinkSync,writeFileSync} from 'node:fs';
import {dirname,join,relative,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

export function prepareFriendRanking(directory){
 const output=resolve(directory),configPath=join(output,'game.json');
 if(!existsSync(configPath))throw Error('请先完成 Creator 微信小游戏构建，再准备好友榜。');
 // WeChat loads index.js inside the directory declared by game.json.openDataContext.
 const target=join(output,'open-data','index.js');mkdirSync(dirname(target),{recursive:true});
 const nativeRoots=[join(output,'subpackages/art-home/native'),join(output,'assets/art-home/native')];
 const files=directory=>existsSync(directory)?readdirSync(directory,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?files(join(directory,entry.name)):[join(directory,entry.name)]):[];
 const native=nativeRoots.flatMap(files);
 const source=(name)=>{
  const input=resolve('assets/gameplay-art/home/ui/'+name+'.png'),meta=JSON.parse(readFileSync(input+'.meta','utf8'));
  const emitted=native.find(file=>file.split(/[\\/]/).at(-1).startsWith(meta.uuid+'.')&&file.endsWith('.png'));
  if(emitted)return relative(output,emitted).split(sep).join('/');
  if(native.length)throw Error('微信资源包缺少 '+name+'，请先从最新源码重新构建。');
  const local=join(output,'open-data/art',name+'.png');mkdirSync(dirname(local),{recursive:true});copyFileSync(input,local);
  return relative(output,local).split(sep).join('/');
 };
 // Share the already loaded art-home files; never duplicate these textures in the shipping package.
 const atlas=source('friend-ranking-atlas-v1'),flame=source('power-flame-b');
 buildSync({entryPoints:[resolve('wechat/open-data/index.ts')],outfile:target,bundle:true,format:'iife',platform:'neutral',target:'es2018',minify:true,tsconfig:'tsconfig.check.json',define:{QINGYUN_RANKING_ATLAS:JSON.stringify(atlas),QINGYUN_RANKING_FLAME:JSON.stringify(flame)}});
 const legacy=join(output,'open-data','game.js');if(existsSync(legacy))unlinkSync(legacy);
 const config=JSON.parse(readFileSync(configPath,'utf8'));config.openDataContext='open-data';
 writeFileSync(configPath,JSON.stringify(config,null,2)+'\n','utf8');
 return target;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log('微信好友榜开放数据域已准备：'+prepareFriendRanking(process.argv[2]??'build/wechatgame'));
