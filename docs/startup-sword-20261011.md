# 无文字飞剑加载动画 · 2026-10-11

初始加载改为悬浮灵剑、双向穿云飞剑、剑气拖尾、漂浮灵光与分层山雾。正常加载不显示圆形法阵、标题、符文文字、提示语或百分比；九段小灵光随真实资源完成量点亮。加载停滞时动画继续，失败时才显示原因与「重新连接」。

`StartupView` 共用于 Cocos 场景、浏览器预览和微信引擎首屏，完全程序绘制，无新纹理或字体下载。保持真实资源进度、失败重试、输入阻断及首页淡入。重试绘图和浏览器点击区共用 `startupRetryBounds`，覆盖短屏与横屏。

Cocos 3.8.8 Web/微信 Graphics 不应用普通节点的 UIOpacity。启动页图形现将透明度写入顶点颜色，并在多边形或透明度变化时重画，避免云雾、剑光变成大片实色。72 个正常态节点使用稳定 ID，逐帧更新不重建整页；此颜色修正仅作用于启动页。

验证入口：

```powershell
npm run typecheck
node tools/capture-startup-animation.mjs --video
node tools/test-startup.mjs http://127.0.0.1:4173/build/web-startup-review/index.html
npm run prepare:wechat
npm run verify:wechat
node tools/test-startup-first-screen.mjs
```

独立 Canvas 检查覆盖 375×600、375×667、375×844、750×1334、1280×720：正常态无文字与图片请求、固定资源进度持续运动、稳定节点、真实就绪信号、错误提示和重试边界。截图、验证报告与动画视频位于 [startup-sword-20261011](screenshots/startup-sword-20261011/)，视频为 [loading-fixed-progress.webm](screenshots/startup-sword-20261011/loading-fixed-progress.webm)。

上述专项均已通过。真实 Cocos WebGL 检查确认正常态没有 Label，72 个 Node 在持续帧更新中复用，剑气顶点持续变化，光雾与进度碎片的实际顶点透明度正确刷新；超时、失败重试、短屏及首页淡入释放均通过。微信首屏的 WebGL 绘图、固定进度持续动画、纹理上传、释放及构建补丁幂等检查通过。本地微信主包 2.71 MB / 4 MB，总包 29.69 MB / 30 MB。

全量 `npm test` 被已有战斗文件哈希锁阻断：`PathRun.ts` 的 HEAD 内容已不符合 `docs/combat-balance-baseline.json` 中的锁值，Windows CRLF 也影响原始文件哈希。本次未修改这些战斗文件或锁值。

2026-10-11 已重新打包并上传微信开发版 `0.7.34` 至原 AppID `wxb140176ffc55da43`，CLI 返回 `√ upload`，回执为 `temp/logs/wechat-upload-0.7.34.json`。上传主包 2,822,114 字节、总包 31,112,281 字节。手机真机表现待本次预览验收。
