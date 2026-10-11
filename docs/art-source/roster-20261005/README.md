# 弟子名册正式美术 · 2026-10-05

本次素材使用内置 image_gen 工具生成，依据用户提供的弟子名册原型和三枚属性徽章参考图。页面由独立背景、人物、透明卡框、控件及动态文字组成。参考截图未作为运行时页面背景。

## 最终文件

| 用途 | 运行时文件 |
| --- | --- |
| 天赋：打坐修士与灵焰 | assets/gameplay-art/home/ui/roster/talent.png |
| 炼丹：金玉丹炉与灵珠 | assets/gameplay-art/home/ui/roster/alchemy.png |
| 气运：仙鹤与天体 | assets/gameplay-art/home/ui/roster/fortune.png |
| 雕花卡框 | assets/gameplay-art/home/ui/roster/card-frame.png |
| 仙鹤招募按钮 | assets/gameplay-art/home/ui/roster/recruit.png |
| 弟子名册标题牌 | assets/gameplay-art/home/ui/roster/header.png |
| 青玉控件 | assets/gameplay-art/home/ui/roster/jade-control.png |
| 宣纸控件备用素材 | assets/gameplay-art/home/ui/roster/paper-control.png |

本目录保留生成原图；card-frame-final.png 是最终采用的卡框。运行时 PNG 为按显示尺寸导出的透明图片，保留 alpha。所有姓名、属性值、职业、境界、状态、按钮文案由代码绘制。

## 最终提示词

三枚属性徽章使用以下共同提示词，加上各自 Subject：

> Use case: stylized-concept. Production-ready isolated transparent PNG UI asset for a Chinese xianxia mobile game. Reference image shows the exact art direction: dark deep jade enamel, intricate luminous antique gold filigree, small turquoise gems, painterly premium fantasy game illustration. TRUE transparent background outside the object. No text, no letters, no caption, no label plaque, no watermark. One centered object filling 90% of a square canvas, all edges fully visible. Strong readable silhouette at 70px display size.

- talent: Subject: the LEFT talent emblem from reference: gold meditating cultivator silhouette seated on luminous clouds within an oval jade medallion, golden spiritual flame above the head, concentric celestial orbit lines, carved gold rim and turquoise crown. No long tassel.
- alchemy: Subject: the CENTER alchemy emblem from reference: richly sculpted gold and jade Chinese ritual incense cauldron with yin-yang on its belly, glowing golden pearl and curling pale vapor above, inside an oval dark jade medallion with ornate gold rim and turquoise crown. No long tassel.
- fortune: Subject: the RIGHT fortune emblem from reference: graceful white-gold crane wrapping around a glowing golden celestial orb, cloud wisps, sparkling stars, inside an oval dark jade medallion with ornate gold rim and turquoise crown. No long tassel.

最终卡框（以本目录 card-frame.png 初稿为编辑输入）：

> Edit this transparent game UI card frame into a compact production border. Preserve its gold/jade/ivory plum blossom style and exact left 35% divider. CRITICAL GEOMETRY: main top horizontal gold border must be at 3% canvas height; bottom border at 97% canvas height. Left/right border at 2%/98% width. All corner blossoms and gold curls grow INWARD into the opening; no big transparent margin above or below horizontal lines. Make top and bottom bands thin, no large central gold crown: only a tiny diamond. Left tassel and edge flowers modest, reduce embellishment thickness by 35%. All the interior of both compartments remains TRUE TRANSPARENT, absolutely no black/white fill or checkerboard. No text, portraits, numbers, icons, paper or background. Wide 3:1 canvas completely filled by frame. Keep the full frame edges visible, no cropped ornament. Export transparent PNG.

招募按钮：

> Generate one production transparent PNG UI button asset matching the reference's bottom-right recruit button. Horizontal wide aspect 3.5:1 with a dark warm gold brown enamel inset, very elaborate luminous gold filigree rim, curling vine ornaments, tiny pale plum blossoms, a beautiful white and gold crane spreading one wing along the LEFT edge. Keep central/right 68% of the brown button EMPTY and uncluttered for runtime text. No text or letters anywhere. True transparent background outside the button silhouette. Compact outer padding 2%; entire button and crane fully visible. Premium Chinese xianxia game handpainted UI. Not a screen mockup.

标题牌：

> Generate one production transparent PNG UI title plaque matching top-left header of the reference. Horizontal wide aspect 3.5:1; deep dark jade enamel background with softly cloud-textured teal surface, asymmetrical gold filigree vine outer rim, ivory plum blossom clusters at top left and upper right, tiny gold hanging motifs. A single elegant gold angular back-chevron ornament at the far LEFT within an outlined ornamental round seal. The center/right 75% must stay EMPTY dark jade to place live brush title text later. No text, no letters, no whole page, no scenery. True transparent background outside the entire plaque. Premium Chinese xianxia game painted production UI, fills canvas with narrow 2% margin.

控件共同提示词：

> Use case: stylized-concept. Generate ONE isolated production game UI button background for a Chinese xianxia roster. Wide horizontal aspect 3:1, [DESCRIPTION]. Keep the center 75% completely empty for runtime text. No words, no symbols, no labels, no numbers, no watermark, no scenery outside button. True transparent background outside the silhouette. Straight-on, fills 96% of canvas with tight margin, all edges visible. Polished painterly luxurious gold and jade style matching supplied roster reference. Need reusable blank UI component, not a complete page.

- jade-control DESCRIPTION: deep emerald jade enamel face with subtle smoky teal clouds and finely carved gold filigree outer rim, pointed curled edges, tiny turquoise jewels at left and right
- paper-control DESCRIPTION: ivory antique parchment face with subtle pale mountain mist and delicate double antique gold frame, rounded lobed corners, gold leaf flourishes at left and right

## 字体与检查

标题及姓名使用原有 Ma Shan Zheng 书法字体。正文内嵌 QingyunRosterText 项目子集，来源为 [LXGW WenKai Lite](https://github.com/lxgw/LxgwWenKai-Lite)，保留 OFL 许可于 docs/licenses/OFL-LXGWWenKaiLite.txt。子集使用项目独立字体名，避免依赖手机系统楷体。字体重建脚本为 tools/subset-ui-font.py 与 tools/subset-roster-font.py。

运行截图位于 docs/screenshots/roster-20261005/，覆盖 750×1200、750×1334、750×1624。自动检查覆盖卡片内容边界、筛选和分页、动态数据、底栏位置、字体及图片加载。截图来自共享渲染模型的浏览器预览；微信构建和真机预览码另见 BUILD_WECHAT.md。
