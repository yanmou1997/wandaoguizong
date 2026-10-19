# 秘境试炼场景素材 · 2026-10-19

## 产物

- `assets/gameplay-art/world/trial-sanctuary.jpg`：生产环境使用的独立仙山场景，941 × 1672 px，近似 9:16；mozjpeg quality 50，236,954 bytes。
- `assets/gameplay-art/world/trial-sanctuary.jpg.meta`：参照 `exploration-qingyun.jpg.meta` 的 Cocos texture 配置，新 UUID `342e6cc7-f979-4ca6-b900-4fb04fbe5ac7`，clamp-to-edge / linear，无 alpha。
- `trial-sanctuary-source.png`：内置 image_gen 生成的无损源图，941 × 1672 px，3,590,834 bytes。
- `prompt.txt`：本轮完整生成提示词。

## 来源与处理

工具：内置 `image_gen.imagegen`，`compositing`，非 CLI/API 模式，opaque background。

参考 1 / 编辑目标：项目已有 `assets/gameplay-art/home/backgrounds/disciple-landscape.png`。保留其冷调仙山、白梅、月光、青灰楼阁的视觉风格；重新编排中景、山间桥梁、瀑布与前景石台。

参考 2 / 氛围与构图参考：用户本次提供的秘境试炼原型 `codex-clipboard-097b4bca-94ae-4e6d-91a5-da4c8fbac0cb.png`。仅参考自然环境与构图，输出不包含原型中的角色、文字、按钮、卡片和 UI。

内置工具原始输出：`C:/Users/MYPC/.codex/generated_images/01a15473-05a2-71f2-a3d9-c958f2a8565c/exec-f0fc963d-1bca-4c72-a100-34bedc98302d.png`。源图已复制至此目录，原始文件保留。

生产图最初使用 Windows System.Drawing 编码为 JPEG quality 94（829,774 bytes），随后为了满足微信包总体积限制，重新压缩为 mozjpeg quality 50（236,954 bytes），保留原生 941 × 1672 px。生产文件无裁剪、缩放、拼接、绘制或内容编辑；无损 PNG 源图始终保留。

压缩比较：System.Drawing 原尺寸 Q80/Q70/Q60 分别为 479,897 / 391,076 / 336,052 bytes；750 × 1333 的 Q80/Q75/Q70/Q65/Q60 分别为 328,213 / 298,092 / 266,962 / 245,896 / 229,335 bytes；mozjpeg 原尺寸 Q55/Q50 分别为 255,572 / 236,954 bytes。对原尺寸 Q50 与 750px Q60 在原图及 390px 宽手机显示尺度进行视觉比较，最终选择原生分辨率的 mozjpeg Q50，以保留楼阁、花枝和石台细节，且低于 245 KB 的目标。

最终编码使用 bundled runtime 的 `sharp`，从无损源 PNG 直接编码，不经过第一版 JPEG 二次转码。可在仓库根目录复现候选文件：

```powershell
node -e "const sharp=require('C:/Users/MYPC/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');sharp('docs/art-source/trial-20261019/trial-sanctuary-source.png').jpeg({quality:50,mozjpeg:true}).toFile('temp/trial-scene-q50.jpg')"
```

## 视觉检查

- 上方保留白梅枝、宗门楼阁、右侧月亮；画面中段有仙山、云雾、瀑布与石桥的景深。
- 底部保留石质平台、石灯和花枝，主按钮可覆盖石台上方中央位置。
- 图中无人物、文字、UI、边框、按钮或水印；真正的交互组件由页面代码叠加。
- 该图是连续环境素材，不是整张 UI 原型背景。
