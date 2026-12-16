# T25 证据 — 样式 parity 基线（横切规程）

## token 复用清单（新增 UI 只许用本清单 + radius/font 刻度；styles.spec 白名单断言在位）

### --dsw-alias-* 全集（官方 browser 面 15 + settings 面 10，两源并集去重）

| 面 | token |
|---|---|
| browser（Browser.module.css） | bg-base、bg-layer-1、bg-layer-2、border-l2、border-l3、interactive-bg-hover、label-primary、label-secondary、label-tertiary、label-quaternary、scrollbar-bg-l2、scrollbar-hover-l2、state-business-primary、state-error-primary、state-warn-primary |
| settings（ui-settings 系 css） | bg-layer-2、bg-mask-1、bg-module-platform、border-l2、border-l4（settings-card-stroke）、brand-primary-new-colorprimary-new-color、interactive-bg-hover、label-primary、label-secondary、scrollbar-bg-l2、scrollbar-hover-l2、state-error-primary、settings-card-fill（bg-layer-2 别名） |
| 本棒新增消费 | T21 菜单=Menu 原语自带样式（零新增类名）；T23 设置行=setting/settingTitle/settingDesc/settingControl（label-primary/secondary + border-l2，全在清单内）；R7 保存反馈=bp-saveSaved/bp-saveFailed（**state-success-primary 新入 spec 白名单**——本仓官方 browser/settings 两源 css 均未引用，依据=dsh-websearch 生产设置面 feedbackColor 同 token〔section-styles.ts:99〕；state-error-primary 清单内复用） |

### 尺寸刻度表（对照官方逐项）

| 项 | 值 | 本棒消费点 |
|---|---|---|
| 工具钮 | 28×28（radius sm=8px） | bp-tool（T14 已落） |
| 工具栏 | 38px 高（padding 5px 6px/gap 4px/border-l3 0.5px 底线） | bp-toolbar |
| 16px 图标 stroke1 | 官方 Icon 系 16px 线性图标（stroke 1） | 工具钮 Icon（原语自带）；外部打开 IconRightUp size=14 官方同参 |
| 字号 14/22 | 设置行标题 | bp-settingTitle |
| 字号 12/18 | 设置行描述/地址栏 | bp-settingDesc（--dsw-font-xxs-12 同值） |
| 36px 控件 | 设置行控件高（radius md=12px） | bp-settingControl（min-height 36px） |
| 0.5px 分隔线 | 设置行底线 border-l2 | bp-setting（hairline） |

## 对照截图验收规程（新增 UI 必过；固化入 docs/testing.md）

1. 触发面：任何新增/改动的可视 UI（类名新增或 cssText 规则变更）。
2. 官方侧取像：`<dsh-cli> plugin --profile desktop remove dsh-browser-plus`（或等效禁用我方 bundle 行）→ 官方浏览器/设置面截图 → 恢复装版。web 端不可比（官方行默认禁用，豁免）。
3. 并排对照：同一 UI 面（工具栏/恢复卡/设置行/菜单）官方 vs 我方各一帧并排，入 docs/evidence/ 对应任务节。
4. 偏差判定：token/尺寸表逐项核对（自动面=styles.spec 白名单+块数断言）；视觉主观面用户勾选；偏差登记 error-log 四段式。
5. 执行者：用户侧（终端无屏幕录制/截图权限——Session 01 已证，R4 偏差口径）。

## 追认记录

- **T14 工具栏/Title**：token 与 28 规则块逐字符保真已由 02-b R1 全量实证（阶段 4 复核）+ 用户冒烟①（样式视觉对照）——本棒随 Session 03 收尾清单复验一次（02-b 4 项未提供结果，按默认决策①合并本棒）。
- **T21 右键菜单**：官方无对应面（全仓零 context-menu 消费）——对照基线=MenuSurface/Menu 原语样式（原语自带，零自绘类名）；对照项改为「菜单卡视觉与官方 TabMenu/PreferenceRow 下拉一致」入用户冒烟。
- **T23 设置行**：对照官方 PreferenceRow/LanguageRow 模式（14/22+12/18、36px 控件、0.5px 分隔线、16px 0 padding）——token 白名单断言绿；并排截图入用户冒烟（官方侧=通用设置行）。
- **hotfix F3 偏离（2026-10-08）**：back/forward/external 三钮从官方原生 title 升级为样式化 Tooltip（与 reload 同款 500ms）——**有意偏离官方 parity**（官方仅原生 title；用户可见性要求优先，error-log E-5；Go 按钮 title 保留=官方同款）。

## styles.spec 扩展

token 白名单断言（本棒新增 describe）：cssText 中每个 `var(--dsw-*)` 引用必须 ∈ alias 清单或 radius/font 刻度家族——新增类名/规则越清单即红。

## R22-4 常量层与 rc.5 原语重校（2026-12-09 接管轮）

- **常量层**：`browserPlusMetrics`（src/client/view/styles.ts）单源持有上表与浮层/管理器全部共享像素值（38/28、400/110/170/34/24/80、120/260/34/8、32/180、16+20×depth）；cssText 以模板插值消费（styles.spec 钉 metrics↔cssText 对应）；menu.ts 的 clampFlyoutRect 估计与 BookmarkManager 缩进同源消费（menu.spec 钉「估计=sized(常量)」等价）。**重构视觉零变化**：模板化前后 cssText 逐字节比对一致（/tmp 双侧求值亲证，2026-12-09）。
- **rc.5 原语重校**（0.2.0-rc.2 → 0.2.2-rc.5，宿主仓 tags diff）：Input.module.css 零变更（管理器输入外壳稳定）；Button.module.css outline 面 border 改 transparent+inset box-shadow hairline（宿主内部渲染修正，宿主全域一致，插件侧无动作）；MenuSurface 变更=过渡动画面（MENU_TRANSITION_MS/phase）；Menu.module.css 排版面变更 236 行——由 Menu 原语自带样式吸收（插件零自绘菜单类名，T21 追认口径不变）。
- **R24 面板天花板（2026-12-16）**：`max-height:min(78%,560px)`（≈头+12 行+脚）——视口百分比之外加绝对像素上限，超 12 行内滚动，面板恒 460×560 对话框比例；+managerPanelMaxHeightPct/Px 入常量层。
- **R23 管理器比例精修（2026-12-09）**：用户截图取证（面板 400px/16 行≈1:1.6 修长、标题列挤压、下拉留白、逐行分隔线×边框=双网格噪点）→ body 460 / 面板 78% / 备注 96 / 下拉作用域 132 / 组间距 8px 成块替代逐行线——全部经 browserPlusMetrics 单源（styles.spec 钉「结构不变」断言：无逐行 border 规则）。
- **R22-3 悬停上限**：四处书签悬停 Tooltip 传 `maxWidth={320}`（仓内先例 Settings:44 同值；宿主面惯例 300–360）；R15 按字段分行约定不变。
