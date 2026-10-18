# 仙侠画卷初始加载页 · 2026-10-17

根据本次提供的参考图，将原来的几何飞剑首屏改为《万道归宗录》仙侠画卷。保留仙宫、三职业角色、灵兽及书法标题；叠加宫阙光环、缓慢流云、上浮金尘、剑光和独立绘制的青玉金边进度条。底部文案为“正在踏入仙途…”，完成后显示“山门已启”，随后淡入首页。

## 运行与实现

- `assets/scripts/ui/StartupView.ts` 提供三端共享的画面元素。所有动画使用固定元素 ID，不随帧数累计节点；竖屏等比铺满，横屏保留完整竖向画卷。
- `StartupCanvas.ts` 负责浏览器与微信引擎启动前的绘制。背景图尚未就绪或失败时，显示程序绘制的山色、游戏名和进度条。
- `GameApp.ts` 通过 `Home.scene` 的序列化 SpriteFrame 提前载入画卷，在第一次绘制前注册素材。同步修正动态渐变重绘的四边形，保证进度条更新时与首帧一致。
- 微信 `prepare-startup.mjs` 升级到 v3，直接复用主包 resources 内的 JPG，避免重复占用包体。支持旧版补丁升级和重复执行；本地图加载失败或超过 5 秒会降级并继续启动。
- 浏览器预载背景图，尊重减少动态效果的系统偏好。状态可由辅助技术读取，重试保留独立按钮。
- 进度继续绑定完成的必要资源：引擎阶段 0–35%，场景资源阶段 35–99%，真正就绪后到达 100%。动画时间不推动下载进度；加载失败、超时、重试与首页淡入逻辑保留。

## 素材

运行时文件：[immortal-scroll.jpg](../assets/resources/startup/immortal-scroll.jpg)，750×1333，261,311 字节。使用内置 imagegen 编辑用户参考图，清除烘焙在画面中的旧进度条和旧加载文字，再进行 JPEG 编码压缩。未使用 CLI/API 模式。图中标题和角色属于背景画卷，底部进度及状态由代码实时绘制。

最终 imagegen 提示词：

> Use case: precise-object-edit. Asset type: portrait background artwork for the existing Chinese fantasy game startup loading screen, 9:16 aspect ratio. Input image 1 is the edit target. Preserve the entire composition, characters, faces, poses, sword, giant white spirit beast, teal robes, scholarly man, floating mountains, clouds, distant golden palace, and the large black-and-gold Chinese calligraphy title 万道归宗录, and the subtitle exactly as in the supplied image. Change ONLY the bottom loading UI: completely remove the ornate horizontal gold progress bar near the bottom and remove the text 正在踏入仙途… below it, seamlessly reconstructing the clouds, rocky mountains and water behind these removed UI elements. Keep the bottom relatively dark slate teal as in the source, so a live gold progress bar can later be drawn by code. No replacement bar, no new text, no new frame or border. Preserve the exact high-detail cinematic illustration style, luminous ivory cloud sea, gold celestial light and restrained teal-blue palette. Return the complete full portrait composition, without cropping any edges.

## 验证

运行 `npm run preview` 后可查看浏览器预览。专项检查：

```powershell
npm run typecheck
node tools/test-startup-presentation.mjs --video
node tools/test-startup.mjs http://127.0.0.1:4173/build/web-startup-review/index.html
npm run prepare:wechat
npm run verify:wechat
node tools/test-startup-first-screen.mjs
```

画面测试覆盖 375×600、375×667、375×844、750×1334、1280×720。代表截图、固定进度动画录像与结果保存在 [startup-scroll-20261017](screenshots/startup-scroll-20261017/)；重新运行测试会生成完整截图组。

已通过类型检查、CompactGraphics 检查、三项启动专项、Creator 3.8.8 Web/微信构建与微信分包校验。Cocos 普通加载状态为 54 个节点、2 个文字节点，连续帧复用全部节点；进度 20% 与 80% 分别绘制 104.4 与 417.6 单位宽度的填充。真实断包重试、超时、淡入和释放通过，浏览器测试均无页面错误。

微信首屏直接解码 resources/native 中的 JPG，与源文件 SHA256 一致；不新增重复的背景副本。本次产物位于 `build/wechatgame`。2026-10-17 已通过微信开发者工具 CLI 上传 `0.7.35` 开发版至 AppID `wxb140176ffc55da43`，CLI 返回 `√ upload`。上传回执为 `temp/logs/wechat-upload-0.7.35.json`：主包 3,085,313 字节，总包 31,377,153 字节，均低于 4 MB / 30 MB 限制。尚未设置体验版或提交审核。

同一构建已生成预览码 `temp/logs/wechat-preview-0.7.35.png`，CLI 返回 `√ preview`；预览回执 `temp/logs/wechat-preview-0.7.35.json` 与上传回执的包体大小完全一致。微信“版本查看”中若体验版仍为旧号，需要在公众平台版本管理中另行将新开发版设为体验版。

手机真机画质与性能仍需在微信开发者工具及实际设备上验收。
