# Plan — 2026-10-08-004 P2 UX 基础（Session 03）

> 验收契约。命名空间：裸 R# = 本包验收；FR-R# = 定稿§7 风险；T 编号 = 定稿 §4 P2 任务。
> 前序审核（阶段 0，独立 Agent 四维实测）：Session 02-b **PASS 附条件**——产品代码零 🔴（交付物逐项 file:line 成立，静态清点 13 spec 恰 76 例）；🟡×7 治理载体债于本棒阶段 0 先债后新处置（见 R1）。
> 计划审核（阶段 2，独立 Agent 两轮）：首轮 NEEDS REVISION（必改 R1/R2：schemastery 依赖面 + host.spec 改写；建议 a-g 全吸收）→ 复审 **APPROVED**（2026-10-08）。
> 2.5 用户批准：2026-10-08（批准即授权执行期自主）。三点默认决策随批：①02-b 用户冒烟 4 项未提供结果→合并本棒收尾用户冒烟清单（R4 偏差先例口径）；②T22 三命令全注册（translate/viewport 接线前 resolve 返 `{status:'pass'}`）；③T23 host Config 落定稿 §1 X2-D2 冻结默认值字段 + enabled 开关行。
> 更正（2026-10-08 阶段 0 坐实）：前序审核 🟡7 中"plan-003 缺失"为误报——文件实在（80f9c2e 提交，HEAD 树内），系 IPFS 挂载卷单次 ls 可见性抖动；不回填、不改动 plan-003。

## 目标

M-P2 UX 基础：Cmd+T 地址栏聚焦三路径 / 右键菜单基础设施+动态文案框架 / 快捷键框架+官方全量盘点冲突矩阵（ADR-0007 三命令复核）/ 设置 section 骨架 / i18n 语言切换运行时验收+死键清理 / 样式 parity 横切规程。

## 阶段 0 处置（先债后新；R1 验收面）

1. `git status` 实测（工作树 clean，HEAD=6d0954c——补审核沙箱限制项）+ body.spec.tsx 单文件抽样冒烟（全量留阶段 4）。
2. roadmap 02-b 行 ⏳→✅；STATUS 台账加 Session 03 行 🚧 + 当前位置块刷新；新建 progress-P2.md（🟢 债务 L-1/L-3/L-4/L-7 迁移）。
3. progress-P1.md 验收表复位：02-a 的 R1-R5 行归位其表头（52-60 行现错挂 02-b 表头）；补 02-b plan-003 的 R1-R5 行（证据用阶段 0 审核实测数字）。
4. evidence/T14-T16.md 勘正 75→76 + 补 T14d alpha.6 装版段；docs/testing.md browser-body (7)→(8)。
5. Session 03 记录登记勘误：02-b 真收官 commit=6d0954c（记录声称 44416ba）；"7 commits 80f9c2e..44416ba"实为 80f9c2e^..6d0954c；"17 commits"计数失真。🟡7 更正登记（plan-003 实在，误报）。
6. dont-do 新增三条：收官三件套（roadmap 行+STATUS 台账+位置块）必须同一提交原子写；提交信息不得声称未落盘动作（6d0954c 根因）；IPFS 挂载卷文件存在性核验用 `git ls-tree HEAD`（单次 ls 会假阴性，🟡7 教训）。顺手修 .session-start 速查陈旧项（tsdown→esbuild 自建管线、当前阶段 P0→P2）。

## 任务分解（WBS；TDD 逐一，顺序 T20→T21→T22→T23→T24→T25）

| 任务 | 内容 | 验收要点 | 前置 |
|---|---|---|---|
| T20 | 地址栏聚焦（绿地，官方无先例）：空白新建（initialUrl 为空）→ mount 时 address input `ref.focus()+select()`；带 url 不夺焦。实现=BrowserPlusBody input 加 ref + useLayoutEffect。三路径（browserPlus.new 直注 / 降级态官方 browser.new kind 派发 / definition.ts 引导入口）都产空白 tab，规则天然全覆盖 | R2 | 阶段 0 |
| T21 | 右键菜单基础设施+动态文案框架：electron/frame.ts 绑 webview `'context-menu'`（最小类型 {params:{x,y}}）→ `guestToHost(x,y,rect)` 纯函数（guest 坐标+rect 左上；zoom=1 假设记入手册核对项）→ controller 订阅式 contextMenu 通道 → Body 渲染 ui-primitives `Menu`（portal+getAnchorRect 合成 DOMRect；Escape/外点/焦点归还原语自带）。条目=后退/前进/重载/外部打开（disabled 同工具栏条件；外部打开自 Body:102-104 提为共享 helper）。动态文案框架=`buildContextMenuItems({t, frame, actions})`→MenuEntry[]，label 全走 t(key,params)（T35 两态预留）。新 bp- 类名入 styles.ts | R3 | T20 |
| T22 | 快捷键框架+官方盘点：前置交付物 evidence/T22-shortcuts-inventory.md（官方全量命令/默认键含 fixed 占键 + 冲突矩阵：我方三命令 × 官方占用 × linux 保留表逐格；web runtime 分格说明——官方 browser.new web=primary+alt+T 与我方 desktop 默认互不冲突；primary+alt+T/M desktop 空闲安全）。框架=`registerBrowserPlusShortcuts(ctx)` 三命令逐个独立 try/catch；browserPlus.new 迁入；translate.toggle（primary+alt+KeyT）/viewport.mode（primary+alt+KeyM）新注册，resolve 返 `{status:'pass'}`（P3/P4 接线）。**L-4 清偿**：catch 收窄到四类已知错误（'Conflicting shortcut defaults'/'Reserved shortcut default'/'Duplicate shortcut command'/'Unsupported Web shortcut'），其余 rethrow。三命令 label keys 入 locales.ts | R4 | T21 |
| T23 | 设置 section 骨架：host 半 `apply(ctx)`+`Config`（schemastery 字段级 `.default().volatile()`；translate 四字段=定稿 §1 X2-D2 冻结值：enabled=true/autoTranslateOnLoad=false/mode='fulltext'/targetLanguage='auto'；P3 T34 复用）。client 半 slots.register settings.section（id 'browser-plus'、order 17、label:()=>t('settings.nav')）+行：关于（静态）/translate.enabled 开关（configForms.get('dsh-browser-plus')→set）/重置（unset-all）；configForms 惰性 ctx.inject+whileServed 门控（官方 session-log 范式）。依赖：devDeps +@deepseek-ai/dsh-client-ui-settings@0.2.0-rc.2（type-only 擦除）+@deepseek-ai/schemastery（3.18.4 线，npm 查证钉版）；**schemastery 另入 dependencies**（host 半 tsc 直出不 bundle、profile node_modules require 需可解析；生态先例 dsh-websearch；ADR-009 附注）。样式按 PreferenceRow 模式（14/22+12/18、36px 控件、0.5px 分隔线、16px 0 padding、仅 --dsw-alias-* token） | R5 | T22 |
| T24 | i18n：清 4 死键（body.placeholder/title.placeholder/loading/address.unknown，zh+en 同删）；`defaultTargetLanguage(activeLocale)` 纯函数（zh→zh-CN，en→en，其余→en）+单测（P3 消费）；文案 gate scripts/gate-i18n.mjs 挂 lint.mjs 尾（四命令面不变）：①src 无 CJK 字面量（locales.ts 外）②t() 字面量 key⊆locales keys（提取器覆盖三元双字面量与模板串动态前缀，动态前缀白名单）③死键检测。gate 负向用例先证红。运行时语言切换验收=用户冒烟（zh↔en 全 UI 即时生效免重启+截图） | R6 | T23 |
| T25 | 样式 parity 基线（横切）：evidence/T25-style-parity.md=token 复用清单（--dsw-alias-* browser 15+settings 10 全集；尺寸表：工具钮 28×28/工具栏 38px/16px 图标 stroke1/14-22 与 12-18 字号/36px 控件/0.5px 分隔线/radius sm8-md12）+"新增 UI 必须过对照截图"验收规程（固化入 testing.md）+追认记录（T14〔02-b 冒烟①复验〕/T21/T23 对照项入用户冒烟清单）。styles.spec 扩展 token 白名单断言。对照截图=用户侧执行（R4 偏差同口径：toggle bundle 恢复官方行取对照侧） | R7 | T24 |

## 验收条目（R1-R7）

- **R1** 阶段 0 处置六项全落地（commit 留痕）；抽样冒烟 body.spec 单文件通过数记录；🟡7 更正登记。
- **R2** T20 spec（先证红）：空白 tab mount→focus+select 被调；带 url→不调。用户冒烟：Cmd+T 空白窗口聚焦+全选（对照官方缺口）。
- **R3** T21 spec：guestToHost 纯函数 + frame 'context-menu' 绑定与转发 + buildContextMenuItems（含动态参数注入/禁用条件）+ Body 菜单渲染与 onSelect；styles.spec 自动覆盖新类名。用户冒烟：页面右键菜单位置/条目行为/Escape/外点。
- **R4** T22：注册零抛错（正常态三命令注册成功断言）；注册参数逐字段断言（id/defaults 三平台/regions）；收窄 catch（未知错误 rethrow 证红）；降级不抛。交付冲突矩阵文档。用户冒烟：Cmd+/ 面板三命令可见可改可持久化（重启保留）+官方重启用降级演练。
- **R5** T23 spec：section 注册参数断言 + whileServed 门控（假 configForms）+ 行渲染/set/unset（vi.mock 范式）+ host.spec 改写（apply 接收 ctx、四字段默认值逐项=冻结值，先证红）+ manifest.spec 增依赖面断言（dependencies 含 schemastery、devDependencies 含 ui-settings）。用户冒烟：设置页新 section（齿轮回落可接受）+ enabled 改动→profile cordis.patch.yml diff 证据。
- **R6** T24：4 死键清除（zh+en）；defaultTargetLanguage 单测；gate:i18n 三检全绿 + 负向用例证红。用户冒烟：zh↔en 全 UI（工具栏 aria/失败条/恢复卡/右键菜单/设置 section/快捷键 label）即时生效免重启+截图对比。
- **R7** T25：token 清单+规程落 evidence 并固化 testing.md；styles.spec token 白名单断言绿；追认三项入用户冒烟清单。

## 验证矩阵

| 验证面 | 触发 | 责任阶段 | 采信规则 |
|---|---|---|---|
| 单测逐任务红→绿 | 任务绿证 | 3 | 各 1 次（pre-fix 失败摘要入 session 记录） |
| 抽样冒烟 body.spec 单文件 | 阶段 0 | 0 | 增量采信（全量禁跑） |
| 全量 vitest + typecheck/lint/build/gate（含新 gate:i18n） | 汇总 | 4 | 唯一全量点，≤1 次，命令原文+实测数字（clean-archive 复现口径） |
| 用户冒烟清单（02-b 4 项 + T20-T25 交互/截图/对照） | 收尾 | 5→用户 | 逐条勾选留证（终端无录屏权限先例） |

## 债务归属映射

L-1→P5/T54、L-3→T40、**L-4→本棒 T22 清偿**、L-7→P5/T54 沿用在册；🟡×7 于 R1 处置；无新增预登记债务；无新 ADR（T20/T21 局部实现决策入 evidence；T22/T23 由 ADR-007/009 承载+附注）。

## 高危命令预告（2.5 已批）

①退/起桌面应用 + `dsh plugin --profile desktop add <tarball>`（alpha.7+ 装版，E-1 纪律每轮 bump；先例已批）；②依赖新增：devDeps +2（ui-settings type-only、schemastery），schemastery 另入 dependencies（host 运行时依赖——新增，非删除/大版本变更）；③治理产物写入（roadmap/STATUS/progress/session 记录/dont-do/.session-start）无删除。无 reset --hard/clean/force/publish/仓库外写入。

## 风险

T21 坐标 guest 语义（Electron dts 未明说，社区共识 guest 坐标）：失败模式=菜单位置偏移非崩溃，zoom=1 假设记入手册核对项+用户冒烟兜底；configForms 惰性注入依赖 desktop renderer served（已实证官方 account 包同模式）；文案 gate 提取器覆盖面以现存两形态为界（新形态出现时扩展白名单）。
