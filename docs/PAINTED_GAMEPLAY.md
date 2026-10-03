# 场景式玩法界面重绘

用户参考：`references/07_系统场景与玩法参考.png`。参考其场景主体、墨青金边、宣纸信息层、角色阵营站位和图标操作栏；参考图中的角色名、丹方和数值未替换现有玩法。

## 已完成

- 炼丹：完整古殿丹炉插画、丹火光点、四个材料/产出槽、图标丹方卡、主炉头像、品质概率、丹匣、开炉按钮。
- 探索：独立山海地图、竹海/云泽/赤霞三处可点击地标、选中标记、派遣角色卡、图标奖励预览。
- 副本：龙渊战场、三关选择、独立守卫与妖兽、五人布阵；战斗显示左右阵营共十个独立角色、目标光圈、气血/灵力、行动序和图标技能栏。
- 采用现有玩法、存档、计时、派遣和战斗规则；所有数值、地标、角色点击区、技能都由代码叠加，图片不包含 UI 文字。

## 素材与生成记录

使用 imagegen 技能的内置 image_gen 工具生成；没有使用 CLI/API 备用模式。

| 最终路径 | 用途 | 大小 |
| --- | --- | --- |
| `assets/gameplay-art/world/gameplay-atlas.png` | 原创三列场景图集，使用中列地图与右列战场 | 3,601,893 字节 |
| `assets/gameplay-art/sprites/sprites-cutout.png` | 两位修士、守卫、妖兽、灵草、灵石、丹药、技能图标 | 3,072,339 字节 |
| `assets/gameplay-art/furnace/furnace-wide.png` | 单独宽幅丹炉构图，完整显示炉盖与炉足 | 2,494,903 字节 |

未采用的初版精灵图位于 `docs/art-sources/sprites-original.png`，不进入资源包。透明图集已经检查 PNG alpha。全体 PNG 共 11,663,082 字节，原有音频 518,488 字节；这是源文件大小，不是微信构建包体。

三份新素材分别配置 `art-world`、`art-sprites`、`art-furnace` Asset Bundle，微信平台压缩类型为 `subpackage`，不设远程 URL。Cocos 使用 assetManager.loadBundle 加载，浏览器预览从工作区读取对应 PNG。目录的 Bundle 和分包行为参照 [Cocos 3.8 官方文档](https://docs.cocos.com/creator/3.8/manual/zh/asset/bundle.html)。导入编辑器后需核对 Bundle 属性和构建输出，尚未实测微信构建。

### 场景图集提示词

Production game environment atlas, EXACTLY THREE equal-width vertical panels side by side, straight vertical boundaries at 1/3 and 2/3. Entire image landscape 3:2, each panel portrait 1:2. Original elaborate Chinese xianxia painted game art, semi-realistic high detail, antique gold, ink navy, jade and parchment palette. NO TEXT, NO LETTERS, NO NUMBERS, NO UI, NO frames. LEFT PANEL: magnificent ornate bronze and gold Taoist alchemy furnace with round yin yang emblem in an ancient open temple, furnace occupies central 60 percent width, warm flame shining below, turquoise magical smoke spiraling upward, shelves and hanging herbs at edges, misty mountains beyond. CENTER PANEL: beautiful vertical illustrated world map, winding river connecting floating mountain islands, upper left bamboo forest and jade temple, middle right pink peach blossom valley with waterfall and stone bridge, lower left dark red volcanic fortress, white cloud sea, fine Chinese painterly landscape. RIGHT PANEL: dramatic battle arena, cracked dark slate ground with circular glowing red runes, distant volcanic peaks and ruined temple, giant coiled black dragon with glowing orange horns rising in upper right third, luminous fire at edges, large spacious clear battlefield floor across middle and bottom for separate characters. Detailed beautiful polished mobile game background paintings, edge-to-edge art with strong readable composition.

### 精灵图集提示词

One production sprite atlas for an original Chinese xianxia painted mobile RPG. Precisely 4 columns by 2 rows, 8 equal rectangular cells in a landscape 3:2 image. Genuine transparent background, no floor, no shadows outside sprites, no labels, no UI borders, no text. Each sprite centered fully inside its cell with clear transparent padding and completely separated from adjacent sprites. Top row left to right: 1 full-body adult male cultivator with long black hair in flowing white and ink teal Hanfu, holding luminous jade sword, facing right in elegant battle stance; 2 full-body adult female cultivator black hair and white gold teal flowing Hanfu holding a luminous blue spell orb, facing right; 3 full-body dark obsidian armored demonic guardian with gold edges and glowing orange eyes holding a curved blade, facing left; 4 full-body fierce dark horned wolf beast with black fur and ember claws facing left. All top row figures fit from head to toe/paws within their own cell. Bottom row left to right: 1 luxurious bundle of fresh jade green medicinal herbs with white flowers and root; 2 faceted glowing blue spirit crystal cluster; 3 ornate tiny gold pedestal holding a luminous turquoise round alchemy pill with curling magical aura; 4 magnificent golden sword crossed with a blue magical flame, inventory ability icon. Rich detailed hand-painted game illustration, semi-realistic Chinese fantasy, highly polished metallic gold details, match jade teal ivory and dark navy game art. Absolutely no background inside any cell, keep all sprites fully separate and no overlaps across cell boundaries.

精灵图集生成后又使用内置工具编辑，要求保留全部八格构图，仅移除背景并输出真实透明 alpha；未通过其他图像处理工具重绘或抠图。

### 宽幅丹炉提示词

Original Chinese xianxia game background, EXTRA WIDE landscape 2.4:1 aspect ratio. Full view of a magnificent antique bronze golden alchemy furnace in the CENTER, the ENTIRE furnace visible from the ornamented lid to its three legs and small glowing flame beneath. Furnace occupies ONLY the middle 38 percent of image width and 78 percent height, leave ample space above lid and below feet. Ancient Taoist temple interior, side shelves with herbs, delicate teal smoke, morning mountains through open sides, dark teal navy framing edges and warm golden light around the vessel. Rich hand-painted semi-realistic high quality game illustration, fine metal engravings, yin yang emblem. Full composition, not a closeup, do not crop furnace. No text, no UI, no characters, no borders. Keep left and right sides relatively dark for separate live UI labels.

## 验证

- Creator 3.8.8 类型检查通过。
- 全量招募/弟子/炼丹/探索/战斗/培养/存档回归通过。
- `tools/check-painted.mjs` 检查高清素材、十角色、目标选择与实际行动、主按钮/底部安全区，输出 750×1334、375×600（胶囊）、390×844 的各页截图。
- 截图：`docs/screenshots/painted_{alchemy,exploration,dungeon,battle}_{full,short,long}.png`。
- Cocos 编辑器、微信模拟器和真机尚未验证；特别需要检查分包加载、PNG 纹理内存、裁切 Mask 和字形。

主要布局在 `assets/scripts/ui/PaintedGameplay.ts`，两端加载分别在 GameApp.ts 和 preview/main.ts。不把新场景图加入首页背景，旧首页和弟子详情样式保留。
