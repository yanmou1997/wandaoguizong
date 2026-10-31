// Optimize only generated WeChat textures; source artwork and Cocos UUIDs stay intact.
// QINGYUN_SHARP may point to a bundled sharp package when it is not installed locally.
const fs = require('node:fs');
const path = require('node:path');
const sharp = require(process.env.QINGYUN_SHARP || 'sharp');
const {optimizeTextures} = require('./wechat-texture-optimizer.cjs');

const project = path.resolve(__dirname, '..');
const output = path.resolve(process.argv[2] || path.join(project, 'build/wechatgame'));
const textures = {
  home: ['backgrounds/disciple-landscape', 'character/breakthrough-cultivator', 'alchemy/alchemy-items-v3', 'ui/home-header-v3', 'ui/recruit-plaque-v3', 'ui/friend-ranking-atlas-v1'],
  sprites: ['sprites-cutout', 'enemy-atlas', 'combat-ink-atlas', 'chixiao-dragon', 'xuanfeng-tiger', 'bone-emperor', 'lava-hound', 'infernal-guard', 'tianshu-golem', 'astral-sentinel', 'void-hound', 'heavenly-thunder-kun', 'formless-lord', 'formless-lord-rage'],
  world: ['exploration-artifacts', 'exploration-ornaments'],
};

async function main() {
  const rules = [];
  for (const [bundle, names] of Object.entries(textures)) {
    for (const name of names) {
      const ui = name.startsWith('ui/');
      const ranking = name === 'ui/friend-ranking-atlas-v1';
      const colours = ranking ? 256 : ui ? 128 : 256, quality = ranking ? 100 : ui ? 82 : 100, dither = ui ? 0 : 1;
      rules.push({bundle, name, extension: '.png', options: {palette: true, colours, quality, effort: 10, dither, compressionLevel: 9}});
    }
  }
  const worldScenes = ['arena-ground', 'chixiao-sky-arena', 'exploration-forest', 'exploration-qingyun', 'exploration-abyss', 'exploration-ruins', 'black-wind-fortress', 'moon-forest', 'ninefold-ancient-array', 'chixia-demon-cavern', 'guixu-gate-arena'];
  const newExplorationScenes = ['exploration-moonwood', 'exploration-ancient-array', 'exploration-thunder-sea', 'exploration-heaven-gate'];
  for (const name of [...worldScenes, ...newExplorationScenes]) {
    const expanded = newExplorationScenes.includes(name),quality = expanded ? 40 : 45;
    rules.push({bundle: 'world', name, extension: '.jpg', options: {quality, mozjpeg: true}, ...(expanded ? {width: 640} : {})});
  }
  const rows = await optimizeTextures({project, output, sharp, rules});
  const version = JSON.parse(fs.readFileSync(path.join(project, 'package.json'), 'utf8')).version;
  const report = path.resolve(process.argv[3] || path.join(project, 'temp/logs', `wechat-textures-${version}.json`));
  fs.mkdirSync(path.dirname(report), {recursive: true});
  fs.writeFileSync(report, JSON.stringify({version, input: 'Source artwork resolved by .meta UUID; never previously compressed build output', encoding: 'PNG palette; scenic JPEG quality 45; new exploration JPEG width 640 quality 40; other JPEG quality 65', textures: rows}, null, 2) + '\n');
  console.log(`Processed ${rows.length} built textures; saved ${(rows.reduce((n, r) => n + r.sourceBytes - r.encodedBytes, 0) / 1024 / 1024).toFixed(2)} MiB from source artwork.`);
}
main().catch(error => {console.error(error); process.exitCode = 1;});
