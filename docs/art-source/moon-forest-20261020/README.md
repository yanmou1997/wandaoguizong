# 第四关「幽月古林」美术来源

- 生成日期：2026-10-20（Asia/Shanghai）。
- 生成方式：内置 `image_gen`，使用 `imagegen` 技能；未调用 CLI/API，也未手工绘制或截取参考图。
- 参考：用户提供的「元婴副本 / 幽月古林 / 幽月狐君」机制与美术说明图，作为角色、场景和配色参考；无参考图像素被拼入资源。
- 用途：第四关战斗地图与幽月狐君双阶段图集。
- 编辑范围：生图负责内容与透明边缘；Sharp 仅用于等比缩小、格式转换和压缩。

## 文件

| 文件 | 尺寸 | 字节 | 说明 |
| --- | --- | ---: | --- |
| `assets/gameplay-art/world/moon-forest.jpg` | 1024 × 1024 | 336663 | 暗蓝石地、月纹、紫花古林；JPG quality 88 / mozjpeg |
| `assets/gameplay-art/sprites/moon-fox-atlas.png` | 1024 × 512 | 185070 | 两栏透明 PNG，256 色调色板、保留 alpha |
| `source-moon-forest.png` | 1254 × 1254 | 原始输出 | 地图生图源，位于本目录 |
| `source-moon-fox-atlas.png` | 1774 × 887 | 原始输出 | 修正留白后的图集生图源，位于本目录 |

运行时两张图片总计 521733 字节，均以 Cocos `texture` 类型导入，通过 `/texture` 子资源载入。来源图片不进入运行时资源目录。

图集裁切：左栏 `x=0,y=0,w=512,h=512` 为「幽月狐君」；右栏 `x=512,y=0,w=512,h=512` 为「幽月狐君·血月」。两栏同一姿态，均面向左下；保留各栏完整方形，避免再次 trim 后两阶段尺寸跳动。alpha > 10 的可见范围：左栏局部坐标 `(56,52)..(485,481)`，右栏局部坐标 `(32,60)..(463,480)`。所有轮廓都在各自裁切范围内。

透明性验证：PNG 有真实 alpha，背景 alpha=0。某些图片查看器会显示调色板透明颜色的青灰 RGB 或极低 alpha 品红边缘，浏览器合成已验证无底色矩形及明显边缘问题。不要将预览底色烘焙进图集。

## 地图生成提示词

```text
Use case: stylized-concept
Asset type: square 2D action roguelite game environment background, camera overhead high angle.
Primary request: create a Chinese xianxia moonlit ancient forest boss arena named 幽月古林, as a fresh standalone game map illustration. Paint a broad open circular paved clearing in cool midnight blue stone, intricate but subtle lunar rune circle in the center, weathered cracked stone slabs, faint blue moonlight traces on the floor. The central 65 percent of the picture must be clear flat traversable floor with no large obstructions, useful for real-time combat readability.
Style/medium: polished hand-painted semi-realistic Chinese fantasy game environment, richly painted natural surfaces, calm blue-lilac nocturnal lighting, strong readable shapes.
Composition/framing: square 1:1 image, high overhead three-quarter perspective approaching top-down, no visible sky or horizon. Arena floor dominates the image. Along the extreme outer perimeter only: gnarled dark ancient trees with pale lilac flowers, mossy blue rocks, soft patches of grass, a few small traditional warm amber lanterns. A modest ancient broken crescent stone monument near the upper perimeter. Keep these border decorations on the outermost 15-20 percent; unobstructed middle. The lunar circular stone rune is concentric and large but not a raised platform, subtle blue engraved details.
Lighting/mood: luminous cold moonlight, blue indigo shadows, delicate violet blossoms and sparse floating silver motes, mysterious serene ancient night forest. Floor value contrast is deliberately subdued so player and enemy sprites stand out.
Constraints: absolutely no people, no creatures, no boss, no weapons, no characters, no signs, no lettering, no labels, no interface, no frame, no logos, no watermark, no diagrams, no inset images. Complete square painted background edge to edge. Do not recreate the reference infographic.
```

## 双阶段狐君初次生成提示词

```text
Use case: stylized-concept
Asset type: transparent PNG game character sprite atlas: exactly TWO equal square cells arranged horizontally, total aspect ratio 2:1.
Primary request: two phase variants of the same magnificent nine-tailed moon fox boss, for a Chinese xianxia action roguelite. LEFT CELL: first phase icy white moon fox. RIGHT CELL: same exact fox and same pose in crimson blood-moon second phase.
Subject: a crouching white nine-tailed fox with a small sleek fox head, long pointed ears, pink-red eyes, fierce elegant expression, slim powerful legs, delicate gold and dark navy crown and forehead armor, intricate gilt crescent motifs. Nine spectacular fluffy plume tails curve upward and fan behind the body. White fur with cool silvery blue-lilac edge glow in LEFT cell. In RIGHT cell same pale fur, same gold/navy armor structure, tails gain crimson pink flame glow and dark scarlet tips, gold armor illuminated red. Both variants must remain recognizable as the same boss.
Style/medium: polished detailed hand-painted semi-realistic Chinese fantasy RPG boss sprite, readable silhouette, sharp appealing fur shapes, rich but clean color separation.
Composition/framing: equal 1:1 imaginary left and right cells. Each fox centered horizontally in its own cell and fits entirely within that cell with at least 8 percent transparent padding on all four sides. Both foxes identical character scale, identical pose, identical body proportions, identical footprint baseline, no inter-cell overlap. Camera high three-quarter overhead view. BOTH foxes face towards lower LEFT, snout at lower-left, tails spread toward upper-right. Full body visible including all tails, ears and paws. Head low, shoulders raised, front paws spread, poised for a sweeping attack.
Background: genuinely transparent RGBA background. No ground plane, no ground patches, no shadow, no drop shadow, no fog cloud behind or beneath. Only the isolated fox shapes and a narrow soft magical edge glow that does not touch cell boundaries.
Constraints: exactly two foxes; no additional creatures, no humans, no labels, no text, no cell borders, no lines, no UI, no chart, no watermark, no decorative frame. Absolutely no black or white opaque background. This is a usable character texture atlas, not a presentation.
```

## 图集留白修正提示词

第一次输出尾尖接近画布边缘，以下内置 image_gen 编辑恢复完整尾尖并扩大透明留白。保留该修正版作为最终源图。

```text
Edit this two-cell fox boss atlas with only one targeted composition correction: each fox must be smaller inside its cell with much more transparent margin. Keep every visual identity detail, pose, facial design, armor, tails and exact left cool-blue/right crimson color distinction. Keep two equal horizontal square cells, overall aspect ratio 2:1. Restore complete natural tail tips at the top and any other tips currently touching the canvas border, then place each full fox silhouette centered at the same scale occupying at most 76 percent of its cell width AND 76 percent of its cell height. Maintain at least 12 percent of the square cell completely transparent on EACH of its four edges. Both foxes must fit entirely inside their own left/right cells, same size and baseline, never touch any outer edge or the middle dividing line. All tails, fur wisps, ears, paws and glow fully inside that margin. No ground, no shadows, no solid background, no cell divider, no text. Genuine RGBA transparency. This is still a 2-cell horizontal game sprite atlas.
```

## 生成追踪

- 地图：`C:/Users/MYPC/.codex/generated_images/01a1550e-9cf6-7af3-9e52-a50adb25accf/exec-06ad4a86-0a43-4e1a-b754-ca6d22261ef8.png`
- 图集初稿（未交付）：`C:/Users/MYPC/.codex/generated_images/01a1550e-9cf6-7af3-9e52-a50adb25accf/exec-ea3fa736-c572-482d-bbe5-ce7bae4fa8ac.png`
- 图集修正版：`C:/Users/MYPC/.codex/generated_images/01a1550e-9cf6-7af3-9e52-a50adb25accf/exec-3751fa63-c2f7-4cf3-962f-a6d825ecd562.png`
