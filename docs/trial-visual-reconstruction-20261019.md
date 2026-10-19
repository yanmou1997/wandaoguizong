# 秘境试炼视觉重构 · 2026-10-19

## 实现范围

准备页采用独立全屏仙山场景，保留月光、梅枝、楼阁瀑布、山桥及石台前景。移除原准备页资源条、全身人物、分块属性面板和整块秘境选择底板。场景不是原型截图，所有交互与文字均由代码独立渲染。

上部书法题字随秘境切换；紧凑出战灵签包含圆形头像、姓名、境界职业、生命攻击及更换按钮。法宝原入口保留为灵签上的小型玉牌。三个秘境改为错位悬挂画卷，独立场景与多边形裁切、金色选中光边、流苏和锁形玉印。底部青玉主按钮同步当前秘境；透明云纹与少量花瓣灵光提供轻微动态。

布局使用 750 设计宽度及现有安全区数据；头像保持物理圆形，控制命中区继续由现有触控规则扩展。

## 数据与交互

- `RogueStore.snapshot()` 提供弟子数值，头像仍绑定原 `appearanceId`。
- `DUNGEONS` 提供名称、时长及境界限制；`dungeonUnlocked()` 保持不变。
- 更换按钮沿用 `rogue:menu:disciples` 与现有分页选择界面。
- 法宝沿用 `rogue:menu:artifacts`，返回装备来源页的 `equipment:return` 也保留。
- `rogue:dungeon:*`、`rogue:start`、`rogue:recover` 及未结算秘境的二次确认保持原实现。
- 未修改战斗、成长、解锁、奖励、存档或付费逻辑。

原型中的沈知微和数值不是写死的数据。新存档默认弟子仍为云衡；黑风山谷是否开放由当前弟子境界决定。验收图中沈知微为仅作用于临时浏览器上下文的筑基初期测试条件，不会写入玩家正式存档。

## 文件

- `assets/scripts/rogue/RoguePreparation.ts`：场景壳、灵签、画卷、主按钮。
- `assets/scripts/home/HomeController.ts`：仅为准备页选择独立场景壳，其他菜单保持原入口。
- `assets/scripts/ui/HomeView.ts`：场景资源键与多边形图片裁切描述。
- `assets/scripts/app/GameApp.ts`：Cocos 资源登记及 Graphics stencil 裁切。
- `preview/main.ts`：相同资源与 Canvas 多边形裁切。
- `tools/preview.mjs`：补齐 CSS MIME，Creator Web 构建在预览服务器上正常使用其样式。
- `assets/gameplay-art/world/trial-sanctuary.jpg`：941×1672、236,954 bytes 的运行用场景。
- [素材来源、无损源图与完整生成提示词](art-source/trial-20261019/README.md)：使用内置 image_gen；复用项目风格和现有玉石装饰，不把原型 UI 烘焙到背景。

## 验证

已通过 `npm run typecheck`、完整原有 `npm test`、新增 `tools/test-trial-scenic.mjs` 和 `tools/test-trial-browser.mjs`；新增两项已接入 `tools/check.mjs`。

几何与业务测试覆盖 1200 / 1334 / 1624 / 1800 高度、灵签内容包含关系、头像比例、独立命中区、动态文案、锁定门槛、忙碌弟子拦截、更换后降级秘境、法宝与返回入口、真实入境、持久化恢复及丹药仅退还一次。浏览器验证 750×1334、390×844、375×600、430×932，未发现脚本错误或素材请求失败。

实际 Creator 3.8.8 Web 构建通过 `tools/test-trial-cocos.mjs` 验证 390×694、390×844、375×600 的真实触摸、字体、圆形头像、三个多边形遮罩、透明薄雾、选择/锁定/换人/法宝/开战。Cocos 中不使用 Graphics 模拟薄雾，以免透明度与浏览器表现不同。

截图：

- [9:16 参考构图](screenshots/trial-20261019/browser/reference-qingyun.png)
- [短屏与微信安全区](screenshots/trial-20261019/browser/short-phone-qingyun.png)
- [切换黑风山谷](screenshots/trial-20261019/browser/reference-blackwind.png)
- [实际 Cocos 长屏](screenshots/trial-20261019/cocos/long-qingyun.png)
- [Cocos 运行测量](screenshots/trial-20261019/cocos/review.json)

Creator Web 与微信 release 构建均成功（工具成功码 36）。最终微信验证目录为 `build/wechatgame-trial-final`，按既有纹理优化、分包整理与校验流程通过：主包 3,101,435 bytes，总包 31,434,846 bytes（约 29.98 MiB）。距项目 30 MiB 上限仅余 22,434 bytes，后续新增美术需继续控制包体。未覆盖 `build/wechatgame`。

最终代码和素材的构建摘要见 [构建与 SHA256 记录](screenshots/trial-20261019/cocos/build-summary.json)。源 JPEG 与 Web / 微信构建内 JPEG 的 SHA256 一致；最终 Cocos 截图及运行报告均对应压缩后的生产图，控制台错误、缺资源和缺字均为零。

运行：`npm run preview`，访问 `http://127.0.0.1:4173/?view=dungeon`。首次启动仍使用项目原加载流程。真实微信设备表现尚需在微信开发者工具/手机上验收；本轮未上传或发布小游戏。
