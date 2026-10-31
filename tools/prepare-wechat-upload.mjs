import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import {prepareStartup} from './prepare-startup.mjs';
import {prepareFriendRanking} from './prepare-friend-ranking.mjs';

const output = resolve(process.argv[2] ?? 'build/wechatgame');
const gameConfigPath = join(output, 'game.json');
const settingsPath = join(output, 'src/settings.json');
const gameEntryPath = join(output, 'game.js');
const assetsDir = join(output, 'assets');
const subpackagesDir = join(output, 'subpackages');
const bundleNames = ['internal', 'main', 'art-home', 'art-world', 'art-sprites', 'art-furnace'];

// Creator may emit its template AppID on a fresh machine; keep uploads on this project.
const sourceProject = JSON.parse(readFileSync(resolve('project.config.json'), 'utf8'));
const builtProjectPath = join(output, 'project.config.json');
const builtProject = JSON.parse(readFileSync(builtProjectPath, 'utf8'));
if (sourceProject.compileType !== 'game' || !sourceProject.appid) throw new Error('项目缺少有效的微信小游戏 AppID。');
builtProject.appid = sourceProject.appid;
builtProject.miniprogramRoot = './';
writeFileSync(builtProjectPath, `${JSON.stringify(builtProject, null, 2)}\n`, 'utf8');

for (const required of [gameConfigPath, settingsPath, gameEntryPath, assetsDir]) {
  if (!existsSync(required)) throw new Error(`找不到 Creator 微信小游戏构建产物：${required}`);
}

// The Cocos engine needs its built-in `internal` bundle before importing `cc`.
// On iOS, reading its config before WeChat has mounted the subpackage fails.
let gameEntry = readFileSync(gameEntryPath, 'utf8');
const ccImport = "return System.import('cc').then((module) => {";
if (!gameEntry.includes("name: 'internal'")) {
  if (!gameEntry.includes(ccImport)) throw new Error('小游戏入口缺少 Cocos 引擎导入点，无法预加载 internal 分包。');
  gameEntry = gameEntry.replace(ccImport, `return new Promise((resolve, reject) => {
        if (typeof wx.loadSubpackage !== 'function') { reject(new Error('当前微信版本不支持分包加载')); return; }
        let attempts = 0;
        const load = () => {
            attempts++;
            let settled = false;
            const finish = (error) => {
                if (settled) return;
                settled = true; clearTimeout(timeout);
                if (!error) { resolve(); return; }
                if (attempts < 3) { setTimeout(load, 500); return; }
                reject(error);
            };
            const timeout = setTimeout(() => finish(new Error('启动连接超时')), 15000);
            wx.loadSubpackage({ name: 'internal', success: () => finish(), fail: finish });
        };
        load();
    }).then(() => System.import('cc')).then((module) => {`);
  writeFileSync(gameEntryPath, gameEntry, 'utf8');
}

if (!gameEntry.includes('启动未完成')) {
  const catchPoint = '    console.error(err);';
  if (!gameEntry.includes(catchPoint)) throw new Error('小游戏启动错误处理入口不匹配');
  gameEntry = gameEntry.replace(catchPoint, `${catchPoint}
    if (typeof wx.showModal === 'function') wx.showModal({
        title: '启动未完成', content: '连接未能完成，请检查网络后重新打开小游戏。宗门记录不会被清除。',
        showCancel: false, confirmText: '知道了'
    });`);
  writeFileSync(gameEntryPath, gameEntry, 'utf8');
}

mkdirSync(subpackagesDir, { recursive: true });
for (const name of bundleNames) {
  const source = join(assetsDir, name);
  const target = join(subpackagesDir, name);
  if (existsSync(source) && existsSync(target)) {
    throw new Error(`分包目录同时存在于 assets 和 subpackages，请先清理后重建：${name}`);
  }
  if (existsSync(source)) renameSync(source, target);
  if (!existsSync(target)) throw new Error(`缺少资源包 ${name}，请先重新构建微信小游戏。`);
}

for (const name of bundleNames) {
  const entry = join(subpackagesDir, name, 'game.js');
  // WeChat executes each subpackage's game.js when wx.loadSubpackage resolves.
  // Cocos registers virtual:///prerequisite-imports/<bundle> in index.js;
  // an empty or stale entry lets the package download but makes loadBundle fail later.
  const indexPath = join(subpackagesDir, name, 'index.js');
  // Native subpackage mode emits game.js directly; merge_dep emits index.js.
  const bundleScriptPath = existsSync(indexPath) ? indexPath : entry;
  if (!existsSync(bundleScriptPath)) throw new Error(`资源分包 ${name} 缺少 Creator 生成的 index.js。`);
  const bundleScript = readFileSync(bundleScriptPath, 'utf8');
  if (!bundleScript.includes(`virtual:///prerequisite-imports/${name}`)) {
    throw new Error(`资源分包 ${name} 未注册 Cocos 前置模块。`);
  }
  writeFileSync(entry, bundleScript, 'utf8');
}

const gameConfig = JSON.parse(readFileSync(gameConfigPath, 'utf8'));
const declared = new Map((gameConfig.subpackages ?? []).map((item) => [item.name, item]));
for (const name of bundleNames) declared.set(name, { name, root: `subpackages/${name}/` });
gameConfig.subpackages = [...declared.values()];
writeFileSync(gameConfigPath, `${JSON.stringify(gameConfig, null, 2)}\n`, 'utf8');

const settings = JSON.parse(readFileSync(settingsPath, 'utf8'));
const assets = settings.assets ?? (settings.assets = {});
assets.subpackages = [...new Set([...(assets.subpackages ?? []), ...bundleNames])];
assets.projectBundles = [...new Set([...(assets.projectBundles ?? []), ...bundleNames])];
writeFileSync(settingsPath, JSON.stringify(settings), 'utf8');

function fileSize(directory) {
  return readdirSync(directory).reduce((size, name) => {
    const path = join(directory, name);
    const stat = statSync(path);
    return size + (stat.isDirectory() ? fileSize(path) : stat.size);
  }, 0);
}

prepareStartup(output);
prepareFriendRanking(output);

const mainBytes = readdirSync(output).reduce((size, name) => {
  if (name === 'subpackages') return size;
  const path = join(output, name);
  const stat = statSync(path);
  return size + (stat.isDirectory() ? fileSize(path) : stat.size);
}, 0);
const totalBytes = fileSize(output);
if (mainBytes > 4 * 1024 * 1024) throw new Error(`微信主包仍超出 4 MB：${(mainBytes / 1024 / 1024).toFixed(2)} MB`);
if (totalBytes > 30 * 1024 * 1024) throw new Error(`微信小游戏全部分包仍超出 30 MB：${(totalBytes / 1024 / 1024).toFixed(2)} MB`);

console.log(`微信小游戏资源分包已整理：${bundleNames.join(', ')}`);
console.log(`主包 ${(mainBytes / 1024 / 1024).toFixed(2)} MB / 4 MB；全部文件 ${(totalBytes / 1024 / 1024).toFixed(2)} MB / 30 MB。`);
console.log(`请在微信开发者工具导入：${output}`);
