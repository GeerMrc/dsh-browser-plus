# Plan — 2026-10-08-002 P1-a 逻辑与载体层（Session 02-a）

> plan 是**验收契约**。命名空间：本包裸 R# = 验收条目；项目风险 FR-R#（定稿§7）。
> 阶段 2 审核记录：第一轮 NEEDS REVISION（A1-A4 阻塞 + A5-A10 重要 + A11-A15 次要，全部修订）→ 复审 **APPROVED**（2026-10-08，15 项处置逐条源码级核实；附 2 项落实提示已纳入：T9.5 的 vitest include/渲染选型、本文件与 roadmap/L-5 落盘〔本文件即履行〕）。
> 阶段 2.5 用户批准：2026-10-08（含两项官方事实纠偏确认〔见「事实纠偏声明」〕与 02-a/02-b 拆分确认）。
> 前序审核（阶段 0）：原 Agent 卡滞 96 分钟已停止，快速代位审核结论见 Session 02 记录（用户冒烟 6/6 已闭合 UI 终证）。

## 事实纠偏声明（对冻结计划 v1.0，经 DSH 源码证实 + 用户 2.5 确认）

1. 冻结计划 T10"七类拒绝"系误计：官方 `BrowserAddressFailure` 为 **5 值联合**（`url.ts:12`）；超 16KiB → `invalid`（:28）；`host:8080` 纯端口形经负向前瞻（:29）补 https 后**接受**。
2. 冻结计划 T11"导航状态机全迁移"在 Electron 路径不适配：官方 `BrowserNavigation` 仅 iframe 载体消费（`IframeImpl.ts:6`）；Electron 走 Chromium 原生历史 + 单条目 checkpoint（`BrowserPersistence.ts:41-44`）。本期改做 TabState+checkpoint+store 模型；BrowserNavigation 随 iframe 载体决策延后（L-5）。

## 目标

交付核心浏览的逻辑与载体层 + 脚手架可观测面：地址可输入导航、回退/前进/重载可用、URL/标题/加载/失败态可见、重启后最小恢复按钮。完整工具栏/弹窗/聊天联动/回归基线归 02-b（T14-T16）。

## 任务分解（WBS）

| 任务 | 内容 | 验收要点 | 前置 |
|---|---|---|---|
| T9.5 | 工程前置：devDeps 新增 `@deepseek-ai/dsh-client-store`/`dsh-client-ui-dockkit`/`dsh-api-workspace-controller`/`dsh-brand`（精确 0.2.0-rc.2）+ `happy-dom` + `@testing-library/react`；vitest include 扩 `*.spec.tsx` + 环境配置（组件 spec 用 happy-dom）；gate BASELINE 对齐确认（workspace-controller/brand 仅 type-only 则无虞，运行时 require 则扩 BASELINE） | 四命令+gate 绿；新 spec 可在 happy-dom 下跑 | 无 |
| T10 | 地址校验（5 值联合）：`parseBrowserAddress` 纯函数（16KiB→invalid/纯端口补 https 接受/applicationOrigin 三分支〔匹配拒、'null' 跳过、不可解析放行〕/title=hostname/href 规范化）+ locales 键面（error.* 5 键 + 降级卡/加载/占位/恢复按钮文案，其余归 02-b）；TDD 证红 | R1 | T9.5 |
| T11 | TabState+checkpoint+store：`BrowserTabState` 模型 + `browserAddressCheckpoint` 单条目语义（同 URL+title 去重）+ `defineStore({persist:'dsh.browser.plus.v1'})` replace/forget（isTabOpen 门槛）+ restoreTarget/start/restore（不自动加载） | R2 | T10 |
| T12 | 控制器与 lease：BrowserController（校验入站/命令分发/快照投影 addressFailure 语义/per-session Map+rebind/Promise.all 聚合 dispose）+ acquire/release 时序（releases Set/重复 dispose join/pending abort 竞态）+ workspace 键三态（workspaces 惰性注入） | R3 | T11 |
| T13 | Electron 载体（双通道）：webview 元素（name=lease/partition=reservation.partition/allowpopups/src=about:blank#lease）+ 事件全集 10 项（dom-ready/did-navigate/did-navigate-in-page 主frame/did-start-navigation 主frame/did-start-loading/did-stop-loading/page-title-updated/did-fail-load 主frame且≠-3/render-process-gone/destroyed）+ 行为面吸收（同 URL 短路 reload/ERR_ABORTED 忽略+revision 守卫/title 合并/失败态保留 canGoBack/Forward/error 态 reload 重建 guest/clearHistory parsed.ok 守卫/onOpenRequested 订阅生命周期）+ 桥探测双条件 keepMounted + 无桥降级卡。单元=fake webview harness（官方范式）TDD 证红；协议=真实桌面 | R3+R4 | T12 |
| T13.5 | 占位 body 最小接线（脚手架，02-b T14 整体替换）：seat 补 store+inject(sessionId,actions) 回调+InjectFace；body 消费 controller（viewport 容器 useId/最小地址输入+Go/回退前进重载三钮/URL 标题 loading 失败文案/最小恢复按钮/bindCommands refresh 一行 effect）；内联样式（不引 CSS Modules） | R4 可观测 | T13 |

## 验收条目（R1-R5）

- **R1** 五值拒绝矩阵单测全覆盖（empty/invalid〔含 16KiB 超限〕/protocol/credentials/application-origin〔三分支〕+ 纯端口形接受 + title=hostname + href 规范化）；addressFailure 语义断言 controller snapshot（置位/无 request 产生/frame.loadUrl 未调用/后续 command 清除并递增 addressRevision）。
- **R2** checkpoint 单条目往返 + 同 URL+title 去重 + store replace/forget（isTabOpen 门槛）+ rehydrate 容错 undefined + 恢复显式触发（start 仅 initialUrl 加载）。
- **R3** mock 桥单测：webview 元素属性携 reservation 原值；release(lease) 时序/releases Set 聚合/重复 dispose join 同一 Promise/acquire pending abort 即时释放/workspace 三态（ready+组内→cwd:<path>；ready+未组→session:<id>；未 ready→订阅等待+abort reject）。
- **R4** 真实桌面协议：打开 tab→导航 2 站点→回退/前进/重载→隐藏再显示保留（keepMounted）→Session 切换保留→失败态（不可达域名 ERR_NAME_NOT_RESOLVED / 127.0.0.1:1）→非法导航被主进程拦截且地址不变（正向防御路径）→重启后最小恢复按钮。
- **R5** 四命令+gate 绿；vitest ≥6 spec（url/store/workspace/controller/electron-frame/electron-lifecycle）；docs/testing.md 协议更新。

## 验证矩阵

| 验证面 | 触发时机 | 责任阶段 | 采信规则 |
|---|---|---|---|
| 单测子集（逐任务 spec） | 任务绿证 | 3 | 红→绿各 1 次 |
| 真实桌面手动协议（R4 路径逐条） | T13/T13.5 逐路径 | 3 | 截图/日志入 evidence |
| 全量四命令+gate | 汇总 | 4 | ≤1 次（命令原文+数字） |
| 用户路径冒烟（装版→浏览→回退前进重载→失败态→重启恢复按钮） | 冒烟 | 5 | 用户路径 1 次 |

尾注：重负载命令串行禁并发。

## 债务归属映射

| 债务 | 等级 | 归属 | 依据 |
|---|---|---|---|
| L-1 shadow DOM 注入保真 | 🟢 | P5/T54 | 定稿§7 FR-R6 |
| L-3 UA 共享 partition 实测 | 🟢 | T40 | 定稿§7 FR-R3 |
| L-4 快捷键 catch 宽度 | 🟢 | T22 | Session 01 阶段 5 观察 |
| L-5 BrowserNavigation/iframe 载体延后（本期 Electron-only；无桥=降级卡差异已在 testing.md/CHANGELOG 披露） | 🟢 | 02-b（T14 决策点） | 本计划 A2 处置 + 2.5 确认 |

## 风险

- FR-R1 工厂契约（沿用 gate 断言）；fake webview harness 保真度（对照官方 electron-harness.client.ts 范式）；02-b CSS Modules 选型（rolldown/tsdown 迁移 vs esbuild+postcss）在 T14 前决策。
