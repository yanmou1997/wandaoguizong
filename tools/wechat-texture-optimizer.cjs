const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');

const bundleNames = ['art-home', 'art-world', 'art-sprites', 'art-furnace'];
const imageExtension = /\.(png|jpe?g)$/i;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

function filesIn(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name))
    .flatMap(entry => entry.isDirectory() ? filesIn(path.join(directory, entry.name)) : [path.join(directory, entry.name)]);
}

/** Resolve every generated image before writing; compressed native files are never encoding inputs. */
function planTextures({project, output, rules = []}) {
  const sourceByUuid = new Map();
  const sourceByPath = new Map();
  for (const bundle of bundleNames) {
    const root = path.join(project, 'assets/gameplay-art', bundle.slice(4));
    for (const source of filesIn(root).filter(file => imageExtension.test(file))) {
      const meta = source + '.meta';
      if (!fs.existsSync(meta)) throw new Error('Source texture metadata missing: ' + source);
      const {uuid} = JSON.parse(fs.readFileSync(meta, 'utf8'));
      if (typeof uuid !== 'string' || !uuid) throw new Error('Source texture UUID missing: ' + meta);
      const key = bundle + '/' + uuid.toLowerCase();
      if (sourceByUuid.has(key)) throw new Error('Duplicate source texture UUID: ' + uuid);
      const texture = {bundle, source, uuid, rule: null, targets: []};
      sourceByUuid.set(key, texture);
      sourceByPath.set(path.resolve(source), texture);
    }
  }
  for (const rule of rules) {
    const source = path.resolve(project, 'assets/gameplay-art', rule.bundle, rule.name + rule.extension);
    const texture = sourceByPath.get(source);
    if (!texture) throw new Error('Required source texture missing: ' + source);
    texture.rule = rule;
  }
  for (const root of ['assets', 'subpackages']) {
    for (const bundle of bundleNames) {
      for (const native of filesIn(path.join(output, root, bundle, 'native')).filter(file => imageExtension.test(file))) {
        const extension = path.extname(native);
        const uuid = path.basename(native, extension).toLowerCase();
        const texture = sourceByUuid.get(bundle + '/' + uuid);
        if (!texture) throw new Error('No trusted source texture for ' + native + '; rebuild or restore its source and .meta before optimizing.');
        if (extension.toLowerCase() !== path.extname(texture.source).toLowerCase()) {
          throw new Error('Source and built texture formats differ: ' + native);
        }
        texture.targets.push(native);
      }
    }
  }
  for (const texture of sourceByUuid.values()) {
    if (texture.rule && !texture.targets.length) throw new Error('Missing built texture: ' + texture.rule.name);
  }
  return [...sourceByUuid.values()].filter(texture => texture.targets.length);
}

async function optimizeTextures({project, output, sharp, rules = [], minimumBytes = 100000,
  png = {palette: true, colours: 256, quality: 85, effort: 10, dither: 0},
  jpeg = {quality: 65, mozjpeg: true}, log = console.log}) {
  project = path.resolve(project);
  output = path.resolve(output);
  const textures = planTextures({project, output, rules});
  const rows = [];
  for (const {source, rule, targets} of textures) {
    const original = fs.readFileSync(source);
    const metadata = await sharp(original).metadata();
    let encoded = original, encoding = {format: 'original'};
    // Eligibility depends on the source, not on the previous run's compressed output size.
    if (rule || original.length >= minimumBytes) {
      const format = path.extname(source).toLowerCase() === '.png' ? 'png' : 'jpeg';
      const options = rule?.options ?? (format === 'png' ? png : jpeg);
      const input = rule?.width ? sharp(original).resize({width: rule.width}) : sharp(original);
      const candidate = await input[format](options).toBuffer();
      const compressed = await sharp(candidate).metadata();
      const validSize = rule?.width
        ? compressed.width === rule.width && Math.abs(compressed.width / compressed.height - metadata.width / metadata.height) <= .001
        : compressed.width === metadata.width && compressed.height === metadata.height;
      if (!validSize || compressed.hasAlpha !== metadata.hasAlpha) {
        throw new Error('Texture dimensions or alpha channel changed: ' + source);
      }
      if (rule && candidate.length >= original.length) throw new Error('Texture encoding did not reduce size: ' + rule.name);
      if (candidate.length < original.length) {
        encoded = candidate;
        encoding = {format, ...options, ...(rule?.width ? {width: rule.width} : {})};
      }
    }
    const compressed = await sharp(encoded).metadata();
    for (const native of targets) {
      // Recreate from the current source even when it is now too small to compress or encoding is larger.
      // This also repairs an older optimizer's output without compounding its lossy encoding.
      if (!fs.readFileSync(native).equals(encoded)) fs.writeFileSync(native, encoded);
      const row = {name: rule?.name ?? path.relative(output, native), source: path.relative(project, source),
        native: path.relative(output, native), width: compressed.width, height: compressed.height, encoding,
        sourceBytes: original.length, encodedBytes: encoded.length, sourceSha256: hash(original), encodedSha256: hash(encoded)};
      rows.push(row);
      if (encoded.length < original.length) log(`${row.name}: ${row.sourceBytes} -> ${row.encodedBytes} bytes (${row.width} x ${row.height})`);
    }
  }
  return rows;
}

module.exports = {optimizeTextures, planTextures};
