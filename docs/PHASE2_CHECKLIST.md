# 阶段 2：弟子招募与管理

用户在完成阶段 1 后明确授权继续阶段 2。依据 PHASES.md 的五项核心属性实施，未进入阶段 3。

## 已交付

- 首页招募令和弟子数量与实际状态同步；弟子殿、状态卡和 Tab 均进入真实名册。
- 招募确认展示消耗、余额、容量和概率；确认消耗 1 枚令，立即入册并展示结果，可直接进入详情。关闭确认不消耗，重复确认不重复扣费。
- 初始 3 名固定弟子，首席云衡默认锁定；初始 5 枚招募令，容量 30。每名弟子有永久递增 ID，姓名可以重名，ID 不会复用。
- 五行单灵根等概率；品质为凡品/良品/上品/极品，概率 55/30/12/3%。对应修行天赋范围 25–55 / 45–72 / 65–88 / 82–100；炼丹资质、气运各为 20–100；六项描述性特质等概率取一。均为原型默认值，无保底。
- 名册每页 4 人，五行筛选和空态；入门顺序、天赋、炼丹、气运、品质排序，同值以入门序号稳定排序。
- 详情展示全属性和特质；可锁定/解锁；遣散需确认，锁定和最后一名弟子有保护，取消不会改变数据。遣散无返还资源。
- 轻量本地保存版本 1：招募令、弟子、锁定与 nextId。保存失败不提交内存状态；损坏/未知版本原记录不覆盖，只读初始预览并提示异常。不是云存档或阶段 6 系统。
- 阶段 3–5 仍提示开发中。炼丹资质暂不触发炼丹逻辑，无培养、战斗、探索、商城或网络。
- 两种渲染器复用相同业务、视图和适配代码；用户追加样式参考后新增男女两款立绘底图与卷轴式弟子卡，详见 DISCIPLE_STYLE.md。
- 修复名册/详情页点击顶部角色头像无可见反馈的问题，改为显示台词 Toast；首页继续使用角色气泡。

## 检查结果

| 检查 | 结果 |
| --- | --- |
| Creator 3.8.8 官方类型 TypeScript 检查 | 通过 |
| 概率边界、固定种子 10,000 次样本、属性范围 | 通过 |
| 令不足/人数满不扣费、唯一 ID、筛选排序 | 通过 |
| 锁定/最后一人保护、取消/重复确认 | 通过 |
| 本地快照重载、损坏记录、未知版本、保存失败回滚 | 通过 |
| 浏览器真实点击：招募→结果→详情→名册 | 通过 |
| 浏览器真实点击：锁定、遣散取消/确认、筛选/排序/翻页 | 通过 |
| 刷新后令数/人数/遣散结果保存、首页同步 | 通过 |
| 阶段 3–5 提示、设置、角色气泡、图片加载失败回归 | 通过 |
| 750×1334、390×844、375×600、412×915 | 截图与按钮/文字边界检查通过 |
| 微信胶囊/底部手势区模拟 | 通过，共用 SafeAreaAdapter |
| Cocos 编辑器导入、引擎运行、微信构建、真机性能 | 未验证，本机无可启动的 Creator |

执行：Node 24.19.0、TypeScript 5.8.3、官方 creator-types 3.8.8、Playwright + 系统 Chrome。

```text
npm run typecheck   → tsc exit 0
npm test           → domain PASS + browser PASS
浏览器 pageerror    → 0
```

测试使用独立浏览器上下文，不清除或修改用户正在预览的本地数据。运行测试前保持 `npm run preview` 在 4173 端口运行。

## 截图

真实运行截图来自共享逻辑的 Canvas2D 浏览器预览，不冒充 Cocos 或微信真机截图：

- `docs/screenshots/phase2_home.png`
- `docs/screenshots/phase2_recruit.png`
- `docs/screenshots/phase2_recruit_result.png`
- `docs/screenshots/phase2_disciple_roster.png`
- `docs/screenshots/phase2_disciple_detail.png`
- `docs/screenshots/phase2_dismiss.png`
- `docs/screenshots/phase2_roster_{long,short,android}.png`
- `docs/screenshots/phase2_detail_{long,short,android}.png`

运行与构建方法见 README.md 和 BUILD_WECHAT.md。停止在阶段 2，等待后续授权。
