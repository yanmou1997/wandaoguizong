// Re-encode only generated WeChat PNGs; source artwork and Cocos UUIDs stay intact.
// QINGYUN_SHARP may point to a bundled sharp package when it is not installed locally.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const sharp = require(process.env.QINGYUN_SHARP || 'sharp');

const project = path.resolve(__dirname, '..');
const output = path.resolve(process.argv[2] || path.join(project, 'build/wechatgame'));
const textures = {
  home: ['character/breakthrough-cultivator', 'alchemy/alchemy-items-v3'],
  sprites: ['sprites-cutout', 'enemy-atlas', 'combat-ink-atlas'],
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
      const encoded = await sharp(original).png({palette: true, colours: 256, quality: 100, effort: 10, dither: 1, compressionLevel: 9}).toBuffer();
      const compressed = await sharp(encoded).metadata();
      if (metadata.width !== compressed.width || metadata.height !== compressed.height || metadata.hasAlpha !== compressed.hasAlpha) {
        throw new Error('Texture dimensions or alpha channel changed: ' + name);
      }
      if (encoded.length >= original.length) throw new Error('Texture encoding did not reduce size: ' + name);
      fs.writeFileSync(native, encoded);
      const row = {name, source: path.relative(project, source), native: path.relative(output, native), width: metadata.width, height: metadata.height,
        sourceBytes: original.length, encodedBytes: encoded.length, sourceSha256: createHash('sha256').update(original).digest('hex'), encodedSha256: createHash('sha256').update(encoded).digest('hex')};
      rows.push(row);
      console.log(`${name}: ${row.sourceBytes} -> ${row.encodedBytes} bytes (${row.width} x ${row.height})`);
    }
  }
  const version = JSON.parse(fs.readFileSync(path.join(project, 'package.json'), 'utf8')).version;
  const report = path.resolve(process.argv[3] || path.join(project, 'temp/logs', `wechat-textures-${version}.json`));
  fs.mkdirSync(path.dirname(report), {recursive: true});
  fs.writeFileSync(report, JSON.stringify({version, encoding: 'PNG palette 256, dither 1, unchanged dimensions', textures: rows}, null, 2) + '\n');
  console.log(`Optimized ${rows.length} built textures; saved ${(rows.reduce((n, r) => n + r.sourceBytes - r.encodedBytes, 0) / 1024 / 1024).toFixed(2)} MiB.`);
}
main().catch(error => {console.error(error); process.exitCode = 1;});
