import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runInNewContext } from 'node:vm';

const output = resolve(process.argv[2] ?? 'build/wechatgame');
const gameConfig = JSON.parse(readFileSync(join(output, 'game.json'), 'utf8'));
const settings = JSON.parse(readFileSync(join(output, 'src/settings.json'), 'utf8'));
const gameEntry = readFileSync(join(output, 'game.js'), 'utf8');
const artBundles = ['art-home', 'art-world', 'art-sprites', 'art-furnace'];
const sourceProject = JSON.parse(readFileSync(resolve('project.config.json'), 'utf8'));
const builtProject = JSON.parse(readFileSync(join(output, 'project.config.json'), 'utf8'));
assert.equal(builtProject.compileType, 'game', '构建产物必须为微信小游戏');
assert.ok(sourceProject.appid, '源项目缺少小游戏 AppID');
assert.equal(builtProject.appid, sourceProject.appid, '构建产物 AppID 必须与源项目一致，避免上传到其他小游戏');
console.log(`PASS upload target: ${builtProject.appid}`);
assert.equal(gameConfig.openDataContext,'open-data','微信好友榜开放数据域未声明，请重新 prepare:wechat');
const rankingEntry=join(output,gameConfig.openDataContext,'index.js');
assert.ok(existsSync(rankingEntry),'微信好友榜开放数据域 index.js 入口缺失');
assert.ok(!existsSync(join(output,gameConfig.openDataContext,'game.js')),'请移除旧的开放数据域 game.js，避免重复打包');
const rankingScript=readFileSync(rankingEntry,'utf8');
assert.ok(rankingScript.includes('getFriendCloudStorage')&&rankingScript.includes('qingyun.sectRanking.v1'),'好友榜缺少微信关系链或宗门战力数据协议');
const rankingAtlasMeta=JSON.parse(readFileSync(resolve('assets/gameplay-art/home/ui/friend-ranking-atlas-v1.png.meta'),'utf8'));
const rankingAtlasPath=join(output,'subpackages/art-home/native',rankingAtlasMeta.uuid.slice(0,2),rankingAtlasMeta.uuid+'.png');
assert.ok(existsSync(rankingAtlasPath)&&rankingScript.includes(rankingAtlasMeta.uuid),'好友榜装饰图集必须与主域复用同一原生图片');
assert.ok(rankingScript.includes('getUserInfo')&&rankingScript.includes('avatarUrl'),'好友榜未接入本人或好友的微信头像');
console.log('PASS friend ranking: 开放数据域脚本与宗门榜单协议已打包');

// The IDE resolves game.json/game.js relative to each project's miniprogramRoot.
const sourceGameRoot = resolve(sourceProject.miniprogramRoot ?? '.');
assert.equal(sourceGameRoot, resolve('build/wechatgame'),
  '源项目 miniprogramRoot 必须指向 build/wechatgame，直接导入项目根目录才能找到 game.json');
assert.equal(resolve(output, builtProject.miniprogramRoot ?? '.'), output,
  '构建目录 miniprogramRoot 必须指向自身，不能再次拼接 build/wechatgame');
for (const root of new Set([sourceGameRoot, output])) {
  for (const file of ['game.json', 'game.js']) {
    assert.ok(existsSync(join(root, file)), `微信小游戏编译入口缺失：${join(root, file)}，请先完成 Creator 构建`);
  }
  JSON.parse(readFileSync(join(root, 'game.json'), 'utf8'));
}
console.log('PASS project roots: 项目根目录和构建目录导入均能找到小游戏入口');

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
const firstScreen = readFileSync(join(output, 'first-screen.js'), 'utf8');
assert.ok(firstScreen.includes('// Qingyun startup v3')&&firstScreen.includes('let useLogo = false;'), '正式包必须使用仙境画卷启动画面');
assert.ok(firstScreen.includes('now - startupFrameAt >= 50'), '启动动画必须在等待资源时持续重绘');
assert.ok(firstScreen.includes('QingyunBoot.drawStartupCanvas')&&firstScreen.includes('val * .35'), '引擎加载必须接续宗门资源加载进度');
const startupArtwork=JSON.parse(firstScreen.match(/let bgName = ("[^"\n]+");/)?.[1]??'null');
assert.ok(typeof startupArtwork==='string'&&!startupArtwork.startsWith('subpackages/')&&existsSync(join(output,startupArtwork)), '启动画卷必须位于引擎启动前可读取的微信主包');
assert.ok(firstScreen.includes('bg.startupArtwork')&&firstScreen.includes('artwork.onerror = () => finish(false)'), '首屏必须加载画卷并在图片失败时保留启动能力');
const startupResourcesPath=join(output,'assets/resources/config.json');
assert.ok(existsSync(startupResourcesPath), '启动画卷的 resources 主包缺失，请重新构建');
const startupResources=JSON.parse(readFileSync(startupResourcesPath,'utf8'));
assert.ok(Object.values(startupResources.paths).some(entry=>entry[0]==='startup/immortal-scroll/spriteFrame'), 'Cocos 场景预载的启动画卷 SpriteFrame 缺失');
assert.ok(gameEntry.includes('启动连接超时')&&gameEntry.includes('attempts < 3')&&gameEntry.includes('启动未完成'), '引擎启动缺少超时、有限重试或错误提示');
console.log('PASS startup presentation: 品牌首屏、进度衔接与启动失败恢复提示');

const spriteConfig = JSON.parse(readFileSync(join(output, 'subpackages/art-sprites/config.json'), 'utf8'));
for(const art of ['combat-ink-atlas'])assert.ok(Object.values(spriteConfig.paths).some(entry=>entry[0]===`${art}/spriteFrame`),`${art}: 正式战斗图集缺失`);
for(const [name,uuid] of [['summon-atlas','3dac6fd4-4ff2-4f64-949a-ae8116fce64f'],['beast-motion-atlas','a6f55461-0ce2-4d84-91ba-81d6e989b78b']]){
  assert.ok(!Object.values(spriteConfig.paths).some(entry=>entry[0].startsWith(name+'/')),`已移除职业图集仍在资源清单中：${name}`);
  assert.ok(!existsSync(join(output,'subpackages/art-sprites/native',uuid.slice(0,2),uuid+'.png')),`已移除职业图集仍占用包体：${name}`);
}
assert.equal(settings.engine.debug,false,'正式构建不能启用 DEBUG');
assert.ok(!/this\.showFPS\s*=\s*true|new\s+VConsole/.test(readFileSync(join(output,'application.js'),'utf8')+gameEntry),'正式构建残留调试面板');
assert.ok(Object.values(spriteConfig.paths).some((entry) => entry[0] === 'battle-calligraphy/spriteFrame'),
  '战斗书法图缺少 SpriteFrame，儒修法印无法显示');
const homeConfig = JSON.parse(readFileSync(join(output, 'subpackages/art-home/config.json'), 'utf8'));
const ceremonyPath='backgrounds/breakthrough-ceremony/texture';
assert.ok(Object.values(homeConfig.paths).some(entry=>entry[0]===ceremonyPath), '通用突破场景未登记到微信分包');
const ceremonyUuid=JSON.parse(readFileSync(resolve('assets/gameplay-art/home/backgrounds/breakthrough-ceremony.jpg.meta'),'utf8')).uuid;
assert.ok(existsSync(join(output,'subpackages/art-home/native',ceremonyUuid.slice(0,2),ceremonyUuid+'.jpg')), '通用突破场景原生图片缺失');
const cultivatorPath='character/breakthrough-cultivator/texture';
assert.ok(Object.values(homeConfig.paths).some(entry=>entry[0]===cultivatorPath), '透明通用修士未登记到微信分包');
const cultivatorUuid=JSON.parse(readFileSync(resolve('assets/gameplay-art/home/character/breakthrough-cultivator.png.meta'),'utf8')).uuid;
assert.ok(existsSync(join(output,'subpackages/art-home/native',cultivatorUuid.slice(0,2),cultivatorUuid+'.png')), '透明通用修士原生图片缺失');
assert.ok(!Object.values(homeConfig.paths).some(entry=>entry[0]==='audio/combat-beast'),'已移除职业音效仍在资源清单中');
assert.ok(!existsSync(join(output,'subpackages/art-home/native/33/3332cada-f23a-4f64-83dd-c3cd9081be2f.wav')),'已移除职业音效仍占用包体');
console.log('PASS retired assets: 两张专用图集及职业音效均已排除');
for(const retiredPath of ['character/guide','ui/cultivation/ornaments','ui/roster/paper-control']){
  assert.ok(!Object.values(homeConfig.paths).some(entry=>entry[0]===retiredPath||entry[0].startsWith(retiredPath+'/')),`废弃素材 ${retiredPath} 仍在微信分包中`);
}
for (const art of ['talent','alchemy','fortune','card-frame','header','recruit','jade-control']) {
  assert.ok(Object.values(homeConfig.paths).some(entry => entry[0] === `ui/roster/${art}/texture`),
    `弟子名册正式美术 ${art} 未进入微信资源包`);
}
for(let i=1;i<=36;i++){
  const name='disciple/portraits/p'+String(i).padStart(2,'0')+'/texture';
  assert.ok(Object.values(homeConfig.paths).some(entry=>entry[0]===name),`独立立绘 ${name} 缺失`);
}
assert.ok(!Object.values(homeConfig.paths).some(entry=>/^(disciple\/(female|male)|cultivation\/(ritual|success)-|ui\/cultivation\/(ritual|success)-scene)/.test(entry[0])),'旧通用角色应移出正式包');
assert.ok(Object.values(homeConfig.paths).some((entry) => entry[0] === 'alchemy/alchemy-items-v3/texture'),
  '炼丹图鉴纹理未进入微信资源包');
assert.ok(Object.values(homeConfig.paths).some((entry) => entry[0] === 'artifacts/artifact-atlas/texture'),
  '四件法宝使用的共享模型图未进入微信资源包');
assert.ok(Object.values(homeConfig.paths).some((entry) => entry[0] === 'fonts/ma-shan-zheng-ui'),
  '弟子书法字体未进入微信资源包');
assert.ok(Object.values(homeConfig.paths).some(entry => entry[0] === 'fonts/qingyun-roster-text'),
  '名册内嵌正文楷体未进入微信资源包');
assert.ok(Object.values(homeConfig.paths).some(entry => entry[0] === 'fonts/qingyun-brush'),
  '手机端书法位图字体未进入微信资源包');
for (const cue of ['sword', 'scholar', 'warning']) {
  assert.ok(Object.values(homeConfig.paths).some((entry) => entry[0] === `audio/combat-${cue}`),
    `战斗音效 combat-${cue} 未进入微信资源包`);
}
console.log('PASS battle art: 书法 SpriteFrame 与三类战斗音效均在分包中');
console.log('PASS cultivation art: 36 张独立弟子立绘、通用突破场景与炼丹图鉴纹理均在分包中');
console.log('PASS disciple art: 四件法宝使用的共享模型图与书法字体均在分包中');

const worldRoot = join(output, 'subpackages/art-world');
const worldConfig = JSON.parse(readFileSync(join(worldRoot, 'config.json'), 'utf8'));
assert.ok(!Object.values(worldConfig.paths).some(entry=>entry[0]==='gameplay-atlas'||entry[0].startsWith('gameplay-atlas/')),'旧回合制图集仍在微信分包中');
for(const [bundle,uuid,extension] of [
  ['art-home','9d793eec-bb4e-46f7-aa1b-1fe4345b978f','.png'],
  ['art-home','023ef116-53d2-4200-9466-70d82e665d97','.jpg'],
  ['art-home','bd1d35f2-e3b3-4b5b-9f31-9dd992eb8e28','.png'],
  ['art-world','f0fd14ad-b59d-4242-9e61-0c50cc0b2809','.jpg'],
]){
  for(const root of ['assets','subpackages'])assert.ok(!existsSync(join(output,root,bundle,'native',uuid.slice(0,2),uuid+extension)),`废弃图片 ${uuid} 仍占用微信包体`);
}
for(const [bundle,config,art,extension,stage] of [
  ['art-world',worldConfig,'black-wind-fortress','.jpg','第二关'],['art-sprites',spriteConfig,'xuanfeng-tiger','.png','第二关'],
  ['art-world',worldConfig,'chixiao-sky-arena','.jpg','第三关'],['art-sprites',spriteConfig,'chixiao-dragon','.png','第三关'],
  ['art-world',worldConfig,'chixia-demon-cavern','.jpg','第五关'],['art-sprites',spriteConfig,'bone-emperor','.png','第五关'],
  ['art-sprites',spriteConfig,'lava-hound','.png','第五关'],['art-sprites',spriteConfig,'infernal-guard','.png','第五关'],
  ['art-world',worldConfig,'ninefold-ancient-array','.jpg','第六关'],['art-sprites',spriteConfig,'tianshu-golem','.png','第六关'],
  ['art-sprites',spriteConfig,'astral-sentinel','.png','第六关'],['art-sprites',spriteConfig,'void-hound','.png','第六关'],
  ['art-world',worldConfig,'thunder-abyss-arena','.jpg','第七关'],['art-sprites',spriteConfig,'heavenly-thunder-kun','.png','第七关'],
  ['art-world',worldConfig,'guixu-gate-arena','.jpg','第八关'],['art-sprites',spriteConfig,'formless-lord','.png','第八关'],
  ['art-sprites',spriteConfig,'formless-lord-rage','.png','第八关'],
]){
  assert.ok(Object.values(config.paths).some(entry=>entry[0]===`${art}/texture`),`${art}: ${stage}纹理路径未登记`);
  const uuid=JSON.parse(readFileSync(resolve(`assets/gameplay-art/${bundle==='art-world'?'world':'sprites'}/${art}${extension}.meta`),'utf8')).uuid;
  assert.ok(existsSync(join(output,'subpackages',bundle,'native',uuid.slice(0,2),uuid+extension)),`${art}: ${stage}原生图片缺失`);
}
for(const art of ['vfx-tiger-claw','vfx-tiger-roar','vfx-dragon-flame','vfx-dragon-orb','vfx-bone-spikes','vfx-bone-lantern','vfx-lava-fissure','vfx-ancient-lightning','vfx-ancient-curse','vfx-ancient-array','vfx-thunder-strike','vfx-thunder-vortex','vfx-thunder-wave','vfx-celestial-sword','vfx-celestial-wheel','vfx-void-corruption']){
  assert.ok(Object.values(spriteConfig.paths).some(entry=>entry[0]===`${art}/texture`),`${art}: BOSS 技能纹理未登记到微信分包`);
  const uuid=JSON.parse(readFileSync(resolve(`assets/gameplay-art/sprites/${art}.png.meta`),'utf8')).uuid;
  assert.ok(existsSync(join(output,'subpackages/art-sprites/native',uuid.slice(0,2),uuid+'.png')),`${art}: BOSS 技能原生图片缺失`);
}
console.log('PASS BOSS skill art: 16 张实体彩绘技能图均在微信分包中');
const explorationArt = [
  ...['qingyun', 'forest', 'ruins', 'abyss', 'moonwood', 'ancient-array', 'thunder-sea', 'heaven-gate'].map(region => `exploration-${region}`),
  'exploration-ornaments', 'exploration-artifacts', 'disciple-equipment-atlas',
  ...Array.from({ length: 36 }, (_, i) => `exploration-portraits/p${String(i + 1).padStart(2, '0')}`),
];
for (const art of explorationArt) {
  assert.ok(Object.values(worldConfig.paths).some(entry => entry[0] === `${art}/texture`),
    `${art}: 探索纹理未登记到微信分包`);
  const image = Object.entries(worldConfig.paths).find(([, entry]) => entry[0] === art);
  assert.ok(image, `${art}: 探索纹理缺少原生图片登记`);
  // Creator release manifests shorten UUIDs to two hex digits plus 20 base64 characters.
  const encodedUuid = worldConfig.uuids[Number(image[0])];
  const hex = encodedUuid.length === 22
    ? encodedUuid.slice(0, 2) + Buffer.from(encodedUuid.slice(2), 'base64').toString('hex')
    : encodedUuid.replaceAll('-', '');
  assert.match(hex, /^[0-9a-f]{32}$/i, `${art}: 图片 UUID 无效`);
  const uuid = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  const extension = /^exploration-(qingyun|forest|ruins|abyss|moonwood|ancient-array|thunder-sea|heaven-gate)$/.test(art) ? '.jpg' : '.png';
  assert.ok(existsSync(join(worldRoot, worldConfig.nativeBase, hex.slice(0, 2), uuid + extension)),
    `${art}: 微信探索分包缺少对应原生图片`);
}
console.log('PASS world art: 八张地图、36 张独立透明立绘、探索图集及装备属性图集均已登记并包含对应原生图片');
