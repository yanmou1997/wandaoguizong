# 修行页重构美术记录

使用内置 imagegen 生成独立插画与装饰图集，未将用户原型截图作为运行背景。UI 标题、属性、库存、概率、按钮与触摸区域均由共享 Element 模型绘制。

## 运行资源

- `assets/gameplay-art/home/ui/cultivation/ornaments.jpg`：独立装饰图集，仅取金色按钮内部和圆形徽章区域；生成结果未正确包含透明通道，因此用真实 UI 裁切隔离组件，没有使用色块底图。
- `assets/gameplay-art/home/ui/cultivation/success-scene.jpg`：无文字无 UI 的成功场景插画。
- `assets/gameplay-art/home/ui/cultivation/ritual-scene.jpg`：无文字无 UI 的打坐破境场景插画。
- 三项资质使用 `ui/roster/talent`、`ui/roster/alchemy`、`ui/roster/fortune`，与图册一致。

新增场景以 JPEG 90 压缩保留原始尺寸，减少微信资源包体；生成原图仍保留在 Codex generated_images 目录。女性弟子保留原有女性插画。

## 最终提示词

### 装饰图集
Standalone 1536x1024 Chinese xianxia UI texture atlas: six isolated text-free ornate jade/gold buttons, ivory parchment, circular cultivation and breakthrough medallions, and jade name plaque. Fine gold cloud filigree, ivory and teal palette. Requested transparent background, but output was opaque; only component interiors are consumed through live renderer masks.

### 成功场景
Use case: stylized-concept. Create a high quality standalone Chinese xianxia game painted SCENE illustration, portrait 720x1280. NO interface, NO text, NO letters, NO panels, NO emblems, NO medallions, NO frame. This painting is the independent visual layer behind live game UI. Ethereal snowy ivory and pale blue mountain palaces floating in clouds, elaborate Chinese immortal temples and waterfalls, glorious warm golden sunbeams and fine swirling spiritual ribbons. A beautiful young adult Chinese male immortal, flowing long dark brown-black hair, ornate delicate gold crown, pale ivory white robes with luxurious gold floral embroidery and pale blue inner layers. Composition is exact: upper 20 percent has mostly pale sky and distant palaces, leave room for separate title. Character face is centered at x=50%, y=29%, looking upward toward upper right in serene triumph, three-quarter profile. His torso fills x=20%-80%, from y=33% to y=57%. Left arm stretched gracefully toward bottom left, hand at x=14%, y=48%. Flowing sleeves and hair extend left and right with golden energy ribbons. Bottom 40 percent is illuminated clouds and subtle blue mountains, no additional figures or objects. Golden concentric celestial magic rings BEHIND his head, NOT a hanging jewelry medallion, no blank circular UI object. Elegant fine detail realistic painted anime aesthetic, not cartoon, white and gold fabric, warm rim light, airy luminous clean palette. Entire image is a coherent painting with no UI or writing.

### 突破场景
Use case: stylized-concept. Standalone Chinese xianxia game painted scene illustration, portrait 720x1280. Absolutely NO interface, text, panels, labels, buttons, symbols that are letters, no calligraphy. A beautiful young adult Chinese male immortal with long flowing wavy dark hair, jeweled gold crown and white pale blue silk robes densely embroidered with fine gold branches, seated in meditation, eyes peacefully closed, hands cupped around a brilliant warm golden sphere at his chest. Composition: his face centered at x=50%, y=34%; crown top y=27%; shoulders spread from x=20% to x=80%, y=41%; luminous orb at x=50%, y=48%; his knees and flowing robes y=54%. Above the crown the upper 25% is open luminous pale blue sky, a strong vertical golden light shaft dead center from top edge to the character, with fine transparent horizontal concentric celestial circles floating around the shaft. All around are tall floating Chinese immortal mountain palaces, waterfalls, suspended islands at many scales, fine clouds, white birds, wispy gold ribbons and mystical paper talismans without writing. Upper center must remain clear of face, sky only until 27% height. Bottom 42% is layered luminous white clouds, faint gold energy and blue mountainous scenery, no additional figures. Rich elegant highly detailed semi-realistic Chinese fantasy painting, ivory, mist blue, jade and gilded highlights. No hanging UI medallions or objects. The illustration must be visually continuous full frame, no graphic UI or words.

## 验证

`tools/capture-cultivation.mjs` 生成 5 页截图并验证培养消耗、丹药库存、突破概率、成功后返回以及短长屏适配。

