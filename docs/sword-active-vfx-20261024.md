# 剑修主动技能 · 仙气剑阵（2026-10-24）

按已选定的[第二版原型](prototypes/sword-active-v2-20261024/sword-active-v2.png)接入现有战斗。范围是剑修法宝的「万剑出匣」「斩仙」，采用当前角色、场景、实体飞剑和 Cocos 渲染层。

## 实际表现

- **万剑出匣**：施放处展开前后两排各 5 柄剑，后排青白虚影、前排银白实体；开放的弧形流光衬托阵列，实际追踪飞剑带短双股拖尾。前后排依次消散，避免遮满战场。
- **斩仙**：一柄细长主剑与 4 柄收束剑影指向目标，接触闪光在伤害发生的同一帧出现，随后留下局部剑痕与地面流光。主剑落点向施法者一侧偏移，保留敌人轮廓。
- 玩家可见层和危险预警位于效果上方；技能按钮增加青白描边。高弹幕压力下阵列减至每排 3 柄并减少光雾层，保留每一枚有伤害的真实飞剑。

以下为 Creator 3.8.8 **实际 WebGL 画面**，不是原型合成图：

| 万剑出匣 | 斩仙 |
| --- | --- |
| ![万剑出匣](screenshots/sword-active-v2-20261024/standard-wanjian-02-form.png) | ![斩仙](screenshots/sword-active-v2-20261024/standard-zhanxian-02-form.png) |

[长屏万剑](screenshots/sword-active-v2-20261024/long-wanjian-02-form.png) · [长屏斩仙](screenshots/sword-active-v2-20261024/long-zhanxian-02-form.png)。同目录保存每招施放、成阵、飞行、消散和结束共 5 个时刻的截图。

## 实现与验证

新增 `assets/scripts/rogue/SwordArtifactVfx.ts`，通过已有多边形和飞剑部件生成效果，没有新增运行时图片。`PathCombatView.ts` 接入地面、空中和真实弹道三部分；`PathRun.ts` 仅向两个现有效果补充目标／施法者坐标供朝向使用。

施放条件、品质倍率、飞剑数量、追踪碰撞、目标优先级、伤害和冷却均沿用原逻辑。两个技能、六种品质、左右两个方向合计 **5,760 个推进帧样本**与修改前逐帧一致；对比只排除了新增的两项显示坐标，记录见 [gameplay-parity.json](screenshots/sword-active-v2-20261024/gameplay-parity.json)。

已通过以下检查：

- TypeScript 类型检查；`test-sword-artifact-vfx.mjs` 的六档品质、命中帧、图层、暂停／消散、屏幕边缘、固定对象池及儒修隔离检查，已接入 `tools/check.mjs`。
- 普通剑修、儒修、法宝玩法、最终战斗构筑及渲染池相关回归：`test-sword-vfx.mjs`、`test-scholar-vfx.mjs`、`test-exploration-artifacts.mjs`、`test-combat-final.mjs`、`test-rogue-renderer.mjs`。
- Cocos WebGL 在 375×667、390×844 两种视口实际点击技能按钮，检查网格已上传、截图五阶段及浏览器错误，见 [review.json](screenshots/sword-active-v2-20261024/review.json)。

满构筑、40 个敌人、每 1.6 秒人为刷新技能的压力场景中，两个技能的几何缓冲分别约 2.51 / 3.83 MiB，对象池大小保持不变；平均帧率约 38.8 / 41.5。这是桌面 Chrome **软件 WebGL** 测试数据，不能替代 iOS／Android 真机帧率测试；未运行微信手机真机验收。

## 本地构建

Creator 3.8.8 WebGL 构建位于 `build/web-sword-active-v2/`。启动 `npm run preview` 后可访问 `http://127.0.0.1:4173/build/web-sword-active-v2/index.html`；运行 `node tools/test-sword-artifact-cocos.mjs` 可复现截图与触摸检查。

微信本地构建位于 `build/wechatgame-sword-active-v2/`，沿用当前版本号 0.7.62。资源优化、分包整理和 `verify-wechat-bundles.mjs` 均通过，主包约 **2.96 MiB**、总包约 **29.90 MiB**。本次未上传开发版。

当前工作区按原有纹理压缩流程生成后总包为 30.30 MiB，因此额外使用 `tools/optimize-wechat-png-lossless.py` 对生成 PNG 的 IDAT 压缩流重新编码，节约 **421,438 字节**。解压后的过滤像素流与全部非 IDAT 元数据逐字节保持一致；源美术、尺寸、透明度与 UUID 均未改变。记录见 [wechat-lossless.json](screenshots/sword-active-v2-20261024/wechat-lossless.json) 和 [wechat-build.json](screenshots/sword-active-v2-20261024/wechat-build.json)。

重建时先执行既有纹理优化，再运行可选的无损补充步骤，最后整理与校验分包（Python 需安装 `zopfli`）：

```powershell
node tools/optimize-wechat-textures.cjs build/wechatgame-sword-active-v2
python tools/optimize-wechat-png-lossless.py build/wechatgame-sword-active-v2 temp/logs/wechat-lossless.json
node tools/prepare-wechat-upload.mjs build/wechatgame-sword-active-v2
node tools/verify-wechat-bundles.mjs build/wechatgame-sword-active-v2
```

无损脚本仅接受项目 `build/` 下含 `game.json` 的生成目录，达到目标包体后停止，不修改源资源或自动上传。
