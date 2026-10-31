const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const sharp = require(process.env.QINGYUN_SHARP || 'sharp');
const {optimizeTextures} = require('./wechat-texture-optimizer.cjs');

async function noisyImage(seed, format, width = 384, height = 384) {
  const channels = format === 'png' ? 4 : 3;
  const pixels = Buffer.alloc(width * height * channels);
  let state = seed;
  for (let i = 0; i < pixels.length; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    pixels[i] = state >>> 24;
  }
  const input = sharp(pixels, {raw: {width, height, channels}});
  return format === 'png' ? input.png({compressionLevel: 1}).toBuffer() : input.jpeg({quality: 98}).toBuffer();
}

async function main() {
  const temp = path.resolve(__dirname, '../temp');
  fs.mkdirSync(temp, {recursive: true});
  const fixture = fs.mkdtempSync(path.join(temp, 'wechat-texture-idempotence-'));
  const output = path.join(fixture, 'build/wechatgame');
  const sources = [];
  const add = (bundle, name, uuid, bytes, root = 'assets') => {
    const source = path.join(fixture, 'assets/gameplay-art', bundle, name);
    const native = path.join(output, root, 'art-' + bundle, 'native', uuid.slice(0, 2), uuid + path.extname(name));
    fs.mkdirSync(path.dirname(source), {recursive: true});
    fs.mkdirSync(path.dirname(native), {recursive: true});
    fs.writeFileSync(source, bytes);
    fs.writeFileSync(source + '.meta', JSON.stringify({uuid}));
    fs.writeFileSync(native, bytes);
    sources.push(source);
    return {source, native};
  };
  try {
    const jpgBytes = await noisyImage(31, 'jpeg');
    const pngBytes = await noisyImage(73, 'png');
    assert.ok(jpgBytes.length > 100000 && pngBytes.length > 100000, 'fixtures exercise the real source-size threshold');
    const portrait = add('home', 'backgrounds/home.jpg', '11111111-1111-4111-8111-111111111111', jpgBytes);
    const alpha = add('sprites', 'effect.png', '22222222-2222-4222-8222-222222222222', pngBytes, 'subpackages');
    const map = add('world', 'map.jpg', '33333333-3333-4333-8333-333333333333', jpgBytes, 'subpackages');
    const duplicate = portrait.native.replace(path.join('assets', 'art-home'), path.join('subpackages', 'art-home'));
    fs.mkdirSync(path.dirname(duplicate), {recursive: true});
    fs.writeFileSync(duplicate, await sharp(jpgBytes).jpeg({quality: 20}).toBuffer());
    const rules = [{bundle: 'world', name: 'map', extension: '.jpg', width: 128, options: {quality: 40, mozjpeg: true}}];
    const run = overrides => optimizeTextures({project: fixture, output, sharp, rules, log() {}, ...overrides});
    const originals = sources.map(source => fs.readFileSync(source));
    const first = await run();
    const snapshots = first.map(row => fs.readFileSync(path.join(output, row.native)));
    const expectedJpg = await sharp(jpgBytes).jpeg({quality: 65, mozjpeg: true}).toBuffer();
    assert.ok(expectedJpg.length < 100000, 'first compression crosses the old native-size cutoff');
    assert.deepEqual(fs.readFileSync(portrait.native), expectedJpg, 'generic JPEG is encoded directly from source');
    assert.deepEqual(fs.readFileSync(duplicate), expectedJpg, 'assets and subpackages copies share trusted source');
    assert.deepEqual(fs.readFileSync(map.native), await sharp(jpgBytes).resize({width: 128}).jpeg(rules[0].options).toBuffer());
    assert.equal((await sharp(alpha.native).metadata()).hasAlpha, true, 'generic PNG retains transparency');
    const second = await run();
    assert.deepEqual(second, first, 'report hashes, source sizes and parameters are stable across repeated runs');
    second.forEach((row, i) => assert.deepEqual(fs.readFileSync(path.join(output, row.native)), snapshots[i], 'all native bytes are idempotent'));
    sources.forEach((source, i) => assert.deepEqual(fs.readFileSync(source), originals[i], 'optimization never modifies artwork'));

    const updatedJpg = await noisyImage(47, 'jpeg');
    fs.writeFileSync(portrait.source, updatedJpg);
    await run();
    const expectedUpdated = await sharp(updatedJpg).jpeg({quality: 65, mozjpeg: true}).toBuffer();
    assert.notDeepEqual(expectedUpdated, expectedJpg);
    assert.deepEqual(fs.readFileSync(portrait.native), expectedUpdated, 'changed source regenerates even after native fell below the threshold');
    await run({jpeg: {quality: 40, mozjpeg: true}});
    assert.deepEqual(fs.readFileSync(portrait.native), await sharp(updatedJpg).jpeg({quality: 40, mozjpeg: true}).toBuffer(), 'changed parameters use source, not previous output');

    const small = await noisyImage(91, 'jpeg', 24, 24);
    fs.writeFileSync(portrait.source, small);
    await run();
    assert.deepEqual(fs.readFileSync(portrait.native), small, 'newly small source replaces stale encoded output without recompression');
    assert.deepEqual(fs.readFileSync(duplicate), small);
    rules[0] = {...rules[0], width: 192, options: {quality: 55, mozjpeg: true}};
    await run();
    assert.deepEqual(fs.readFileSync(map.native), await sharp(jpgBytes).resize({width: 192}).jpeg(rules[0].options).toBuffer(), 'explicit resize and encoding updates regenerate from source');

    const unknown = path.join(output, 'assets/art-home/native/44/44444444-4444-4444-8444-444444444444.jpg');
    fs.mkdirSync(path.dirname(unknown), {recursive: true});
    fs.writeFileSync(unknown, jpgBytes);
    const beforeFailure = fs.readFileSync(portrait.native);
    fs.writeFileSync(portrait.source, updatedJpg);
    await assert.rejects(run(), /No trusted source texture/, 'unmapped generated textures cannot become lossy inputs');
    assert.deepEqual(fs.readFileSync(unknown), jpgBytes);
    assert.deepEqual(fs.readFileSync(portrait.native), beforeFailure, 'source resolution fails before any generated files are changed');
    fs.unlinkSync(unknown);
    fs.unlinkSync(alpha.source);
    await assert.rejects(run(), /No trusted source texture/, 'a missing source cannot silently reuse generated art');
    fs.writeFileSync(alpha.source, pngBytes);
    await assert.rejects(run({rules: [...rules, {bundle: 'home', name: 'missing', extension: '.jpg'}]}), /Required source texture missing/);
    fs.unlinkSync(map.native);
    await assert.rejects(run(), /Missing built texture: map/);
    console.log('PASS WeChat textures: byte-identical reruns; source and parameter updates; source-size threshold; alpha and resize; both package locations; source provenance preflight.');
  } finally {
    const resolved = fs.realpathSync(fixture);
    const tempRoot = fs.realpathSync(temp);
    assert.ok(resolved.startsWith(tempRoot + path.sep) && path.basename(resolved).startsWith('wechat-texture-idempotence-'));
    fs.rmSync(resolved, {recursive: true, force: true});
  }
}

main().catch(error => {console.error(error); process.exitCode = 1;});
