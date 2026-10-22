// Optimize only generated WeChat textures; source artwork and Cocos UUIDs stay intact.
// QINGYUN_SHARP may point to a bundled sharp package when it is not installed locally.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const sharp = require(process.env.QINGYUN_SHARP || 'sharp');

const project = path.resolve(__dirname, '..');
const output = path.resolve(process.argv[2] || path.join(project, 'build/wechatgame'));
const textures = {
  home: ['backgrounds/disciple-landscape', 'character/breakthrough-cultivator', 'alchemy/alchemy-items-v3', 'ui/home-header-v3', 'ui/recruit-plaque-v3'],
  sprites: ['sprites-cutout', 'enemy-atlas', 'combat-ink-atlas', 'chixiao-dragon', 'xuanfeng-tiger', 'bone-emperor', 'lava-hound', 'infernal-guard', 'tianshu-golem', 'astral-sentinel', 'void-hound', 'heavenly-thunder-kun', 'formless-lord', 'formless-lord-rage'],
  world: ['exploration-artifacts', 'exploration-ornaments'],
};

async function main() {
  const rows = [];
  for (const [bundle, names] of Object.entries(textures)) {
    for (const name of names) {
      const source = path.join(project, 'assets/gameplay-art', bundle, name + '.png');
      const {uuid} = JSON.parse(fs.readFileSync(source + '.meta', 'utf8'));
      const relative = path.join('art-' + bundle, 'native', uuid.slice(0, 2), uuid + '.png');
      const native = ['subpackages', 'assets'].map(root => path.join(output, root, relative)).find(file => fs.existsSync(file));
      if (!native) throw new Error('Missing built texture: ' + name);
      const original = fs.readFileSync(source);
      const metadata = await sharp(original).metadata();
      const ui = name.startsWith('ui/');
      const colours = ui ? 128 : 256, quality = ui ? 82 : 100, dither = ui ? 0 : 1;
      const encoded = await sharp(original).png({palette: true, colours, quality, effort: 10, dither, compressionLevel: 9}).toBuffer();
      const compressed = await sharp(encoded).metadata();
      if (metadata.width !== compressed.width || metadata.height !== compressed.height || metadata.hasAlpha !== compressed.hasAlpha) {
        throw new Error('Texture dimensions or alpha channel changed: ' + name);
      }
      if (encoded.length >= original.length) throw new Error('Texture encoding did not reduce size: ' + name);
      fs.writeFileSync(native, encoded);
      const row = {name, colours, quality, dither, source: path.relative(project, source), native: path.relative(output, native), width: metadata.width, height: metadata.height,
        sourceBytes: original.length, encodedBytes: encoded.length, sourceSha256: createHash('sha256').update(original).digest('hex'), encodedSha256: createHash('sha256').update(encoded).digest('hex')};
      rows.push(row);
      console.log(`${name}: ${row.sourceBytes} -> ${row.encodedBytes} bytes (${row.width} x ${row.height})`);
    }
  }
  const worldScenes = ['gameplay-atlas', 'arena-ground', 'chixiao-sky-arena', 'exploration-forest', 'exploration-qingyun', 'exploration-abyss', 'exploration-ruins', 'black-wind-fortress', 'moon-forest', 'ninefold-ancient-array', 'chixia-demon-cavern', 'guixu-gate-arena'];
  const newExplorationScenes = ['exploration-moonwood', 'exploration-ancient-array', 'exploration-thunder-sea', 'exploration-heaven-gate'];
  for (const name of [...worldScenes, ...newExplorationScenes]) {
    const source = path.join(project, 'assets/gameplay-art/world', name + '.jpg');
    const {uuid} = JSON.parse(fs.readFileSync(source + '.meta', 'utf8'));
    const relative = path.join('art-world', 'native', uuid.slice(0, 2), uuid + '.jpg');
    const native = ['subpackages', 'assets'].map(root => path.join(output, root, relative)).find(file => fs.existsSync(file));
    if (!native) throw new Error('Missing built JPEG: ' + name);
    const original = fs.readFileSync(source);
    const metadata = await sharp(original).metadata();
    const expanded = newExplorationScenes.includes(name),quality = expanded ? 40 : 45;
    const encoded = await (expanded ? sharp(original).resize({width: 640}) : sharp(original)).jpeg({quality, mozjpeg: true}).toBuffer();
    const compressed = await sharp(encoded).metadata();
    if ((expanded ? compressed.width !== 640 || Math.abs(compressed.width / compressed.height - metadata.width / metadata.height) > .001 : metadata.width !== compressed.width || metadata.height !== compressed.height) || encoded.length >= original.length) throw new Error('JPEG optimization failed: ' + name);
    fs.writeFileSync(native, encoded);
    rows.push({name, quality, source: path.relative(project, source), native: path.relative(output, native), width: compressed.width, height: compressed.height,
      sourceBytes: original.length, encodedBytes: encoded.length, sourceSha256: createHash('sha256').update(original).digest('hex'), encodedSha256: createHash('sha256').update(encoded).digest('hex')});
    console.log(`${name}: ${original.length} -> ${encoded.length} bytes (${compressed.width} x ${compressed.height})`);
  }
  const optimized = new Set(rows.map(row => path.resolve(output, row.native)));
  const visit = async directory => {
    if (!fs.existsSync(directory)) return;
    for (const item of fs.readdirSync(directory, {withFileTypes: true})) {
      const native = path.join(directory, item.name);
      if (item.isDirectory()) { await visit(native); continue; }
      if (optimized.has(native) || !/\.(png|jpe?g)$/i.test(item.name) || fs.statSync(native).size < 100000) continue;
      const original = fs.readFileSync(native);
      const metadata = await sharp(original).metadata();
      const encoded = item.name.toLowerCase().endsWith('.png')
        ? await sharp(original).png({palette: true, colours: 256, quality: 85, effort: 10, dither: 0}).toBuffer()
        : await sharp(original).jpeg({quality: 65, mozjpeg: true}).toBuffer();
      const compressed = await sharp(encoded).metadata();
      if (metadata.width !== compressed.width || metadata.height !== compressed.height || metadata.hasAlpha !== compressed.hasAlpha || encoded.length >= original.length) continue;
      fs.writeFileSync(native, encoded);
      const row = {name: path.relative(output, native), native: path.relative(output, native), width: metadata.width, height: metadata.height,
        sourceBytes: original.length, encodedBytes: encoded.length, sourceSha256: createHash('sha256').update(original).digest('hex'), encodedSha256: createHash('sha256').update(encoded).digest('hex')};
      rows.push(row);
      console.log(`${row.name}: ${row.sourceBytes} -> ${row.encodedBytes} bytes`);
    }
  };
  for (const root of ['assets', 'subpackages'])
    for (const bundle of ['art-home', 'art-world', 'art-sprites', 'art-furnace']) await visit(path.join(output, root, bundle, 'native'));
  const version = JSON.parse(fs.readFileSync(path.join(project, 'package.json'), 'utf8')).version;
  const report = path.resolve(process.argv[3] || path.join(project, 'temp/logs', `wechat-textures-${version}.json`));
  fs.mkdirSync(path.dirname(report), {recursive: true});
  fs.writeFileSync(report, JSON.stringify({version, encoding: 'PNG palette; scenic JPEG quality 45; new exploration JPEG width 640 quality 40; other JPEG quality 65', textures: rows}, null, 2) + '\n');
  console.log(`Optimized ${rows.length} built textures; saved ${(rows.reduce((n, r) => n + r.sourceBytes - r.encodedBytes, 0) / 1024 / 1024).toFixed(2)} MiB.`);
}
main().catch(error => {console.error(error); process.exitCode = 1;});
