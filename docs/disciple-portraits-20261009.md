# 弟子独立形象（2026-10-09）

已生成并接入 36 张独立仙侠立绘，男、女各 18 张；初始四名弟子各有独立形象。每名弟子的 appearanceId 随存档保存，名册、详情、招募揭晓、修行、破境仪式和成功结果使用同一张本人立绘。

当前宗门上限 30 人。分配时避开所有在宗弟子及本次另外两名候选人的形象，已分配形象不会因排序、招募、重启或其他弟子离宗而改变。离宗后释放的形象可以用于后续新人；这是本地 36 张形象库，不是无限在线生成服务。

旧存档缺失、无效或重复的形象编号会确定性补齐，优先保留已有有效编号。读取时不覆盖原存档，下次成功操作才随正常事务保存；写入失败仍回滚。

## 素材

- 游戏资源：`assets/gameplay-art/home/disciple/portraits/p01.jpg` 至 `p36.jpg`，600×800，合计 2,706,703 字节。
- 总览：`docs/screenshots/disciple-portraits-20261009/portrait-library.jpg`。
- 36 条最终生成提示词、原图路径、SHA-256 和导出信息：`docs/art-source/disciple-portraits-20261009/manifest.json`。
- 使用内置 image_gen 逐张生成。`tools/export-disciple-portraits.py` 仅缩放及 JPEG 导出，并生成 Cocos 元数据。
- 被替换的通用角色及仪式图已移至 `docs/art-source/disciple-portraits-20261009/previous-art/`，保留追溯，避免占用游戏分包。

## 本地验证

- TypeScript 类型检查通过。
- 完整回归涉及的全部测试通过：领域系统、战斗/副本/探索浏览器、20 次界面切换、资源完整性、修行流程以及四种手机尺寸的 24 张截图检查。首次并行浏览器检查发生导航超时，拆为顺序执行后全部通过；实际 Cocos 专项中的结果页返回动作已按现有界面修正并通过复测。
- 独立形象逻辑：30 人不重复、三名候选人不重复、连续 100 次离宗再招募、旧存档迁移、失败写入回滚、跨页面身份一致通过。
- Cocos 3.8.8 Web 与微信小游戏正式配置构建成功。
- 实际 Cocos WebGL 验收通过：初始四人的纹理资源不同、男女弟子修行及破境成功、候选人与结果立绘一致、满员 30 人与 375×600 小屏；无脚本或控制台错误。截图位于上述截图目录，脚本为 `tools/test-disciple-appearance-cocos.mjs`。
- 针对本次 Web 构建的加载回归通过：真实进度、加载失败重试、超时提示、短屏布局和淡入清理。可运行 `node tools/test-startup.mjs http://127.0.0.1:4173/build/web-portrait-review/index.html` 重验。
- 微信资源与加载流程校验通过：主包 2.70 MB / 4 MB，总包 29.68 MB / 30 MB；36 张纹理均已打入 art-home。
- 本地微信构建目录：`build/wechatgame`。2026-10-09 已上传 0.7.32 开发版，AppID `wxb140176ffc55da43`，回执 `temp/logs/wechat-upload-0.7.32.json`；真机验收待进行。
