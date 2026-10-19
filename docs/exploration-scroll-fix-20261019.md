# 游历收获滚动与准备页样式修复 · 2026-10-19

依据用户提供的 `1525030965.mp4` 和本轮山河游历原型图修复。代码和验证产物保留在工作区；按后续上传指令，已于北京时间 20:05 上传微信开发版 **0.7.43**，包含本轮全部修复。上传前再次核对源码和构建 SHA256，分包校验通过；CLI 明确返回 `√ upload`，退出码 0。微信回执主包 3,085,313 字节、总包 31,154,916 字节，六分包齐全，见 [上传摘要](screenshots/exploration-scroll-fix-20261019/wechat-upload-0.7.43.json) 和 [原始回执](screenshots/exploration-scroll-fix-20261019/wechat-upload-0.7.43.raw.json)。

## 根本原因与修改

### 收获滚动卡顿和顶部重叠

`GameApp.cacheKey()` 对收获、见闻返回空键，而原 `patchPage()` 遇到 `clipArea` 直接放弃复用。每次拖动都重新创建整页文字、图片、裁剪 Mask 与事件节点，旧节点随后销毁。视频中的内容呈阶跃移动；同场景 Cocos 测量确认了频繁重建。

现在保留当前裁剪页的渲染对象，拖动时更新位置和裁剪命中框。离屏按钮保留原始 `scrollAction` 绑定，重新进入视口后恢复真实触摸响应；页面结构或 Mask 边界变化时仍重建。父子节点移动用旧布局快照计算，避免重复位移。

原收获页标题、路线、副标题属于滚动正文，固定云层先绘制，正文会经过顶部安全区域并覆盖云层。现在三行标题固定在顶层，正文 Mask 从标题下方开始；滚动前后和反向滚回时，标题区域像素完全一致。

### 资源与路线牌样式

原资源文字直接叠在明亮、复杂的地图上，对比度不足。原选中路线虽使用青玉框，却又盖了一层米白面板，掩盖选中底色。

- 灵石、灵草、淬灵晶改为共用半透明深青背板，使用独立标签、图标和浅金数值，文字对比度专项检查达到 4.5:1。
- 选中路线保留完整青玉底，标题及时间为浅金色，整体放大并抬高；未选中牌保持象牙白和深色文字。每牌显示真实分钟数与地点数，底部金饰区域留空，避免文字压住装饰。
- 按原型补回地区书法标题和副标题，将风险、收获、稀有倍率整理到一行摘要；同行弟子改用透明立绘，旁边显示姓名、境界、气运及更换入口。
- 准备页在长短屏保持首屏完整，地图、节点仍使用相同投影。路线详情、派遣、奖励、存档规则不变。

## 验证结果

| 检查 | 结果 |
| --- | --- |
| `npm run typecheck`、完整 `npm test` | 全部通过，退出码 0 |
| Canvas / 实际 Cocos 游历专项 | 四地区、三路线、长短屏、详情、派遣、日志、重载、领取防重、再次游历及调整通过 |
| 实际 Cocos 滚动专项 | 30 次更新保持同一个页面根节点和 Mask，零销毁；顶部像素一致；离屏按钮重新出现后可点击 |
| 跨模块审查 | 30 轮切换中节点世界坐标与布局一致；追加检查节点数稳定，无游戏脚本异常 |
| Creator 3.8.8 Web / 微信构建 | 19:46:29 / 19:50:53 完成；成功退出码 36 |
| 微信纹理优化、分包整理与校验 | 全部通过；本地主包 3,101,435 字节，总包 31,178,462 字节，六分包齐全 |

同一桌面 Chrome / Cocos WebGL 场景下，30 次拖动渲染的平均 JavaScript 耗时由 **16.48 ms 降至 0.33 ms**；页面根节点 / Mask 创建数从 30 / 30 降至 1 / 1，销毁次数从 31 降至 0。这是桌面渲染调用测量，不代表手机整帧帧率；iOS/Android 微信真机表现仍需实际验收。

新增 `tools/test-exploration-scroll-cocos.mjs`，运行前需最新 `build/web-exploration-review` 和 4173 预览服务。`test-exploration-scenic-cocos.mjs` 支持 `EXPLORATION_REVIEW_OUTPUT`，本次指向独立证据目录，历史截图未覆盖。源码/产物 SHA256、包体与滚动原始数据见 [构建摘要](screenshots/exploration-scroll-fix-20261019/build-summary.json)。本机完整日志在 `temp/exploration-fix-20261019/`。

## 本轮实际 Cocos 截图

- 准备页：[长屏](screenshots/exploration-scroll-fix-20261019/cocos/before.png)、[短屏](screenshots/exploration-scroll-fix-20261019/cocos/before-short.png)。
- 选中态：[稳妥](screenshots/exploration-scroll-fix-20261019/cocos/route-0.png)、[深入](screenshots/exploration-scroll-fix-20261019/cocos/route-1.png)、[险地](screenshots/exploration-scroll-fix-20261019/cocos/route-2.png)。
- 收获页：[短屏顶部](screenshots/exploration-scroll-fix-20261019/cocos/result-short.png)、[短屏滚动到底](screenshots/exploration-scroll-fix-20261019/cocos/result-short-rewards.png)。
- 性能对照：[修复前](screenshots/exploration-scroll-fix-20261019/baseline-metrics.json)、[修复后](screenshots/exploration-scroll-fix-20261019/fixed-metrics.json)。
