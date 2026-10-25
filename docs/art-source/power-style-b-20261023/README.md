# 战力展示方案 B · 赤金焰纹

采用用户确认的 B 稿：开放式赤金火焰、剑纹徽记、实时立体金字。首页展示宗门总战力，名册将个人战力独立成行，详情页在身份信息下展示个人战力。8 人上限与超过 8 人的旧档兼容逻辑保持一致。

## 资源与来源

- `assets/gameplay-art/home/ui/power-flame-b.png`：2026-10-23 由内置 ImageGen 生成，参考用户选定的 B 稿；2172 × 724，透明 PNG。保留生成原图，运行时用统一裁切区域排版。
- `assets/gameplay-art/home/fonts/power-gold.png`、`.fnt`：字体编译产物，含数字、逗号、小数点、万、亿、总、战、力，共 17 个字符。无需在设备上安装字体。
- `assets/scripts/ui/PowerFontData.ts`：同一编译器导出的字形度量。Canvas 与 Cocos 均按这些宽度排版；Cocos 用 BitmapFont 绘制。
- 数字来源：[Lora Italic，Google Fonts](https://github.com/google/fonts/tree/main/ofl/lora)，字重 700；许可见 [OFL-Lora](../../licenses/OFL-Lora.txt)。
- 中文来源：项目已有 Ma Shan Zheng 字体；许可见 [OFL-MaShanZheng](../../licenses/OFL-MaShanZheng.txt)。
- 字体经编译重命名为 QingyunPowerGold。上述开源许可适用于衍生字体资源。

## 重建

运行 `python tools/build-power-font.py`，需要 Pillow，源字体存放于：

- `temp/fonts/Lora-Italic.ttf`，源文件 [Lora-Italic[wght].ttf](https://raw.githubusercontent.com/google/fonts/main/ofl/lora/Lora-Italic%5Bwght%5D.ttf)，SHA-256：`22d8d8854b53807aa664ca34f2031a9ed57a1d0dea296b8b96cdd3aad937a2b3`。
- `temp/fonts/MaShanZheng-Regular.ttf`，与原有字体构建流程共用，SHA-256：`6d2546bb189c732a8ca29af9e22457b152387d158aa459e4ac2ce1e51788b7fb`。

字体图集、FNT、Cocos 元数据与 TS 度量需一同提交。游戏运行只读取已编译资源。

## 验证

- `node tools/test-combat-power.mjs`：实时值、格式化、布局边界及装备/境界变化。
- `node tools/test-combat-power-browser.mjs`：四种手机尺寸、长姓名、大数值、8 人限制与重载。
- `node tools/test-combat-power-cocos.mjs`：Cocos 真正运行的位图字、单行不换行、长短屏及大数值截图。默认读取 `build/web-power-b-release/`，可通过 `POWER_COCOS_URL` 指定其他本地 web-mobile 构建。
- 截图输出到 `temp/power-b-review/`。

## ImageGen 提示词

```text
Use case: precise-object-edit / game UI production asset.
Create a real production-ready TRANSPARENT PNG ornament extracted and reconstructed from the selected "方案 B · 赤金焰纹" concept sheet in the provided image. The target is ONLY the horizontal RED-GOLD FLAME UNDERLINE WITH THE GOLD SWORD SIGIL used underneath combat power numbers. Do NOT create a new concept sheet.
Output one single horizontal ornament, landscape aspect 3:1, at high resolution. Truly transparent alpha everywhere outside the ornament; no white or black canvas and no checkerboard pixels. The artwork occupies about 92% width, centered vertically, with safe transparent margins, its own silhouette roughly 5:1.
Exactly match the approved visual style: at the left a beautifully crafted small four-point golden sword crest with a red gemstone, diagonal spear-like tips and crisp raised metal bevels. To its right, a low horizontal sweep of wine-red / vermilion painted flame, ending in tapered sharp flame tongues on the far right. Along the bottom, elegant warm-gold/ivory flame contour streaks. Tiny ember fragments only at outer edges. This is an open irregular calligraphic flame silhouette, not a plaque, box, scroll, capsule, or solid rounded rectangle.
CRITICAL: remove ALL text and numbers. NO Chinese labels, NO 72,500, NO 128.6万, NO placeholder, NO border, NO watermark. The numeric value and caption are drawn dynamically in code later. Reserve a calm dark red low-contrast area from about 20% to 84% of the ornament width and 30% to 72% of its height for legible live gold lettering. Flame tongues must not rise across that lettering region; keep the main golden highlights BELOW the future text baseline.
This needs to look as close as possible to the reference's bottom enlarged B component after removing its letters/numbers, with slightly simpler ornament to remain readable when displayed at 220x55 pixels. High-end Chinese xianxia RPG UI illustration, rich golden metal, deep red lacquer-like ember shadow, sharp visible flame edges, restrained glow. No green elements. No faces, no portraits, no scene, no additional symbols or duplicates. Only one blank red-gold combat power flame ornament with the integrated left sword crest.
```
