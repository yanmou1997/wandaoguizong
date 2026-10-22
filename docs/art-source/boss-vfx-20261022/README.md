# 副本 BOSS 技能素材（2026-10-22）

使用内置 imagegen 逐张生成，要求：**透明背景与真实 alpha、仙侠俯视战斗用绘制精度、100px 下仍可辨认、没有场景或文字或 UI、不能是纯色范围块**。微信包体优化后，最终游戏素材缩至最长边 384px，保留透明通道与实体彩绘轮廓，放入 `assets/gameplay-art/sprites/`。高分辨率原图保留在 Codex 的 generated_images 目录。

| 素材 | 最终提示词的主体描述 |
| --- | --- |
| `vfx-tiger-claw.png` | 玄风魔虎三道交错爪刃，青蓝山风、碎岩和迅猛扑击尾迹，横向攻击。 |
| `vfx-tiger-roar.png` | 山君怒啸的多层风浪月牙，卷起碎石、叶片与苍青色妖风，向前扩散。 |
| `vfx-dragon-flame.png` | 赤霄玄龙横向喷出的金红龙焰，熔石火舌、飞溅鳞火和尖锐焰锋。 |
| `vfx-dragon-orb.png` | 赤霄玄龙吞天炼珠，盘旋龙鳞裹住高亮熔火核心，周围有裂焰和熔岩碎片。 |
| `vfx-bone-spikes.png` | 骨刺从开裂火山岩中猛烈刺出，碎石、黑灰、熔火火星，真实伤害实体。 |
| `vfx-bone-lantern.png` | 囚禁骷髅鬼火的玄铁灯笼、甩出的黑链与三道游魂。 |
| `vfx-lava-fissure.png` | 横向蜿蜒的熔岩裂口、破碎黑石、岩浆及火焰，可沿危险区域重复排列。 |
| `vfx-ancient-lightning.png` | 紫白古阵落雷，落地点有碎裂符石、金紫铭文和尖锐的雷枝。 |
| `vfx-ancient-curse.png` | 残破的古代咒符、紫黑墨雾、幽魂爪影与金色封印碎片。 |
| `vfx-ancient-array.png` | 破碎青铜星盘、金色铭文、紫色星核和旋转晶片。 |
| `vfx-thunder-strike.png` | 蓝白雷柱击碎潮湿石面，电枝、水花及蓝晶碎片。 |
| `vfx-thunder-vortex.png` | 乌云、海浪、闪电构成的旋涡，中心暗眼和弯曲水臂。 |
| `vfx-thunder-wave.png` | 横向推进的雷潮月牙，层叠浪峰、泡沫、水滴和贯穿浪面的电光。 |
| `vfx-celestial-sword.png` | 玉白金色天君巨剑斜劈，实体彩绘剑身、剑影、飘带与命中火星。 |
| `vfx-celestial-wheel.png` | 青玉古铜天轮刃，刻纹月牙、刀尖、白绿色流光和破碎机关片。 |
| `vfx-void-corruption.png` | 黑红幽冥棘根、撕裂绸影、烟爪与赤色余烬从地缝爆发。 |

这些描述分别作为独立生成提示词，均追加了上述用途、风格、构图、透明背景与排除项。项目使用压缩后的独立 PNG，16 张共 857,204 字节。
