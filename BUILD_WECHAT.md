# 微信小游戏构建（Creator 3.8.8）

本机使用 Cocos Creator 3.8.8 已构建微信小游戏。Creator 输出的自定义 Asset Bundle 和内置 `main` / `internal` 包需要登记到微信小游戏的 `game.json` 分包列表；未整理直接上传会把约 25 MB 全部算进 4 MB 主包，导致微信开发者工具拒绝。项目提供了构建后的分包整理脚本。

1. 用 Creator 3.8.8 导入本项目，等待资源数据库与脚本编译完成。
2. 打开 `assets/scenes/Home.scene` 并运行预览，确认 Console 无脚本或资源错误。
3. 打开“项目 → 构建发布”，新建构建任务，平台选择“微信小游戏”。
4. 名称 `qingyun-sect`；参与构建场景仅勾选 `Home.scene`，设为启动场景。选择**竖屏 portrait**。设计分辨率 750×1334，Fit Width 开、Fit Height 关（代码也设置 FIXED_WIDTH）。
5. 保留已配置的小游戏 AppID，输出目录选 `build/wechatgame`，执行构建。命令行正式构建可使用 `CocosCreator.exe --project E:\qingyun --build "configPath=E:\qingyun\tools\wechat-build-release.json"`；配置将未使用的 3D 物理后端切为内置实现，给微信 4 MB 主包留出余量。
6. Creator 构建完成后，在项目根目录执行 `npm run prepare:wechat`。该脚本整理 `main`、`internal` 和四个自定义资源包，更新 `game.json` 与 Creator 的资源包配置，并将各美术包的 `index.js` 写入分包入口 `game.js`。入口必须执行 Cocos 的前置模块注册，否则真机虽能下载分包，`loadBundle` 仍会报 `Unable to instantiate virtual:///prerequisite-imports/...`。
7. 执行 `npm run verify:wechat`，确认四个美术分包都有图片，且运行入口已注册 Cocos 前置模块。随后在微信开发者工具选择“小游戏 → 导入”，目录选**生成的构建目录** `build/wechatgame`，即含 `game.js`、`game.json` 和 `project.config.json` 的目录，不是项目根目录。每次外部重建后，先用开发者工具 CLI `quit --project E:\qingyun\build\wechatgame` 退出旧项目，再执行上传或预览，避免 IDE 沿用上一次的包体缓存。上传报告的各分包大小须与本地 `npm run prepare:wechat` 输出一致。
8. 2026-10-03 的 0.7.25 构建主包 2,811,903 字节、全部文件 28,856,113 字节。先在开发者工具的包体分析确认主包低于 4 MB，再预览；仍需在 iOS/Android 真机检查刘海、挖孔、胶囊、底部手势区、资源分包加载、内存与帧率。SafeAreaAdapter 自动计算安全边距。

## 真实环境待验项目

- Home.scene 无 Missing Script，GameApp 生成 Canvas、UICamera、HomeUI。
- 每个美术分包只调用一次 `assetManager.loadBundle`，再从该 Bundle 加载多张图片；真机若缺图，优先检查控制台的分包加载错误，以及对应分包 `game.js` 是否包含 `virtual:///prerequisite-imports/<包名>`。
- `assets/gameplay-art/{world,sprites,furnace}` 中的场景、敌人、飞剑和灵兽图导入为 Sprite Frame；分别核对 Bundle 名称 art-world/art-sprites/art-furnace、微信压缩类型“小游戏分包”，并确认 assetManager.loadBundle 后各图加载成功。
- 主殿、角色、四入口显示正常；相机仅渲染 UI_2D。
- 四入口、状态卡、资源栏、招募、设置、角色、导航逐一点击；弹窗遮罩阻止下层点击。
- 弟子名册筛选、排序、分页、详情与返回；招募一次后扣 1 枚令、增加 1 名弟子，关闭重启后状态一致。
- 锁定弟子不能遣散；解锁后需要确认；遣散不返还资源；最后一名弟子不能遣散。真实设备确认本地存储可读写。
- WAV 导入为 AudioClip，首次交互后音乐/音效播放，开关保存；切后台暂停音乐，切回按设置恢复，静音状态不被自动打开。
- 炼丹选方/选人、确认消耗、倒计时、完成领取、丹匣品质数量正确；开炉后关闭重进仍恢复同一炉，领取后重启不重复发药。
- 炼丹中与待领取的弟子不能遣散；丹炉占用、资质不足、材料不足、保存失败均不产生额外消耗。
- 至少一次 iOS 与 Android 真机检查，确认字体回退、触摸和回弹正常。
- 探索派遣、关闭重进、一次领奖；招募令与材料同步更新，任务弟子不能重复派遣或遣散。
- 青云山外三道途分别单弟子入场，检查剑修飞剑、儒修法印、御兽灵兽；摇杆移动、灵气三选一、丹药、精英与 Boss 的胜负结算；刷新中断后可归还未用丹药，奖励不能重复结算。
- 培养突破、丹药消耗；离线八小时封顶、重复领取不发奖励。
- 旧弟子/炼丹存档迁移至统一根键后内容不丢失；保存失败不扣资源、不清任务。不同运行环境不共享存档。
- 探索场景裁切 Mask、五行印记、受击闪光、短屏文字与触摸区域；实际性能需在 iOS/Android 测量。
- 版本 0.7.5 已于 2026-09-25 使用微信开发者工具 CLI 上传到已配置的小游戏 AppID；上传报告显示主包 3,885,841 字节、全部文件 26,439,877 字节。开发版本上传成功，微信审核及正式上线状态仍以微信公众平台为准。
- 版本 0.7.23 已于 2026-10-03 使用微信开发者工具 CLI 上传到 AppID `wxb140176ffc55da43`；上传报告为 `temp/logs/wechat-upload-0.7.23.json`，主包 2,811,903 字节、全部文件 27,533,516 字节。两张不透明战斗场景图改为高质量 JPEG，原 PNG 备份于 `E:\qingyun-backups\wechat-asset-20261003`。审核及正式上线状态仍以微信公众平台为准。
- 版本 0.7.24 已于 2026-10-03 上传到同一 AppID 的微信开发版本；上传报告为 `temp/logs/wechat-upload-0.7.24.json`，主包 2,811,903 字节、全部文件 28,024,218 字节。弟子六页改为独立山水背景、人物立绘和动态控件，旧原型整图移至 `docs/ui-reference/prototype`，不参与运行时资源包。浏览器预览核对 750×1280、750×1600 两种画幅，全部自动化检查通过。正式审核与发布需在微信公众平台登录后操作。
- 版本 0.7.25 已于 2026-10-03 上传到同一 AppID 的微信开发版本，并成功生成预览码；完整上传与预览报告分别为 `temp/logs/wechat-upload-0.7.25.json`、`temp/logs/wechat-preview-0.7.25.json`，预览码为 `temp/logs/wechat-preview-0.7.25.png`。主包 2,811,903 字节、全部文件 28,856,113 字节。本版修正弟子页切换时底栏位置和动画抖动，重绘名册、详情、修炼页的国风控件、书法字体与图标，并为系统中的六件法宝接入独立模型图；页面由控件与资源组合，未把原型整图用作背景。类型检查、自动化检查、微信分包校验与 Creator 正式构建通过。微信公众平台扫码登录后方可继续提交审核与正式发布。
- `tools/verify-final-rogue.mjs` 按 0.05 秒步进走完首关：150 秒 Boss 登场，138 只普通怪预算、同屏峰值 26、两只精英必掉灵气与灵露、190 秒未击败 Boss 自动结束；另验证提前击杀立即胜利。该脚本是逻辑模拟，真机帧率与触控仍须在 iOS/Android 设备上测量。

官方参考：[微信小游戏发布](https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/publish-wechatgame.html)、[项目设置](https://docs.cocos.com/creator/3.8/manual/zh/editor/project/)。


