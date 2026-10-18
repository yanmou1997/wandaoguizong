# 探索角色透明立绘交付

- 36 / 36 张：`assets/gameplay-art/world/exploration-portraits/p01.png` 至 `p36.png`，全部具有配套 Cocos `.meta`。
- 全部保持 600 × 800、原角色身份与服饰。白映雪对应 p07，紫衣折扇已确认。
- 背景提取全部使用内置 image_gen；最终素材仅做等比缩小、PNG 调色板压缩，无程序抠图。
- PNG 采用 libimagequant 256 色，dither 0.6；总计 **7,034,110 bytes（6.71 MiB）**，最大单张 229,049 bytes。
- 36 张均验证含真透明像素和非透明角色像素。调色板会将主要角色区域 alpha 合并至 254 附近，保留自然边缘。
- 抽查 p01、p07、p36：人物比例、脸、发丝、衣物细节和 p36 手中鸟保持，最终尺寸未见明显色带。
- 原始 image_gen 输出保存于 `docs/art-source/exploration-polish-20261018/portraits/p01.png` 至 `p36.png`。
- 完整提示词、输入、生成源、归档路径、尺寸、alpha 统计和字节数见 `docs/prototypes/exploration-20261018-v2/portrait-generation.json`。
