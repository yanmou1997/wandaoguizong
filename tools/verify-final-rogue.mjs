import { build } from 'esbuild';
import assert from 'node:assert/strict';

const result = await build({
  stdin: { contents: "export * from './assets/scripts/home/HomeController'; export * from './assets/scripts/rogue/PathRun'; export * from './assets/scripts/rogue/PathCombatView';", resolveDir: process.cwd() },
  bundle: true, format: 'esm', platform: 'node', write: false, tsconfig: 'tsconfig.check.json',
});
const { HomeController, PathRun, combatWorld } = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64'));
const memory = new Map();
const home = new HomeController(1334, 56, 32, { getItem: k => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v) });
const snapshot = home.rogue.store.snapshot(home.disciples.state.disciples[0].id);
const run = new PathRun(snapshot, [], 99, () => .51);
run.invulnerable = Infinity;
run.attackClock = Infinity;
let peakNormals = 0, peakOrbs = 0, peakEffects = 0, peakElements = 0, firstReward = false, secondReward = false;
const eliteRewards = [];
for (let frame = 0; frame < 4000 && run.status === 'playing'; frame++) {
  if (run.choices.length) run.choose(0);
  run.update(.05);
  const normals = run.enemies.items.filter(e => e.active && e.hp > 0 && !['elite', 'boss', 'minion'].includes(e.kind));
  peakNormals = Math.max(peakNormals, normals.length);
  peakOrbs = Math.max(peakOrbs, run.orbs.items.filter(o => o.active).length);
  peakEffects = Math.max(peakEffects, run.effects.items.filter(e => e.active).length);
  assert.ok(normals.length <= 40, '普通怪越过 40 硬上限');
  assert.ok(run.enemies.items.filter(e => e.active && e.hp > 0 && e.kind === 'minion').length <= 6, 'Boss 召唤越过 6 上限');
  assert.ok(run.pickups.items.filter(p => p.active && p.natural).length <= 2, '自然灵露越过 2 上限');
  if (frame % 20 === 0) {
    for (const mob of normals.slice(0, 2)) run.damage(mob, 100000, 'sword');
    peakElements = Math.max(peakElements, combatWorld(run, 1334).length);
  }
  for (const elite of run.enemies.items.filter(e => e.active && e.hp > 0 && e.kind === 'elite')) {
    if (run.time < (elite.eliteIndex === 1 ? 46 : 106)) continue;
    const needed = run.xpNeeded, n = elite.eliteIndex;
    run.damage(elite, 100000, 'sword');
    const orb = run.orbs.items.find(o => o.active && o.eliteReward && Math.hypot(o.x - elite.x, o.y - elite.y) < 1 && Math.abs(o.value / needed - (n === 1 ? .35 : .45)) < .001);
    const dew = run.pickups.items.find(p => p.active && !p.natural && Math.hypot(p.x - elite.x, p.y - elite.y) < 1 && p.healRatio === (n === 1 ? .25 : .30));
    assert.ok(orb && dew, `精英 ${n} 奖励缺失`);
    assert.ok(Math.abs(orb.value / needed - (n === 1 ? .35 : .45)) < .001, `精英 ${n} 灵气比例错误`);
    assert.equal(dew.healRatio, n === 1 ? .25 : .30);
    eliteRewards.push(n);
    if (n === 1) firstReward = true; else secondReward = true;
  }
  if (run.time >= 145 && run.time < 150) assert.ok(run.bossWarning);
  if (run.time >= 150 && run.time < 151) assert.ok(run.bossSpawned);
}
assert.deepEqual(eliteRewards, [1, 2]);
assert.ok(firstReward && secondReward);
assert.ok(run.time >= 189.9 && run.time <= 190.1, `超时结算时间 ${run.time}`);
assert.equal(run.status, 'lose', '未击败 Boss 不能获胜');
assert.ok(run.level >= 6, `升级次数异常：Lv.${run.level}`);
assert.ok(run.normalSpawned <= 138 && run.normalSpawned >= 120, `普通怪整局数量 ${run.normalSpawned}`);
assert.ok(run.pickups.items.filter(p => p.active && !p.natural).length >= 2, '精英灵露应持续存在');

const uncapped = new PathRun(snapshot, [], 102, () => .51);
uncapped.invulnerable = Infinity;
uncapped.attackClock = Infinity;
uncapped.level = 8;
for (let expected = 9; expected <= 12; expected++) {
  uncapped.xp = uncapped.xpNeeded;
  uncapped.update(.05);
  assert.equal(uncapped.level, expected, `副本等级在 Lv.${expected - 1} 后停止增长`);
  assert.equal(uncapped.choices.length, 3, `Lv.${expected} 没有正常给出升级选项`);
  assert.ok(uncapped.choose(0));
}

const win = new PathRun(snapshot, [], 100, () => .51);
win.invulnerable = Infinity;
win.attackClock = Infinity;
for (let i = 0; i < 3500 && !win.bossSpawned; i++) { if (win.choices.length) win.choose(0); win.update(.05); }
assert.ok(win.boss);
assert.equal(win.boss.maxHp, 1800, '第一关妖王血量应为 1800');
win.damage(win.boss, 100000, 'sword');
assert.equal(win.status, 'win', '提前击杀 Boss 应立即结算');
const skill = new PathRun(snapshot, [], 104, () => .51);
skill.invulnerable = Infinity; skill.attackClock = Infinity; skill.time = 150; skill.bossSpawned = true;
const skillBoss = skill.spawn('boss', 0); skillBoss.x = skill.x; skillBoss.y = skill.y;
for (let i = 0; i < 50; i++) { if (skill.choices.length) skill.choose(0); skill.update(.05); }
assert.ok(skillBoss.bossSkill > 0 && skill.effects.items.some(e => e.active && e.kind === 'charge-warning'), 'Boss 近身时技能预警未触发');
assert.ok(combatWorld(skill, 1334).some(e => e.id.startsWith('charge-lane-')), '冲锋预警缺少醒目轨迹');
for (let i = 0; i < 16; i++) skill.update(.05);
assert.ok(combatWorld(skill, 1334).some(e => e.id.startsWith('charge-trail-')), '冲锋命中后缺少残影');
skillBoss.bossCooldown = 0;for(let i=0;i<30&&!skill.effects.items.some(e=>e.active&&e.kind==='rock-warning');i++)skill.update(.05);
assert.ok(combatWorld(skill, 1334).some(e => e.id.startsWith('rock-countdown-')), '落石缺少倒计时标记');
skillBoss.bossCooldown = 0;for(let i=0;i<30&&!skill.effects.items.some(e=>e.active&&e.kind==='boss-summon');i++)skill.update(.05);
assert.ok(combatWorld(skill, 1334).some(e => e.id.startsWith('summon-warning-')), '召唤缺少法阵效果');
skillBoss.x = skill.x + 600; skillBoss.y = skill.y; skillBoss.bossSkill = 0; skillBoss.bossCooldown = 0;for(let i=0;i<30&&!skill.effects.items.some(e=>e.active&&e.kind==='charge-warning');i++)skill.update(.05);
assert.ok(combatWorld(skill, 1334).some(e => e.id.startsWith('charge-lane-')), '妖王在画面外时仍应显示冲锋预警');

const paths = Object.fromEntries(home.disciples.state.disciples.slice(0, 3).map(d => [d.path, home.rogue.store.snapshot(d.id)]));
const sword = new PathRun(paths['剑修'], [], 101, () => .51);
for (const id of ['sword-count', 'sword-pierce', 'sword-direction', 'sword-split', 'sword-orbit']) sword.routeLevels[id] = 6;
const swordTarget = sword.spawn('boss', 0); swordTarget.x = sword.x + 250; swordTarget.y = sword.y;
sword.update(.05);for(let i=0;i<6;i++)sword.update(.05);
assert.ok(sword.bullets.items.filter(b => b.active).reduce((n, b) => n + b.visualCount, 0) >= 88, '剑修多方向与多剑没有叠加');
assert.ok(combatWorld(sword, 1334).some(e => e.id.startsWith('orbit-1-') && e.id.endsWith('-blade')), '剑修双层剑环缺失');
for (let i = 0; i < 30; i++) {
  const mob = sword.spawn('wolf', i * Math.PI * 2 / 30);
  mob.x = sword.x + (i % 6 - 2.5) * 80;
  mob.y = sword.y + (Math.floor(i / 6) - 2) * 85;
  mob.hp = mob.maxHp = 100000;
}
swordTarget.hp = swordTarget.maxHp = 1e9;
sword.invulnerable = Infinity;
let stressedBullets = 0, stressedElements = 0;
const stressAt = performance.now();
for (let i = 0; i < 200; i++) {
  sword.update(.05);
  stressedBullets = Math.max(stressedBullets, sword.bullets.items.filter(b => b.active).length);
  stressedElements = Math.max(stressedElements, combatWorld(sword, 1334).length);
}
const stressMs = performance.now() - stressAt;
assert.ok(stressedBullets <= sword.bullets.items.length && stressedElements < 1500, `满路线剑阵超出受控渲染数量：飞剑 ${stressedBullets}，元素 ${stressedElements}`);

const scholar = new PathRun(paths['儒修'], [], 102, () => .51);
for (const id of ['scholar-range', 'scholar-multicast', 'scholar-chain', 'scholar-ink', 'scholar-control', 'scholar-echo']) scholar.routeLevels[id] = 6;
const scholarTarget = scholar.spawn('boss', 0); scholarTarget.x = scholar.x + 180; scholarTarget.y = scholar.y;
scholar.update(.05);
assert.ok(scholar.effects.items.filter(e => e.active && e.kind === 'scholar-seal').length >= 2, '儒修多重法印缺失');
assert.ok(combatWorld(scholar, 1334).some(e => e.id.startsWith('seal-ink-character-') && e.image === 'battleCalligraphy'), '书法字形资源未接入');

const beast = new PathRun(paths['御兽'], [], 103, () => .51);
for (const id of ['beast-count', 'beast-blood', 'beast-codex', 'beast-fury', 'beast-guard', 'beast-breed']) beast.routeLevels[id] = 6;
beast.update(.05);
const permanent = beast.summons.items.filter(s => s.active && !s.temp);
assert.ok(permanent.length <= 10 && ['eagle', 'fox', 'turtle', 'deer'].every(k => permanent.some(s => s.kind === k)), '御兽永久召唤种类与上限错误');
beast.time = 15; beast.update(.05);
assert.equal(beast.effects.items.filter(e => e.active && e.kind === 'beast-stampede-lane').length, 6, '红色兽潮没有使用轻量轨迹');

console.log(JSON.stringify({ elapsed: run.time.toFixed(2), status: run.status, normalSpawned: run.normalSpawned,
  eliteRewards, level: run.level, peakNormals, peakOrbs, peakEffects, peakElements, earlyBossWin: win.time.toFixed(2),
  swordVolley: sword.bullets.items.filter(b => b.active).length, scholarSeals: scholar.effects.items.filter(e => e.active && e.kind === 'scholar-seal').length,
  permanentBeasts: permanent.length, stressedBullets, stressedElements, stressCpuMs: stressMs.toFixed(0) }, null, 2));
