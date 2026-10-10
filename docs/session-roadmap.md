# Session 路线图

> **用途**：预定义每个 session 的目标与验收标准——session 目标从本表复制。
> **使用方式**：开新 session 前查本表找下一个「⏳ 待执行」行（权威答案在 `docs/STATUS.md` 当前位置块）。
> **规则**：状态列只在阶段 6 原子收尾时写 `✅ 日期`；受控词表用 STATUS.md 里程碑总览；行宽目标 ≤2 行，WBS/验收细节放 plan（指针纪律）。
> 命名空间声明：本仓库验收条目一律裸 R#（Session 01 plan 的 R1-R6）；项目风险一律 FR-R#（定稿计划 §7，见 docs/plans/2026-10-08-000-origin-plan-frozen-v1.0.md）。

## M-P0 立项骨架（Session 01）

| Session | 目标 | WBS 项 | 验收标准 | 预估工期 | 状态 |
|---|---|---|---|---|---|
| **01** | P0 立项与骨架：治理安装+工程基建+client 工厂契约+接管双向验证+依赖兼容 | T00/T01/T02/T03 | 见 docs/plans/2026-10-08-001-p0-foundation-plan.md R1-R6（产物契约逐字/加载接管/移除恢复/sanitize 恢复/四命令绿/preflight） | 1-2 天 | ✅ 2026-10-08（Session 01；UI 终证 6 项移交用户冒烟） |

**M-P0 里程碑**：插件在真实 desktop profile 加载并接管官方内置浏览器 —— 完成时填 ✅

## M-P1 核心浏览 parity（已按超期拆分规则拆为 02-a/02-b，2026-10-08 经 2.5 批准）

| Session | 目标 | WBS 项 | 验收标准 | 预估工期 | 状态 |
|---|---|---|---|---|---|
| **02-a** | P1 逻辑与载体层：地址校验/TabState+checkpoint+store/控制器+lease/Electron 载体/占位 body 接线（脚手架） | T9.5/T10/T11/T12/T13/T13.5 | docs/plans/2026-10-08-002-p1a-logic-carrier-plan.md R1-R5（两处官方事实纠偏已 2.5 确认） | 1-2 天 | ✅ 2026-10-08（Session 02-a；R4 交互面待用户冒烟+偏差确认） |
| **02-b** | P1 UI 与联动：工具栏+CSS Modules 决策（L-5 决策点）/弹窗转 tab+聊天链接联动/回归基线（13 spec 对标表） | T14/T15/T16 | 定稿计划 §4 P1 对应任务验收 | 1-2 天 | ✅ 2026-10-08（Session 02-b；plan-003 R1-R5 全 PASS；用户冒烟 4 项并入 Session 03 收尾清单） |

## M-P2 UX 基础

| Session | 目标 | WBS 项 | 验收标准 | 预估工期 | 状态 |
|---|---|---|---|---|---|
| **03** | UX 基础：Cmd+T 聚焦/右键菜单/快捷键框架+官方盘点/设置 section/i18n 语言切换验收/样式 parity 基线 | T20-T25 | 定稿计划 §4 P2 逐任务验收 | 2 天 | ✅ 2026-10-08（Session 03；plan-004 R1-R7 全 PASS；用户冒烟 10 项待确认） |

## M-P3 翻译子系统（体量大，可能拆 04-a/04-b）

| Session | 目标 | WBS 项 | 验收标准 | 预估工期 | 状态 |
|---|---|---|---|---|---|
| **04** | 翻译：host 服务+供应商/全文引擎/双语引擎/状态触发/设置行/UI 接线 | T30-T35 | 定稿计划 §4 P3 逐任务验收（双语独立验收） | 2-3 天 | ✅ 2026-10-09（Session 04；plan-005 R1-R8 全 PASS；L-8 清偿；用户冒烟 C1-C16+翻译链 9 项移交） |

## M-P3.5 翻译增强（Session 04.5 + 增量 04.6/04.7 用户反馈两轮，同日闭环）

| Session | 目标 | WBS 项 | 验收标准 | 预估工期 | 状态 |
|---|---|---|---|---|---|
| **04.5** | 翻译增强：google 批量化提速/Edge 免费源+auto 可达性感知/DSH 模型 LLM（显式模型） | T36-T38 | docs/plans/2026-10-09-006-p35-translate-enhancement-plan.md R1-R6 | 1.5-2 天 | ✅ 2026-10-09（Session 04.5；R1-R6 全 PASS；阶段 4/5 各两轮 COMPLETE；alpha.15；冒烟移交用户） |
| **04.6** | 用户 7 项反馈增量：刷新状态/翻译中图标/模型通道/条件区/ⓘ/官方样式/短标签 | T39-T45 | docs/plans/2026-10-09-007-translation-ux-plan.md R1-R9 | 1 天 | ✅ 2026-10-09（Session 04.6；R1-R9 全 PASS；alpha.16+hotfix R6 alpha.17；复验 7 项移交） |
| **04.7** | 用户 3 项反馈增量：橙色 token 层级/LLM 分批渐进管线/设置保存反馈（+R7 Toast→行内） | T46-T48 | docs/plans/2026-10-09-008-translation-ux-round2-plan.md R1-R6 | 1 天 | ✅ 2026-10-09（Session 04.7+R7；alpha.18→19；复验 3 项移交） |
| **04.8** | 用户报障 2 项：刷新/多窗口翻译状态不稳定 + toggle 不稳定还原 | T49-T53 | docs/plans/2026-10-09-009-translation-state-stability-plan.md | 1 天 | ✅ 2026-10-09（Session 04.8；plan 三轮 APPROVED；阶段 4/5 闭环；alpha.20；复验 2 项移交） |
| **04.9** | 用户反馈 2 项：还原不彻底（改自动刷新）+ 稳定性盲区独立审核 | T54-T55 | docs/plans/2026-10-10-010-restore-reload-plan.md | 0.5 天 | ✅ 2026-10-10（Session 04.9；审计 A/B/C CERTIFIED + BLOCKER 闭环；alpha.21；复验 2 项移交） |

## M-P4 尺寸模式（Session 05 收官）

| Session | 目标 | WBS 项 | 验收标准 | 预估工期 | 状态 |
|---|---|---|---|---|---|
| **05** | 尺寸模式：调研/模式引擎/切换 UI/尺寸设置/快捷键持久化 | T40a/T40-T43 | docs/plans/2026-10-10-011-p4-viewport-modes-plan.md | 1 天 | ✅ 2026-10-10（Session 05；阶段 4 一轮闭环；alpha.22；复验 5 项+三件证据移交；L-3 条件清偿） |
| **05.5** | P4 增量：单击循环+三态图标/设置分组+下拉式尺寸/输入协调 | T44-T46 | docs/plans/2026-10-10-012-viewport-ux-round2-plan.md | 0.5 天 | ✅ 2026-10-10（Session 05.5+R8 设备图标重选；alpha.23→24；复验移交） |
| **05.6** | P4 增量：尺寸行精简（下拉挂组标题行）+ 输入框 56px 四向居中 | T47 | docs/plans/2026-10-10-013-size-row-polish-plan.md | 0.5 天 | ✅ 2026-10-10（Session 05.6；alpha.25；复验 1 项移交） |
| **05.7** | P4 增量：尺寸下拉「默认」收起项（翻译服务条件区同构） | T48 | docs/plans/2026-10-10-014-size-default-option-plan.md | 0.5 天 | ✅ 2026-10-10（Session 05.7；一轮 APPROVED；alpha.26；复验 1 项移交） |
| **06-pre** | 扩展轮：焦点修复+归档锚点+收藏夹+语言/UA+站点清除+隔离 Agent 档+上游单 | T49-T53 | docs/plans/2026-10-10-015-expansion-round-plan.md | 1 天 | ✅ 2026-10-10（Session 06-pre；阶段 4 E1-E5 闭环；beta.1 锚点→beta.2；复验 5 项移交） |
| **06.1** | UX 第三轮：图标交替/语言时机/书签树+管理器/设置折叠双卡 | T54-T58 | docs/plans/2026-10-11-016-ux-round3-plan.md | 1 天 | ✅ 2026-10-11（Session 06.1；阶段 4 F1-F6 闭环；beta.3；复验 5 项移交） |
| **06.2** | hotfix R9：星标点击/管理器面板化+图标化/书签栏文件夹/保存提示 + cookies 分析 | R9 | docs/sessions/2026-10-11-session-06.2.md | 0.5 天 | ✅ 2026-10-11（Session 06.2；beta.4；复验 4 项+决策移交） |

## M-P5 收口 v0.1.0

| Session | 目标 | WBS 项 | 验收标准 | 预估工期 | 状态 |
|---|---|---|---|---|---|
| **06** | 收口：版本 CHANGELOG/打包分发双向恢复/兼容升级预案/错误登记簿/终验交叉验证复盘沉淀/扩展点与上游适配机制 | T50-T55 | 定稿计划 §4 P5 逐任务验收 | 1-2 天 | ⏳ |
