import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runInNewContext } from 'node:vm';

const output = resolve(process.argv[2] ?? 'build/wechatgame');
const gameConfig = JSON.parse(readFileSync(join(output, 'game.json'), 'utf8'));
const settings = JSON.parse(readFileSync(join(output, 'src/settings.json'), 'utf8'));
const gameEntry = readFileSync(join(output, 'game.js'), 'utf8');
const artBundles = ['art-home', 'art-world', 'art-sprites', 'art-furnace'];

function hasNativeImage(directory) {
  if (!existsSync(directory)) return false;
  return readdirSync(directory, { withFileTypes: true }).some((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? hasNativeImage(path) : /\.(png|jpe?g|webp)$/i.test(entry.name);
  });
}

function hasNativeWebp(directory) {
  if (!existsSync(directory)) return false;
  return readdirSync(directory, { withFileTypes: true }).some((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? hasNativeWebp(path) : /\.webp$/i.test(entry.name);
  });
}

for (const name of artBundles) {
  const root = join(output, 'subpackages', name);
  const declaration = gameConfig.subpackages?.find((item) => item.name === name);
  assert.equal(declaration?.root, `subpackages/${name}/`, `${name}: 微信分包路径错误`);
  assert.ok(settings.assets?.subpackages?.includes(name), `${name}: Cocos 未登记分包`);
  const config = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8'));
  assert.equal(config.name, name, `${name}: Bundle 清单名称错误`);
  assert.equal(config.hasPreloadScript, true, `${name}: Bundle 前置脚本配置缺失`);
  assert.ok(hasNativeImage(join(root, 'native')), `${name}: 缺少原生图片文件`);
  assert.ok(!hasNativeWebp(join(root, 'native')), `${name}: 微信小游戏包中仍有 WebP 图片`);

  const entryPath = join(root, 'game.js');
  const registered = new Set();
  runInNewContext(readFileSync(entryPath, 'utf8'), {
    System: { register(id) { registered.add(id); } },
  }, { filename: entryPath });
  assert.ok(registered.has(`virtual:///prerequisite-imports/${name}`),
    `${name}: game.js 未注册 Cocos 前置模块，真机将无法加载资源包`);
  console.log(`PASS ${name}: 图片与前置模块均可用`);
}

const loadInternalAt = gameEntry.indexOf("name: 'internal'");
const importEngineAt = gameEntry.indexOf("System.import('cc')");
assert.ok(loadInternalAt >= 0 && importEngineAt > loadInternalAt,
  'internal 分包必须在导入 Cocos 引擎前加载，避免 iOS 读取 config.json 失败');
console.log('PASS startup: internal 分包在 Cocos 引擎初始化前显式加载');

const spriteConfig = JSON.parse(readFileSync(join(output, 'subpackages/art-sprites/config.json'), 'utf8'));
for(const art of ['beast-motion-atlas','combat-ink-atlas'])assert.ok(Object.values(spriteConfig.paths).some(entry=>entry[0]===`${art}/spriteFrame`),`${art}: 正式战斗图集缺失`);
assert.equal(settings.engine.debug,false,'正式构建不能启用 DEBUG');
assert.ok(!/this\.showFPS\s*=\s*true|new\s+VConsole/.test(readFileSync(join(output,'application.js'),'utf8')+gameEntry),'正式构建残留调试面板');
assert.ok(Object.values(spriteConfig.paths).some((entry) => entry[0] === 'battle-calligraphy/spriteFrame'),
  '战斗书法图缺少 SpriteFrame，儒修法印无法显示');
const homeConfig = JSON.parse(readFileSync(join(output, 'subpackages/art-home/config.json'), 'utf8'));
for (const scene of ['ritual-female', 'ritual-male', 'success-female', 'success-male']) {
  assert.ok(Object.values(homeConfig.paths).some((entry) => entry[0] === `cultivation/${scene}/texture`),
    `弟子修炼场景 ${scene} 未进入微信资源包`);
}
assert.ok(Object.values(homeConfig.paths).some((entry) => entry[0] === 'alchemy/alchemy-items-v3/texture'),
  '炼丹图鉴纹理未进入微信资源包');
assert.ok(Object.values(homeConfig.paths).some((entry) => entry[0] === 'artifacts/artifact-atlas/texture'),
  '六件法宝模型图未进入微信资源包');
assert.ok(Object.values(homeConfig.paths).some((entry) => entry[0] === 'fonts/ma-shan-zheng-ui'),
  '弟子书法字体未进入微信资源包');
for (const cue of ['sword', 'scholar', 'beast', 'warning']) {
  assert.ok(Object.values(homeConfig.paths).some((entry) => entry[0] === `audio/combat-${cue}`),
    `战斗音效 combat-${cue} 未进入微信资源包`);
}
console.log('PASS battle art: 书法 SpriteFrame 与四类战斗音效均在分包中');
console.log('PASS cultivation art: 男女冲关与成功场景、炼丹图鉴纹理均在分包中');
console.log('PASS disciple art: 六件法宝模型图与书法字体均在分包中');
