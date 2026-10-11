# 首页仙阵动画加载

首页启动界面改为《万道归宗录》仙阵：双向旋转光点、五行符文、呼吸光晕、漂浮灵气和发光进度条。绘制不依赖下载的图片或字体，资源未到齐时也能显示动画。

StartupView 同时供 Cocos 和启动 Canvas 使用。微信引擎初始化前的 first-screen 每 50ms 更新一次背景纹理，资源进度不变时继续播放；首页资源阶段沿用真实进度、超时重试和淡入。prepare-startup 支持替换旧版启动画面并可重复执行。

验证：TypeScript 检查、Creator 3.8.8 微信构建、分包检查、WebGL 首屏渲染与释放均通过。固定进度两帧画面对比确认动画持续；检查 375×600 和 375×844 重试布局。截图位于 docs/screenshots/startup-animation-20261010。

本地构建：build/wechatgame。2026-10-10 已上传微信开发版 0.7.33 至 AppID wxb140176ffc55da43，CLI 回执为 temp/logs/wechat-upload-0.7.33.json；上传报告主包 2,820,991 字节，总包 31,108,546 字节。未进行手机真机验收，未提交审核或发布正式版。
