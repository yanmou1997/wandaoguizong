// Encode approved, text-free generated landscapes for the art-world bundle.
// This changes only the storage format; composition and dimensions stay intact.
// Usage: QINGYUN_SHARP=<sharp package path> node tools/pack-exploration-art.cjs <source folder>
const fs = require('node:fs');
const path = require('node:path');
const {randomUUID} = require('node:crypto');
const sharp = require(process.env.QINGYUN_SHARP || 'sharp');
const source = process.argv[2];
if (!source) throw new Error('Pass the folder containing the four approved generated PNG files.');
const target = path.resolve(__dirname, '../assets/gameplay-art/world');
const sources = {
  qingyun: 'exec-f3bb0917-2c8f-4015-a1ad-d9a71fb0c045.png',
  forest: 'exec-2b917550-583d-4539-b6c9-2b8516644f23.png',
  ruins: 'exec-b31f5476-f699-478d-b1a8-1fef405da75e.png',
  abyss: 'exec-f34f2399-212c-46f1-a8c0-38ec20fa828d.png',
};
async function main() {
  fs.mkdirSync(target, {recursive: true});
  for (const [region, filename] of Object.entries(sources)) {
    const name = 'exploration-' + region, output = path.join(target, name + '.jpg');
    const image = sharp(path.resolve(source, filename));
    const {width, height} = await image.metadata();
    await image.jpeg({quality: 88, mozjpeg: true, chromaSubsampling: '4:2:0'}).toFile(output);
    const metaFile = output + '.meta';
    const uuid = fs.existsSync(metaFile) ? JSON.parse(fs.readFileSync(metaFile, 'utf8')).uuid : randomUUID();
    const meta = {
      ver: '1.0.27', importer: 'image', imported: true, uuid, files: ['.json', '.jpg'],
      subMetas: {
        '6c48a': {
          importer: 'texture', uuid: uuid + '@6c48a', displayName: name, id: '6c48a', name: 'texture',
          userData: {
            wrapModeS: 'clamp-to-edge', wrapModeT: 'clamp-to-edge', minfilter: 'linear',
            magfilter: 'linear', mipfilter: 'none', anisotropy: 0, isUuid: true,
            imageUuidOrDatabaseUri: uuid, visible: false,
          },
          ver: '1.0.22', imported: true, files: ['.json'], subMetas: {},
        },
      },
      userData: {type: 'texture', fixAlphaTransparencyArtifacts: false, hasAlpha: false, redirect: uuid + '@6c48a'},
    };
    fs.writeFileSync(metaFile, JSON.stringify(meta, null, 2) + '\n');
    console.log(`${name}: ${width} x ${height}, ${fs.statSync(output).size} bytes`);
  }
}
main().catch(error => {console.error(error); process.exitCode = 1;});
