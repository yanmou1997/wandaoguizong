# 阶段 1 美术资源

制作方式：内置 `image_gen.imagegen`，未使用 API/CLI 回退。参考图用于研究风格，没有整张用作背景。资源为阶段 1 原创生成素材，后续可按 README 替换。

场景：`assets/resources/home/backgrounds/sect.png`，1024×1024，749,135 字节。角色：`assets/resources/home/character/guide.png`，600px 高，118,964 字节，透明背景。仅做尺寸与 PNG 编码压缩，原始生成文件保留在工具输出目录。

## 最终场景提示词

```text
Use case: stylized-concept. Original premium Chinese xianxia mobile game environment BACKGROUND ONLY, square 1024x1024. Absolutely NO UI NO text NO labels NO border. Semi-realistic intricately painted game art with cyan teal jade white cloud sea and antique gold. Compact composition for a game map: grand main Chinese temple fully visible centered in UPPER QUARTER of image, top roof fully visible with clear sky margin; secondary disciple pavilion on left at 43% height and alchemy temple with a subtle turquoise orb on right at 43%; circular exploration stone dais and gate lower left at 68%, trial peak dark stone with small blue violet portal lower right at 70%. Bridges join floating islands, tall waterfalls under each island, pines and tiny white cranes, layered distant mountains. Bottom quarter clouds and lush pine foreground, all four island buildings within central 80% width. Clear rich finely detailed Chinese fantasy game illustration, luminous morning, refined painterly material depth. This is actual environment asset for live UI overlays, not a game screenshot.
```

## 角色提示词

```text
Use case: stylized-concept. Game character asset on transparent background, full body young adult male Chinese immortal chief disciple, elegant white and pale teal layered hanfu with subtle gold embroidery, long flowing black hair half tied jade crown, friendly calm handsome face, holding a folded bamboo scroll, painterly semi realistic Chinese xianxia mobile game illustration, detailed cloth, three-quarter view, entire figure and robe hem visible, no text no border no scenery, transparent background. Portrait aspect ratio.
```

图标为 HomeView.ts 中原创程序折线，云层程序绘制，背景与角色独立于 UI。初版纵长场景在短屏取景中不合适，最终使用紧凑构图。
