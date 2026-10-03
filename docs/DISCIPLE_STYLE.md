# 弟子卡片样式重做

参考：用户提供的 references/06_弟子卡片样式参考.png。参考图作为视觉目标，姓名、资质数值和业务仍来自当前弟子记录。

## 实现

- 详情页采用左立绘、右卷轴；竖姓名、宗门幡、印章、题诗、五行纹样、三色资质条与星级。
- 三张彩色印记分别展示真实特质、灵根、品质；没有添加截图里的虚构加成数值。
- 底部采用金、青玉、蓝玉渐变六角按钮，接入现有“名册 / 锁定 / 遣散”。
- 名册卡片有独立裁切立绘、竖名牌和三色属性条。
- 两款男/女示意立绘依入门序号奇偶稳定选择，不改变本地存档或姓名。所有文字、按钮、进度条、星级均为可更新 UI。
- PNG 为 900×1350，female.png 769,760 字节，male.png 856,088 字节。素材在 assets/resources/disciple/，无需访问生成工具目录。
- Cocos 使用原生 SpriteFrame 裁切、Graphics 与 Label；浏览器使用同一布局定义，已验证。Cocos 编辑器与微信真机仍待有环境后验证。

## 检查与截图

TypeScript、业务与浏览器回归均通过；额外运行 node tools/check-disciple-style.mjs，检查男女两款、标准屏/短屏/长屏、真实数值、隐藏顶部按钮移除与卷轴边界。

- docs/screenshots/disciple_style_female_standard.png
- docs/screenshots/disciple_style_male_standard.png
- docs/screenshots/disciple_style_roster_standard.png
- docs/screenshots/disciple_style_{female,male,roster}_{short,long}.png

直接预览：http://127.0.0.1:4173/?disciple=d2 。若该 ID 已遣散，显示现有首位弟子；不修改任何记录。

## 素材生成提示

使用内置 image_gen.imagegen，以用户图片为风格参考生成，不使用 API/CLI 回退；生成后只做尺寸与 PNG 编码优化。

### 女弟子

Use case: stylized-concept. Create a portrait 1024x1536 background illustration asset for an interactive Chinese xianxia character detail screen. Use attached image as close visual style and composition reference, but REMOVE ALL UI, lettering, text, stat panels, icons, buttons, name banners. Paint ONLY artwork. A beautiful adult female immortal disciple, long flowing charcoal hair with white plum blossoms and intricate jade hair ornaments, refined gentle face looking toward viewer over shoulder, elegant ivory and very pale ice blue silk hanfu with delicate muted gold embroidery. Huge three-quarter figure on LEFT HALF, head centered at x=28% y=17%, torso at x=25% y=45%, skirt flows to bottom, hair blows toward left, blossom branch in lower left. Face beautifully detailed, close and readable. Background airy misty celadon mountains and distant Chinese pagodas, pale rice paper ivory. RIGHT HALF should be mostly quiet light mist and distant mountains, for overlaying LIVE UI later. High-end hand painted Chinese fantasy illustration, luminous soft light, exact reference aesthetic, desaturated blue silver white gold, NO typography NO panels NO frames anywhere.

### 男弟子

Use case: stylized-concept. Create a portrait 1024x1536 illustration background for a Chinese xianxia character detail screen. Match the attached reference's painterly sophistication, airy colors and left-character composition. Art ONLY with absolutely NO TEXT, lettering, UI panels, frames, buttons, seals or icons. Depict a handsome adult MALE immortal disciple, elegant long black half-tied hair with jade crown, gentle refined face, flowing ivory and pale ice blue embroidered hanfu with fine muted gold trim. Three quarter body LARGE on LEFT HALF, head centered x=28% y=17%, body at x=25% y=45%, robe falls to bottom, looking back slightly toward viewer, one hand holding a bamboo scroll, windswept hair and sleeves. Misty pale celadon mountains and distant Chinese pagodas behind, white blossoms foreground bottom left. RIGHT HALF remains mostly quiet pale ivory mist and distant mountains for live interface overlay. Exquisite semi-realistic Chinese fantasy character art, beautiful face and silk details, luminous soft daylight, desaturated ivory silver blue gold. NOT a card screenshot, no interface elements.

