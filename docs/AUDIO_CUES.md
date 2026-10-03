# 游戏音效配置

音效位于 `assets/gameplay-art/home/audio/`，由 `node tools/generate-sfx.mjs` 生成。全部为原创程序合成的 12 kHz 单声道 PCM WAV。重新运行脚本会覆盖音频数据，并保留已有的 Cocos `.meta` UUID。

| 板块 | 音效 | 触发 |
| --- | --- | --- |
| 宗门导航 | `nav-home`、`nav-disciple`、`nav-alchemy`、`nav-exploration`、`nav-dungeon` | 进入对应页面 |
| 弟子 | `disciple-select`、`disciple-train`、`disciple-breakthrough`、`disciple-dismiss` | 选择、修炼、突破、遣散 |
| 招募 | `reveal-common`、`reveal-gold`、`reveal-red` | 招募揭示，按稀有度播放 |
| 炼丹 | `alchemy-select`、`alchemy-start`、`alchemy-ready`、`alchemy-claim`、`alchemy-fail` | 选方/数量、开炉、完炉、领取、整炉失败 |
| 探索 | `explore-start`、`explore-event`、`explore-return` | 派遣、见闻节点、归来领奖 |
| 副本 | `dungeon-enter`、`dungeon-victory`、`dungeon-defeat` | 入场与结算 |
| 战斗 | `combat-sword`、`combat-scholar`、`combat-beast`、`combat-warning` | 三道途攻击与危险预警 |
| 通用 | `chime` | 轻点击与缺省反馈 |

`GameApp` 遵守游戏中的“音效”开关与切后台静音。原有 `mountain.wav` 继续作为背景音乐。
