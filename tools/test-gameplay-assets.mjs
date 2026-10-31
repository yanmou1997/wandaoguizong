import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `
export * from './assets/scripts/app/GameplayAssets';
export * from './assets/scripts/home/HomeController';
export * from './assets/scripts/disciple/DiscipleAppearance';
export * from './assets/scripts/rogue/PathRun';
export * from './assets/scripts/rogue/PathCombatView';
export * from './assets/scripts/rogue/BossSkillVfx';
export * from './assets/scripts/rogue/FinalDungeonVfx';
export * from './assets/scripts/rogue/DungeonConfig';
`, resolveDir: process.cwd()}, bundle: true, format: 'esm', platform: 'node', write: false, tsconfig: 'tsconfig.check.json'});
const m = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const fresh = () => {
  const saved = new Map();
  const home = new m.HomeController(1334, 185, 65, {getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value)});
  home.tutorialStage = 5;
  return home;
};
const act = (home, action) => {home.lockUntil = 0; home.activate(action);};
const registry = new Map();
for (const [bundle, assets] of Object.entries(m.GAMEPLAY_ASSETS)) for (const asset of assets) {
  assert.ok(!registry.has(asset.name), 'duplicate image name: ' + asset.name);
  registry.set(asset.name, {bundle, ...asset});
  const base = resolve('assets/gameplay-art', bundle.slice(4), asset.path.replace(/\/(texture|spriteFrame)$/, ''));
  assert.ok(['.png', '.jpg', '.jpeg'].some(ext => existsSync(base + ext) && existsSync(base + ext + '.meta')), 'registered image has no source: ' + asset.name);
}
let layouts = 0;
const checkLayout = (home, context, items = home.layout()) => {
  layouts++;
  const visible = m.visibleAssets(items);
  const names = new Set([...m.HOME_ASSETS, ...m.moduleAssets(home.screen, home), ...visible]);
  for (const name of names) assert.ok(registry.has(name), `${context}: unregistered image ${name}`);
  for (const item of items) {
    if (item.image) assert.ok(visible.includes(item.image), `${context}: visible image omitted ${item.id}`);
    if (item.skin) assert.ok(visible.includes('ui' + item.skin[0].toUpperCase() + item.skin.slice(1)), `${context}: skin omitted ${item.id}`);
    if (item.kind === 'icon' && item.icon === 'stone') assert.ok(visible.includes('alchemyItems'), `${context}: painted stone icon has an implicit atlas dependency`);
    if (item.kind === 'icon' && item.icon === 'herb') assert.ok(visible.includes('spiritHerb'), `${context}: painted herb icon has an implicit image dependency`);
  }
  return names;
};

// Opening demand is restricted to its bundle and one portrait, even for a veteran save.
{
  const home = fresh();
  const names = checkLayout(home, 'home');
  assert.deepEqual([...new Set([...names].map(name => registry.get(name).bundle))], ['art-home']);
  assert.deepEqual(m.moduleAssets('home', home).filter(name => /Portrait\d+$/.test(name)), ['disciplePortrait1']);
  assert.ok(names.size < 12, 'opening must not accidentally warm every page');
  const owned = home.disciples.state.disciples.map(m.disciplePortrait).sort();
  for (const screen of ['disciple', 'alchemy', 'exploration', 'dungeon']) {
    home.screen = screen;
    const warm = m.moduleAssets(screen, home);
    assert.deepEqual(warm.filter(name => /^disciplePortrait\d+$/.test(name)).sort(), owned, `${screen}: warm only owned portraits`);
    assert.deepEqual(warm.filter(name => /^explorePortrait\d+$/.test(name)).sort(), screen === 'exploration' ? owned.map(name => name.replace('disciplePortrait', 'explorePortrait')).sort() : [], `${screen}: no unrelated exploration portraits`);
    checkLayout(home, screen);
  }
}

// Detail/training/breakthrough layouts and all chooser types use the assigned identity.
{
 const home=fresh();home.activate('friends:open');
 const names=checkLayout(home,'friend ranking');
 assert.ok(names.has('friendRankingAtlas'),'the board warms its own ornament atlas');
 assert.ok(!m.HOME_ASSETS.includes('friendRankingAtlas'),'the ornamental atlas does not enlarge startup demand');
}
for (const height of [1125, 1334, 1624]) {
  const home = fresh(); home.height = height; home.screen = 'disciple';
  for (const disciple of home.disciples.state.disciples) {
    home.selectedId = disciple.id; checkLayout(home, 'detail/' + disciple.id);
    home.selectedId = ''; home.training = true; home.trainingId = disciple.id;
    checkLayout(home, 'training/' + disciple.id);
    home.breakthroughOpen = true; checkLayout(home, 'breakthrough/' + disciple.id);
    home.breakthroughOpen = false; home.training = false;
  }
  for (const [screen, kind] of [['disciple', 'cultivation'], ['alchemy', 'alchemist'], ['exploration', 'squad'], ['dungeon', 'formation']]) {
    home.screen = screen; home.picker = {kind, slot: 0, page: 0, at: 0};
    const items = home.layout();
    assert.ok(items.some(item => item.id.startsWith('picker-')), 'chooser is actually rendered: ' + kind);
    checkLayout(home, 'picker/' + kind, items);
    home.picker = null;
  }
}

// New offers have portraits outside the owned set; visible demand must add them before confirmation.
{
  const home = fresh(); act(home, 'recruit');
  assert.equal(home.modal?.kind, 'recruit');
  const offers = home.disciples.candidates();
  const owned = new Set(home.disciples.state.disciples.map(m.disciplePortrait));
  for (const [index, offer] of offers.entries()) {
    act(home, 'candidate:' + index);
    const visible = m.visibleAssets(home.layout());
    const portrait = m.disciplePortrait(offer);
    assert.ok(!owned.has(portrait));
    assert.ok(visible.includes(portrait), 'selected candidate portrait is added from the dialog');
    checkLayout(home, 'candidate/' + index);
  }
  checkLayout(home, 'recruit');
  act(home, 'candidate:2'); act(home, 'confirm-recruit');
  assert.equal(home.modal?.kind, 'result');
  assert.ok(checkLayout(home, 'recruit result').has(m.disciplePortrait(offers[2])));
  act(home, 'view-recruited'); checkLayout(home, 'recruited training');
}

// Eight selected maps and routes never warm all map backgrounds together.
for (let map = 0; map < 8; map++) for (let route = 0; route < 3; route++) {
  const home = fresh(); home.screen = 'exploration'; home.exploreMap = map; home.adventure.exploreRoute = route;
  const warm = m.moduleAssets('exploration', home);
  const backgrounds = warm.filter(name => /^exploration(Qingyun|Forest|Ruins|Abyss|Moonwood|AncientArray|ThunderSea|HeavenGate)$/.test(name));
  assert.equal(backgrounds.length, 1, `map ${map}: warm only the selected background`);
  const names = checkLayout(home, `exploration/${map}/${route}`);
  assert.ok(names.has(backgrounds[0]));
}

const bossImages = ['windTiger', 'chixiaoDragon', 'moonFoxAtlas', 'boneEmperor', 'tianshuGolem', 'heavenlyThunderKun', 'formlessLord', 'formlessLordRage'];
const effects = {
  foundation: ['tiger-pounce-warning', 'tiger-pounce-impact', 'tiger-roar-warning', 'tiger-roar-impact', 'tiger-phase'],
  golden_core: ['dragon-lane-warning', 'dragon-lane-impact', 'dragon-shadow-warning', 'dragon-orb-warning', 'dragon-impact'],
  spirit_transformation: ['bone-spike-warning', 'bone-spike-impact', 'bone-lantern-warning', 'bone-collapse-warning'],
  integration: ['ancient-pillar-warning', 'ancient-pillar-impact', 'ancient-curse'],
  tribulation: ['tribulation-vortex-warning', 'tribulation-vortex', 'tribulation-thunder-warning', 'tribulation-thunder-impact', 'tribulation-wave-warning', 'tribulation-wave-impact'],
  mahayana: ['final-strike-warning', 'final-rage'],
};
for (const [index, dungeonId] of m.DUNGEON_IDS.entries()) {
  const home = fresh(); home.screen = 'dungeon'; home.rogue.selectedDungeon = dungeonId;
  for (const start of [0, 2, 4]) {
    home.rogue.dungeonCarouselStart = start;
    for (const menu of ['setup', 'disciples', 'artifacts', 'pills', 'grow']) {
      home.rogue.menu = menu; checkLayout(home, `${dungeonId}/${start}/${menu}`);
    }
  }
  const warm = m.moduleAssets('dungeon', home);
  assert.deepEqual(warm.filter(name => bossImages.includes(name)), index === 0 ? [] : index === 7 ? ['formlessLord', 'formlessLordRage'] : [bossImages[index - 1]], `${dungeonId}: only selected boss art`);
  for (const disciple of home.disciples.state.disciples.slice(0, 2)) {
    const run = new m.PathRun({...home.rogue.store.snapshot(disciple.id), majorRealm: m.DUNGEONS[dungeonId].realm}, [], 11, () => .5, dungeonId);
    home.rogue.run = run;
    // A selection change must never replace the active encounter's dependencies.
    home.rogue.selectedDungeon = m.DUNGEON_IDS[(index + 1) % 8];
    const required = new Set(m.moduleAssets('dungeon', home));
    for (const kind of ['wolf', 'rat', 'bandit', 'archer', 'bear', 'elite', 'boss']) {
      const enemy = run.spawn(kind, 0); enemy.x = run.x + 20; enemy.y = run.y + 20; enemy.bornAt = -2;
    }
    run.time = 10; run.bossIntro = 0;
    for (const phase of [false, true]) {
      if (run.boss) run.boss.phaseShown = phase;
      const items = [...m.combatWorld(run, 1334), ...m.combatHud(run, 1334, 185)];
      checkLayout(home, `${dungeonId}/${disciple.path}/${phase}`, items);
      for (const name of m.visibleAssets(items)) assert.ok(required.has(name), `${dungeonId}: combat asset must be warmed before spawning: ${name}`);
    }
    for (const kind of effects[dungeonId] ?? []) {
      const items = m.bossSkillElements({active: true, id: 3, kind, x: run.x, y: run.y, tx: run.x + 200, ty: run.y + 150, radius: 130, ttl: .55, total: 1, damage: 0, fired: false, repeats: 0, interval: 0, owner: 1}, run, 0, 0);
      assert.ok(items?.some(item => item.image), 'effect fixture renders actual art: ' + kind);
      for (const name of m.visibleAssets(items)) assert.ok(required.has(name), `${dungeonId}/${kind}: effect not warmed: ${name}`);
    }
    if (dungeonId === 'mahayana') for (const kind of ['wheel', 'rings', 'corruption']) {
      run.finalCast = {kind, startedAt: 8, duration: 8, direction: 1, angle: 0, gateAngle: 1, gateRadius: 380, gateUsed: false, hitAt: 0, nextEvent: 0, correct: 0, middleCorrect: false, safe: [{x: 900, y: 1000}, {x: 1300, y: 1200}]};
      for (const name of m.visibleAssets(m.finalArenaElements(run, 0, 0))) assert.ok(required.has(name), 'final arena effect not warmed: ' + name);
    }
  }
}

// Keep this at the loader boundary: actual GameApp methods with delayed bundle/image callbacks.
const ccMock = `
export const state={bundles:new Map(),bundleCalls:[],pendingBundles:[],loads:[],pendingLoads:[],releases:[],assets:new Map()};
export const _decorator={ccclass:()=>target=>target,property:()=>()=>{}};
export class Component{node={valid:true};scheduled=[];scheduleOnce(fn,delay){this.scheduled.push({fn,delay});}}
export class Node{} export class UITransform{} export class Canvas{} export class Camera{}
export class Color{} export class Graphics{} export class Label{} export class Font{} export class BitmapFont extends Font{}
class Asset{refCount=0;adds=0;decs=0;addRef(){this.refCount++;this.adds++;return this;}decRef(){if(this.refCount<=0)throw Error('Unbalanced decRef');this.refCount--;this.decs++;return this;}}
export class Sprite{} export class SpriteFrame extends Asset{destroyCalls=0;destroy(){this.destroyCalls++;this.destroyed=true;}} export class Texture2D extends Asset{width=128;height=192;} export class ImageAsset extends Asset{}
export class UIOpacity{} export class Rect{constructor(...args){this.args=args;}} export class Size{constructor(width,height){this.width=width;this.height=height;}}
export class Vec2{} export class Vec3{} export class AudioSource{} export class AudioClip{} export class Mask{}
export const Layers={Enum:{UI_2D:1}},view={off(){}},ResolutionPolicy={},resources={},Tween={},sys={},Game={EVENT_HIDE:'hide',EVENT_SHOW:'show'},input={off(){}},Input={EventType:{TOUCH_START:'start',TOUCH_MOVE:'move',TOUCH_END:'end',TOUCH_CANCEL:'cancel'}},profiler={};
export const game={restart(){state.restarted=true;},off(){}};
export const tween=()=>({});export const isValid=node=>node?.valid!==false;
export const assetManager={getBundle:name=>state.bundles.get(name),loadBundle(name,callback){state.bundleCalls.push(name);state.pendingBundles.push({name,callback});}};
export function settleBundle(name,error=null){const at=state.pendingBundles.findIndex(item=>item.name===name);if(at<0)throw Error('No pending bundle '+name);const {callback}=state.pendingBundles.splice(at,1)[0];const bundle={load(path,Type,callback){state.loads.push(name+'/'+path);state.pendingLoads.push({name,path,Type,callback});},release(path){state.releases.push(name+'/'+path);}};if(!error)state.bundles.set(name,bundle);callback(error,error?null:bundle);}
export function settleLoads(failedPath=''){for(const item of state.pendingLoads.splice(0)){const key=item.name+'/'+item.path+'/'+item.Type.name;let value=null;if(item.path!==failedPath){value=state.assets.get(key)??new item.Type();state.assets.set(key,value);}item.callback(item.path===failedPath?new Error('fixture network failure'):null,value);}}
`;
const appBundle = await build({stdin: {contents: "export {GameApp} from './assets/scripts/app/GameApp';export {state,settleBundle,settleLoads} from 'cc';", resolveDir: process.cwd()}, bundle: true, format: 'esm', platform: 'node', write: false, tsconfig: 'tsconfig.check.json', plugins: [{name: 'asset-loader-cc', setup(build) {
  build.onResolve({filter: /(?:CompactGraphics|RogueRenderer)$/}, args => ({path: args.path, namespace: 'stub-renderer'}));
  build.onLoad({filter: /.*/, namespace: 'stub-renderer'}, args => ({contents: args.path.endsWith('CompactGraphics') ? 'export class CompactGraphics {}' : 'export class RogueRenderer {}'}));
  build.onResolve({filter: /^cc$/}, () => ({path: 'cc', namespace: 'mock'}));
  build.onLoad({filter: /.*/, namespace: 'mock'}, () => ({contents: ccMock, loader: 'js'}));
}}]});
const {GameApp, state, settleBundle, settleLoads} = await import('data:text/javascript;base64,' + Buffer.from(appBundle.outputFiles[0].text).toString('base64'));
const app = new GameApp(); app.model = fresh(); app.musicAudio = {}; app.effectAudio = {}; app.syncAudio = () => {};
app.loadAssets(); app.ensureAssets(m.HOME_ASSETS); app.ensureAssets(['disciplePortrait36']);
assert.deepEqual(state.bundleCalls, ['art-home'], 'concurrent home requests share one package download');
settleBundle('art-home');
assert.ok(state.loads.includes('art-home/disciple/portraits/p36/texture'), 'demand arriving during bundle download joins the load');
const initialCount = state.loads.length;
app.ensureAssets(m.HOME_ASSETS); app.ensureAssets(['disciplePortrait36']);
assert.equal(state.loads.length, initialCount, 'pending images and fonts are not requested twice');
settleLoads(); assert.equal(app.fontLoadingComplete, true);
for (const name of [...m.HOME_ASSETS, 'disciplePortrait36']) assert.ok(app.sprites.has(name));
assert.equal(app.sprites.size, m.HOME_ASSETS.length + 1, 'only requested images are decoded');

const expectedErrors = [], oldError = console.error;
console.error = (...args) => expectedErrors.push(args);
try {
  app.ensureAssets(['explorationForest']); app.ensureAssets(['explorationQingyun']);
  assert.equal(state.bundleCalls.filter(name => name === 'art-world').length, 1);
  settleBundle('art-world'); settleLoads('exploration-forest/texture');
  assert.ok(app.failedSprites.has('explorationForest')); assert.ok(app.sprites.has('explorationQingyun'));
  const failedCount = state.loads.length; app.ensureAssets(['explorationForest']);
  assert.equal(state.loads.length, failedCount, 'failure does not create an automatic request loop');
  app.model.retryPageAssets();
  assert.equal(state.bundleCalls.filter(name => name === 'art-world').length, 1, 'retry reuses the mounted package');
  assert.equal(state.pendingLoads.filter(item => item.path === 'exploration-forest/texture').length, 1);
  settleLoads(); assert.ok(app.sprites.has('explorationForest')); assert.equal(app.failedSprites.size, 0);
  app.ensureAssets(['windTiger']); settleBundle('art-sprites', new Error('fixture bundle failure'));
  const failedBundleCount = state.bundleCalls.length; app.ensureAssets(['windTiger']);
  assert.equal(state.bundleCalls.length, failedBundleCount, 'failed package waits for explicit retry');
  app.model.retryPageAssets(); assert.equal(state.bundleCalls.filter(name => name === 'art-sprites').length, 2);
  settleBundle('art-sprites'); settleLoads(); assert.ok(app.sprites.has('windTiger'));
  assert.equal(app.failedSprites.size, 0); assert.equal(app.loadingSprites.size, 0); assert.equal(app.loadingBundles.size, 0);
  const recovering = new GameApp(); recovering.model = fresh(); recovering.musicAudio = {}; recovering.effectAudio = {}; recovering.syncAudio = () => {};
  recovering.loadAssets(); settleLoads('fonts/qingyun-roster-text');
  assert.equal(recovering.fontLoadingComplete, false, 'failed font cannot unblock the opening');
  const fontFailureCount = state.loads.length; recovering.ensureAssets(m.HOME_ASSETS);
  assert.equal(state.loads.length, fontFailureCount, 'failed font waits for explicit retry');
  recovering.model.retryPageAssets(); settleLoads();
  assert.equal(recovering.fontLoadingComplete, true); assert.equal(recovering.startupError, '');
  const sharedHomeFrame = app.sprites.get('uiPaper');
  assert.equal(sharedHomeFrame, recovering.sprites.get('uiPaper'), 'the bundle cache shares native assets across consumers');
  assert.equal(sharedHomeFrame.refCount, 2);
  recovering.node.valid = false; recovering.onDestroy();
  assert.equal(sharedHomeFrame.refCount, 1, 'destroying one consumer preserves the other owner');
} finally {console.error = oldError;}
assert.ok(expectedErrors.some(args => String(args[0]).includes('绘图资源加载失败')));
assert.ok(expectedErrors.some(args => String(args[0]).includes('字体未能载入')));

// Revisit races must preserve owned textures; idle retirement waits until cached nodes are gone.
const flushScheduled = target => {for (const task of target.scheduled.splice(0)) task.fn();};
const imagePage = (image, node = {destroyed: 0, destroy() {this.destroyed++;}}) => ({node, items: [{id: image, kind: 'image', image}]});
const crop = () => ({destroyed: 0, destroy() {this.destroyed++;}});
const nativeAsset = (target, name) => registry.get(name).path.endsWith('/texture') ? target.sprites.get(name).texture : target.sprites.get(name);
let now = Date.now(); const realNow = Date.now; Date.now = () => now;
try {
  const frame = app.sprites.get('explorationForest'), texture = frame.texture;
  assert.equal(texture.refCount, 1, 'loaded texture has exactly one GameApp owner');
  app.neededSprites.delete('explorationForest');
  app.assetLastUsed.set('explorationForest', now - 29999); app.releaseIdleArt(now);
  assert.equal(app.scheduled.length, 0, 'recently used art stays resident');
  const stale = imagePage('explorationForest'); app.pageCache.set('old-exploration', stale);
  const cropped = crop(), unrelatedCrop = crop();
  app.croppedFrames.set('explorationForest:{"x":0}', cropped); app.croppedFrames.set('sect:{"x":0}', unrelatedCrop);
  app.assetLastUsed.set('explorationForest', now - 30001);
  app.neededSprites.delete('uiPaper'); app.assetLastUsed.set('uiPaper', now - 60000);
  app.releaseIdleArt(now); app.releaseIdleArt(now);
  assert.equal(app.scheduled.length, 1, 'repeated sweeps queue only one retirement');
  assert.equal(app.scheduled[0].delay, .5, 'release waits for deferred Cocos node destruction');
  assert.equal(stale.node.destroyed, 1); assert.equal(app.pageCache.has('old-exploration'), false);
  assert.equal(texture.refCount, 1); assert.equal(cropped.destroyed, 0);
  assert.ok(app.sprites.has('uiPaper'), 'home textures remain resident outside the current demand');
  app.ensureAssets(['explorationForest']); flushScheduled(app);
  assert.equal(texture.refCount, 1); assert.equal(frame.destroyCalls, 0);
  assert.equal(app.retiringSprites.has('explorationForest'), false, 'revisit cancels pending retirement');

  app.neededSprites.delete('explorationForest'); app.assetLastUsed.set('explorationForest', now - 30001);
  app.releaseIdleArt(now); app.ensureAssets(['explorationForest']); app.neededSprites.delete('explorationForest');
  flushScheduled(app);
  assert.equal(texture.refCount, 1, 'a brief revisit refreshes lastUsed even when the player leaves again before release');
  now += 30001; app.releaseIdleArt(now);
  const latePage = imagePage('explorationForest'); app.pageCache.set('newly-cached-exploration', latePage);
  flushScheduled(app);
  assert.equal(latePage.node.destroyed, 1, 'pages cached during the delay are removed before releasing their texture');
  assert.equal(texture.refCount, 0); assert.equal(frame.destroyCalls, 1); assert.equal(cropped.destroyed, 1);
  assert.equal(unrelatedCrop.destroyed, 0);
  assert.equal(app.sprites.has('explorationForest'), false); assert.equal(app.releaseSprites.has('explorationForest'), false);
  assert.equal(app.assetLastUsed.has('explorationForest'), false); assert.equal(app.retiringSprites.size, 0);
  const downloads = state.bundleCalls.length, loads = state.loads.length;
  app.ensureAssets(['explorationForest']); settleLoads();
  assert.equal(state.bundleCalls.length, downloads, 'reacquisition reuses the mounted bundle');
  assert.equal(state.loads.length, loads + 1, 'released texture is acquired exactly once');
  assert.notEqual(app.sprites.get('explorationForest'), frame, 'the retired runtime SpriteFrame is never reused');
  assert.equal(nativeAsset(app, 'explorationForest').refCount, 1);

  const shared = app.sprites.get('uiPaper'); shared.addRef();
  const owned = [...app.releaseSprites.keys()].map(name => [name, nativeAsset(app, name)]);
  // Both a texture and a native SpriteFrame finish after the component dies.
  app.ensureAssets(['rosterTalent', 'moonSpirit']);
  assert.equal(state.pendingLoads.length, 2);
  app.node.valid = false; app.onDestroy();
  assert.equal(app.sprites.size, 0); assert.equal(app.releaseSprites.size, 0); assert.equal(app.croppedFrames.size, 0);
  for (const [name, asset] of owned) assert.equal(asset.refCount, asset === shared ? 1 : 0, 'teardown balances ownership: ' + name);
  assert.equal(unrelatedCrop.destroyed, 1);
  settleLoads();
  assert.equal(state.assets.get('art-home/ui/roster/talent/texture/Texture2D').refCount, 0, 'late texture result is immediately released');
  assert.equal(state.assets.get('art-sprites/moon-spirit/spriteFrame/SpriteFrame').refCount, 0, 'late native SpriteFrame result is immediately released');
  assert.equal(app.sprites.size, 0, 'late callbacks do not repopulate the destroyed app');
  shared.decRef();
  assert.deepEqual(state.releases, [], 'ownership release never force-releases a bundle asset shared with other consumers');
} finally {Date.now = realNow;}
console.log(`PASS gameplay assets: ${layouts} real layouts, map/boss/portrait selection, package/image dedup and retries; shared ownership, idle/revisit races, reacquisition, teardown and late callbacks.`);
