# 山河游历重做与验收 · 2026-10-18

本轮根据三态原型和实际截图审查重做探索页面。使用实时游戏数据、可点击控件和独立美术，代码位于 ExplorationPresentation.ts、ExplorationResult.ts、ExploreMap.ts、ExplorationTheme.ts。

## 页面与交互

- 四地区各自使用完整背景：青云山外、云竹山林、古修遗迹、天渊禁地。山路使用每张原画的地形锚点投影，背景和节点同步滚动；地图切换结束后清除旧背景。
- 探索前为地区玉签、书法标题、山路、三种行旅签、同行弟子与固定启程按钮。保留真实风险/收益、境界限制、空闲校验和换人功能。
- 探索中使用悬挂玉牌倒计时、固定于出发处的透明人物、卷轴来信与见闻入口；节点点亮和进度文字随行程更新，人物不再移动。结束后显示领取入口，任务期间锁定地区和路线。
- 结算采用本人透明立绘、实际获得的法宝和一张奖励卷轴。相同法宝按品质聚合，主展示法宝与其数量完整呈现，其他材料/法宝全部列出；奖励增多延长卷轴，保持人物展示尺寸。
- 短屏通过纵向滑动查看内容，不再整体缩小。标题栏和主操作固定；绘制与点击区域使用同一裁剪矩形，拖动不会误选路线或触发按钮。浏览器支持触摸、拖动和滚轮，Cocos 支持触摸。
- 再次游历沿用地区、路线与弟子；调整后出发回到准备页。存档恢复、一次领取、实际到账差值与提前结束仍沿用原逻辑。

## 美术

- 四张独立地图：853×1844，约 1.79 MB。
- 36 张真实透明角色立绘：600×800，完整 Cocos metadata，合计 7,034,110 bytes；保持原角色对应关系。正式包 PNG 使用 256 色压缩，原始图保存在 docs/art-source/exploration-polish-20261018/portraits。
- exploration-ornaments.png：八种玉牌、按钮、丝绢卷轴、云与法宝台；裁切规范在 ExplorationOrnaments.ts。
- exploration-artifacts.png：六件高清法宝，顺序对应 ArtifactData。生成记录及透明检查在 docs/art-source/exploration-polish-20261018。
- 已去掉旧的人物分片淡出；卷轴采用九片伸缩保留边缘装饰。

## 验证

已通过 TypeScript 检查，探索地图/地形/三态/奖励/境界门槛、跨模块和保存恢复的针对性回归。

Canvas 和 Cocos Creator 3.8.8 的真实运行验收覆盖：四地图、三路线、390×844 和 375×600、触摸滚动、点击裁剪、拖动防误触、选择弟子、派遣、见闻、刷新恢复、完成领取、重复领取拦截、再次游历及调整后出发。两端无运行错误或缺失素材。Cocos 修复了裁剪后按钮变形及返回箭头字体缺字。

最终 Cocos 截图位于 docs/screenshots/exploration-20261018/cocos；浏览器截图位于 temp/exploration-final-review。截图包括首屏与滑动后详情，短屏奖励通过滑动完整查看。

```powershell
npm run typecheck
node tools/test-exploration-map.mjs
node tools/test-exploration-terrain.mjs
node tools/test-exploration-scenic.mjs
node tools/test-exploration-realm.mjs
node tools/test-exploration-artifacts.mjs
node tools/test-module-redesign.mjs
node tools/test-preserved.mjs
node tools/test-preview-assets.mjs
node tools/test-exploration-scenic-browser.mjs
# 需最新 build/web-exploration-review 构建
node tools/test-exploration-scenic-cocos.mjs
```

本地预览：http://127.0.0.1:4173/?full&capsule&view=exploration

## 验证范围

本轮进行了本地浏览器和真实 Cocos 引擎验收，未上传发布，未声称完成微信手机真机验收。

2026-10-19 已将本轮完整改动上传至微信开发版 `0.7.39`（AppID `wxb140176ffc55da43`），CLI 返回 `√ upload`，回执为 `temp/logs/wechat-upload-0.7.39.json`。上传主包 3,085,313 字节，总包 30,715,317 字节；七张最终包图集经调色板 PNG 编码控制包体，源美术保持原样。手机真机验收尚未进行，构建步骤及测试限制见 `BUILD_WECHAT.md` 的 0.7.39 记录。

全量 npm test 在战斗测试的 PathRun.ts SHA256 基线校验处停止。该文件相对 HEAD 无修改，此问题在本轮重做前已经存在；没有更改战斗代码或放宽基线来绕过失败。探索相关测试均已通过。

## 2026-10-19 截图反馈修复

- 路线牌直接展示时长、机缘数、风险、收获倍率与稀有倍率；根据屏高调整地图留白。固定底栏同步所选路线风险，滚动区与底部云纹保留间距，短屏可完整展开路线与同行弟子信息。
- 游历见闻改为独立的绢纸长卷，按地点、事件和所得连续排版；仅延伸空白纸面，上下卷轴金饰保持比例。已发生事件展示资源、材料、基础修为和法宝，未发生事件不提前揭晓。动态名称使用完整字体，避免 Cocos 位图标题字库缺字。
- 日志支持长文和七条事件独立滚动，返回恢复原游历页面位置，完成后保留返回与领取两个操作。气运之子资源倍数与实际奖励一致，法宝数量不翻倍。领取时存档失败会显示错误提示，保留任务与奖励，失败回滚测试通过。
- 弟子图标与脚底光影固定于出发锚点，移除路径采样动画，保留计时和机缘进度。
- 类型检查及地图、地形、三态、境界、法宝、存档、跨模块、新日志与布局专项检查通过。Canvas 和 Cocos 在 390×844、375×600 的真实触摸、滚动、见闻返回、存档恢复、领取防重、再次出发与调整流程通过。Cocos 截图见 `docs/screenshots/exploration-20261019/cocos/`。
- 2026-10-19 已上传微信开发版 `0.7.40`，CLI 返回 `√ upload`，回执 `temp/logs/wechat-upload-0.7.40.json`：主包 3,085,313 字节，总包 30,723,229 字节。发布前重新通过类型、十项专项、Canvas/实际 Cocos 交互和微信分包校验；尚未进行手机真机验收。
