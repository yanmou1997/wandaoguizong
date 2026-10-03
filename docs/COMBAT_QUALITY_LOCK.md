# 三职业战斗表现重制交付记录

日期：2026-09-26。执行依据：`temp/combat-final-reference/万道归宗_三职业副本战斗表现整体重制_Codex直接执行.md`。

## 交付与边界

- 微信小游戏正式构建：`build/wechatgame-quality-lock`。Cocos Creator 3.8.8 构建成功，资源分包入口、SpriteFrame、音频、debug=false 与 FPS 关闭检查通过。
- 主包 3.72 MiB，总包 27.96 MiB；未上传、未发布。
- 当前工作区没有 Git 仓库，改动前文件备份在 `temp/combat-final-rollback`。
- `PathRun.ts`、`UpgradeRoutes.ts`、`RogueData.ts` SHA-256 与改动前一致，基线保存于 `docs/combat-balance-baseline.json`。伤害、时序、数值、目标判定、实际召唤物运动及路线定义未修改。
- 当前工程实际为剑修五路线、儒修六路线、御兽六路线。没有回风御剑路线和陷阱系统，本轮没有新增。

## 已完成模块

- `CombatPresentation.ts`：独立表现缓存、八种灵兽动作阶段、动画帧混合、平滑转向、显示队形和软分离、最大纠偏速度、退场淡出、HighFidelity/Lite、伤害数字合并。显示偏移与战斗位置分开，最大偏移限制为 72 世界单位。
- `PathCombatView.ts`：地面／主体／命中／玩家／危险预警绘制次序；统一特效时间包络；银白飞剑与辅助剑降权；主角始终可见；相机边界夹取；HUD 头像、职业色彩及路线语义图标。
- `SwordVfx.ts`：银白剑体、青白剑脊和细尾迹。保留现有万剑、穿透、八方、分裂、环剑表现。
- `ScholarBeastVfx.ts`：目标点落墨、墨金书法成印、文章外圈、副印、笔锋雷、持续墨池、阶段莲华、控制压字和延迟残篇回响；五物种自然色兽体、物种命中、实体护主兽影、奔腾兽体和幼兽。
- `RogueRenderer.ts`：复用节点时恢复当帧兄弟顺序，避免旧节点覆盖预警；保留节点、裁切帧及颜色缓存。
- `GameApp.ts` 与 `preview/main.ts`：正式图集接入；修复预览未加载书法图的问题；浏览器接入已有战斗音效，音频采用按需加载以避免资源等待超时。
- `prepare-wechat-upload.mjs`：同时支持 Creator 原生分包的 `game.js` 和合并模式的 `index.js`；保持前置模块校验。

## 验证结果

- TypeScript 类型检查通过。
- `tools/check.mjs` 全部通过：招募、弟子、炼丹、探索、突破、天赋特质、法宝、存档迁移、三职业胜负、路线组合、摇杆、多分辨率浏览器与资源加载。
- 表现专项：26 个基础／中期／满阶／单路线场景，每个 90 秒，累计 46,800 帧。渲染不修改战斗状态、数值有限、ID 唯一、固定池对象不替换、地图四角和 1000～2450 高度的边界覆盖全部通过。
- 最终专项峰值绘制元素：剑修 786、儒修 746、御兽 502。元素数不等同于 Cocos DrawCall。
- Cocos 渲染器模拟：500 次变化帧，节点数有界，复用后绘制顺序与输入一致，销毁后无残留节点。
- 三职业各 15 秒隐藏 HUD、文字及伤害数字的桌面 Chrome 实时检查通过，无页面错误，保留职业关键视觉资产。剑修 66.8 FPS／P95 18.9ms，儒修 63.5 FPS／P95 18.4ms，御兽 63.1 FPS／P95 18.4ms。该检查包含高阶路线和 30 个敌人（含 Boss），不代表手机性能或普通玩家盲测。
- 40 敌人浏览器回归：63 FPS，P95 18.3ms。
- 正式构建无 FPS 面板、未接入 vConsole，四类已有音频及新图集均进入分包。

原始数据：`temp/combat-final-tests.json`、`temp/combat-identity-tests.json`。构建日志：`temp/combat-quality-build-out.log`。

## 未验证项

- 未连接 iOS／Android 真机，真机帧率、触控、内存长时间运行和音频听感没有实测，不能称为真机验收通过。
- 职业辨识通过的是无文字运行检查和画面人工检视，未组织普通玩家的 15 秒盲测。
- 执行文档中的回风御剑、陷阱联合验收不适用于当前缺少这两项的工程；没有为凑齐文档新增玩法。

## 正式美术与生成提示

使用内置 imagegen，不使用占位图。PNG 透明通道已读取核验。

- 动作图集：`assets/gameplay-art/sprites/beast-motion-atlas.png`，1374×1145；五物种、每物种六姿态，运行时按实际布局裁切。
- 墨迹图集：`assets/gameplay-art/sprites/combat-ink-atlas.png`，1280×1280；墨池、书法外圈、金莲、干笔痕。
- 造型参考原图：`docs/art-sources/beast-final-atlas.png`，不进入运行包。

动作图集最终提示：

> Using these natural-color animals as identity and art-style reference, generate a production animation sprite atlas with REAL transparent alpha background. EXACT layout 6 equal columns by 5 equal rows, 1536x1280 canvas, each cell 256x256. One full animal centered in every cell, all facing right, no contact shadows, empty transparent padding on all sides. No grid, no labels, no text. Rows top to bottom: gray wolf; brown eagle; red fox; brown tortoise; tan antlered deer. Columns left to right, consistently for every row: 1 idle standing (eagle wings open), 2 run stride legs stretched (eagle downstroke), 3 run stride legs gathered (eagle upstroke), 4 attack anticipation crouch (eagle wings swept back), 5 pounce/bite extended attack (eagle diving with talons, fox tail sweep, turtle forward shell bash, deer antlers lowered), 6 recovery landing. All frames of each species SAME size and identical design. Clear four limbs and tail on wolf fox deer, anatomically correct solid animals with natural fur tones. Subtle fantasy jade forehead marking only. Premium hand-painted Chinese RPG sprites, legible at 90 pixels. Every cell must contain one complete animal. Transparent background is mandatory.

墨迹图集最终提示：

> Production 2D xianxia combat VFX texture atlas, transparent PNG with real alpha, square 1024x1024, exactly two columns two rows, each cell isolated with transparent margins. Top left: horizontal irregular black Chinese ink wash puddle, soft feathered wet ink edges, dense charcoal center, natural ink bleed and tiny peripheral droplets, no gold border, no text. Top right: broken calligraphic gold brush seal ring on sparse black ink, viewed obliquely as a ground ellipse, delicate warm gold brush marks and small illegible classical calligraphy fragments circling it, no central character, no badge or UI frame. Bottom left: elegant seven-petal lotus traced with thin warm gold brush lines on a little black ink, viewed obliquely from above. Bottom right: fan of three sharp dry-ink slash strokes with sparse warm gold flecks. Matte black, parchment ivory and muted antique gold only. Organic real brush and ink texture, no neon cyan, no geometric polygon shapes, no background. Assets to layer under moving characters in a polished mobile Chinese fantasy game. Each occupies its equal 512x512 cell only.
