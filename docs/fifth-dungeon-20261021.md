# 第五关化神副本 · 赤霞魔窟

按用户提供的原型图制作第五关。化神及以上弟子可在第五张秘境画卷选择进入，沿用单弟子实时战斗、职业自动攻击、摇杆移动和三选一升级。准备页显示 6 分钟，胜利结算新增 16 颗淬灵晶，并沿用已有存档、未结算保护和丹药归还规则。

## 场景与流程

战场为悬于熔岩深渊上的黑曜石祭坛。场地外沿能看到锁链、断桥、赤晶与岩浆瀑布；中央留出预警和角色移动空间。普通兽类使用熔岩魔狼立绘，魔卫与精英使用狱火守卫立绘；远程攻击、碰撞与对象池仍沿用现有战斗逻辑。地图裂隙会造成最大生命 6.5% 伤害并短暂减速，保留已有单目标冷却。

| 时间 | 流程 |
| --- | --- |
| 0:00–1:50 | 初始怪群与加速的混合怪群 |
| 1:50–2:25 | 四方向兽潮，提前 5 秒预警；中途有精英 |
| 2:25–3:25 | 混合怪群继续推进 |
| 3:25–4:00 | 双精英怪波次，提前 5 秒预警 |
| 4:00–4:20 | 熔火回息，清理残敌并生成恢复 30% 生命的灵露 |
| 4:20–4:25 | 骨皇入场预警 |
| 4:25–6:00 | 焚狱骨皇战；击败立即获胜，超时仍存活则失败 |

骨皇三招循环：

1. **白骨王座**：锁定玩家附近四处骨刺圈，预警后依次破土；半血后增加第五处并扩大范围。
2. **冥灯巡魂**：三盏冥灯先预警再围绕骨皇旋转，灯间光线和灯体有伤害，命中冷却 0.65 秒；半血后加速、延长持续时间。
3. **熔界崩塌**：环形熔界留下明确扇形缺口与内圈安全区；预警结束才结算伤害。半血后熔界扩大。

骨皇半血进入狂怒时只切换一次，清除尚未结算的骨皇预警和冥灯，并留出转换空档。击败骨皇会清理冥灯。三招的预警坐标与伤害判定取自同一批运行时数据。

## 美术来源

使用内置 imagegen 生成原型图对应的赤红熔岩战场、透明骨皇及两类赤霞敌人。项目资产已优化为 [战场 JPEG](../assets/gameplay-art/world/chixia-demon-cavern.jpg)、[骨皇 PNG](../assets/gameplay-art/sprites/bone-emperor.png)、[熔岩魔狼 PNG](../assets/gameplay-art/sprites/lava-hound.png) 与 [狱火守卫 PNG](../assets/gameplay-art/sprites/infernal-guard.png)；原始生成图保留在本地 Codex 生成图目录。战场为 1100×1100、约 299 KB；骨皇为 768×1152、约 470 KB；两类敌人分别约 132 KB、190 KB，均保留透明通道。提示圈、骨刺、冥灯和熔界由代码实时绘制。

生成提示词：

> Top-down/isometric Chinese xianxia game battlefield: a clear central dark obsidian ritual platform with cracked red concentric runes, floating over a lava abyss, broken bridges, chained basalt pylons, red crystal spires, lava falls and a crimson storm sky. Detailed perimeter and uncluttered center; painterly dark fantasy game art. No characters, text, UI, border or watermark.

> Isolated full-body skeletal emperor boss: charred gold crown armor, molten crimson rib cage, tattered deep-red cloak, horns, ember eyes and a massive chained black-iron scythe. Painterly dark fantasy game sprite, 3/4 front view, genuine transparent background. No scenery, ground, text, UI, frame or watermark.

> Isolated four-legged obsidian lava hound in a low charging pose: cracked charcoal hide, molten red-orange fissures, spiky basalt mane, ember eyes and claws, readable full-body silhouette, transparent background. No scenery, text, UI or watermark.

> Isolated hulking infernal obsidian guard: horned black-red helmet, battered basalt armor with glowing lava cracks, heavy cracked stone axe and wide stance, distinct from the skeletal emperor boss, transparent background. No scenery, text, UI or watermark.

## 验证

- `npm run typecheck`
- `node tools/test-bone-emperor.mjs`
- `node tools/test-bone-browser.mjs`
- 独立 Cocos Creator 3.8.8 Web 构建：`build/web-bone-emperor-review`；`node tools/test-bone-cocos.mjs`
- 浏览器与 Cocos 实画截图在 [bone-emperor-20261021](screenshots/bone-emperor-20261021/)。

整套 `tools/check.mjs` 包含第五关机制与浏览器测试。Cocos 独立构建测试需先生成上述构建，不放入无构建依赖的常规测试入口。
