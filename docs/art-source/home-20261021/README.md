# 首页顶部与招募按钮美术来源

生成方式：内置 `image_gen`。用户截图仅用作视觉参考；文字、数值与点击区域由游戏代码实时绘制。

最终素材：

- `assets/gameplay-art/home/ui/home-header-v3.png`：透明人物战力牌。
- `assets/gameplay-art/home/ui/recruit-plaque-v3.png`：透明青玉金边按钮底纹。

提示词（英文原文）：

1. `Use case: ui-mockup. Create a production game UI sprite inspired by ONLY the top-left player-information ornament in the attached reference screenshot. Output a single wide, horizontal transparent PNG asset, about 2.8:1 aspect ratio, isolated on true alpha transparency. On the left: a circular ornate teal-and-gold frame with a handsome original black-haired young Chinese xianxia cultivator portrait inside, painted semi-realistically. To the right: a compact upper ivory plaque left intentionally EMPTY for a short sect name, and below it a broad dark translucent teal battle-power banner with subtle warm orange magical energy and fine gold filigree. Leave a clean EMPTY central area in the lower banner for live orange numbers. Render polished original mobile game art with crisp readable edges at small size. No text, no letters, no digits, no watermark, no sky, no mountains, no background, no separate objects.`
2. `Use case: ui-mockup. Create a production mobile xianxia game button background sprite inspired by ONLY the large bottom 'manage disciples' button in the attached screenshot. A single isolated extra-wide horizontal ornate dark teal jade plaque with delicate embossed gold filigree, layered bevel, turquoise side jewels, fine ivory cloud scrolls curling along its lower corners, and a small matching ornamental emblem zone on its left for a disciples icon. Keep the broad middle and right portions DARK, CLEAN, UNDECORATED and completely EMPTY so the game can draw dynamic white Chinese title, small subtitle, and gold arrow separately. The whole object centered, flat front view, crisp detailed semi-realistic game art, approximately 3.6:1 aspect ratio, true transparent alpha background. No text, no characters, no symbols resembling letters, no watermark, no scenery, no surrounding UI.`
3. 透明背景修正：`Use case: background-extraction. This image is the exact game UI button to preserve. Remove ONLY the entire brown/black rectangular background and glow OUTSIDE the ornate teal-and-gold plaque, replacing it with true fully transparent pixels (alpha 0). Preserve the original plaque, all gold edging, side jewels and white cloud curls exactly. Do not change their colors, shape, scale, or design. Do not add any text.`

微信构建中的两张纹理按 `tools/optimize-wechat-textures.cjs` 压缩；源 PNG 保留原分辨率与透明通道。
