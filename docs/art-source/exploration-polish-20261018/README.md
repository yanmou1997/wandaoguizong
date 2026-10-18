# 探索界面生产图集

生成方式：内置 image_gen，生成时要求真实透明背景。打包仅作矩形裁切、等比缩放和 PNG 编码，不做程序抠图、颜色键或背景替换。

最终文件：
- `assets/gameplay-art/world/exploration-ornaments.png`：1254 × 1254，8 个组件，裁切定义位于 `assets/scripts/ui/ExplorationOrnaments.ts`。
- `assets/gameplay-art/world/exploration-artifacts.png`：1536 × 1024，3 列 × 2 行，每格 512 × 512，与 `ArtifactData.ARTIFACTS` 顺序相同。
- 两张图集均附 Cocos texture metadata，启用 alpha、线性过滤、clamp-to-edge。

`source/` 保存真实 RGBA 生成文件，`*-packed-review.png` 是便于观察边缘的浅色底预览，不能用作运行时纹理。`pack.cjs` 可重新打包；`atlas-validation.json` 记录实际尺寸、字节数及 alpha 统计。

最终检查：8 个组件按独立矩形裁切，选中路线牌不含邻近卷轴碎片；玉牌下方原有流苏已通过 image_gen 移除，裁切保留完整金框。6 件法宝逐格等比缩放并居中，使用原始生成 alpha，预留 16 像素内边距。

基础素材为本轮前序生成的青玉、暖金和米白绢帛 UI 组件，以及 6 件法宝的高清图集。恢复来源：`01a14ea0-af79-7322-9eb2-40bbd9cfeae4/exec-de54cc79-75ea-4313-97b4-603a79dd96c3.png` 和 `exec-1b3034f0-32b7-4a30-b6ef-73cf0ab31a26.png`。

本次定向编辑提示：

1. `Use case: precise-object-edit. This is a production transparent sprite atlas, preserve exact canvas dimensions 1254x1254 and the exact positions, scale, colors, art, blank centers and alpha edges of all eight UI sprites. Make only this tiny correction: on the round cream-and-jade pendant in the upper right at x about 1028 y420, REMOVE the dangling bead and long green tassel beneath its frame (the tassel occupies x1000–1110,y547–661). End this pendant cleanly at its gold lower frame around y546. That freed space must be fully transparent, so that the dark jade rectangular route card below it has a separate rectangular crop. Preserve the jade route card's own top gold chain and crest at x885,y570–666 exactly. Do not remove the bottom pendant from the jade route card. Preserve the button tassels, scroll tassels, card tassels, cloud, altar and all other pixels. No added background, no checkerboard, no text, no new shadow or new glow. Actual alpha transparency.`

2. `Use case: precise-object-edit. Asset type: transparent game UI route plaque, production sprite. EDIT this image only: remove the two accidental fragments intruding at the upper left canvas edge (the partial unrelated gold scroll knob near x55,y5 and the tiny detached green tassel near x150,y3). Retain the entire central jade plaque EXACTLY, including its tiny central gold top chain, crown, jade diamond, gold filigree, cream cloud line decorations, blank deep dark jade face, two side green tassels, bottom gem and pendant. Exact same overall proportions, shape, lighting, colors and blank face. Center the isolated whole plaque on a genuinely fully transparent background with a small even transparent margin. No other object, no background, no checkerboard, no text, no UI mockup. Only one complete isolated jade plaque in output.`

对应生成输出：`01a14f16-b1f0-75d3-91e3-c9a6344252ca/exec-38901096-33cc-4460-846d-9781dc159b25.png`、`exec-1c563e5c-84bb-40fb-bac9-c311ed4ad698.png`。均已复制到当前项目，无运行时外部路径依赖。
