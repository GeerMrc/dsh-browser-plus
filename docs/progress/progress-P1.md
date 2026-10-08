# Progress — M-P1 核心浏览 parity

> 2026-10-08 新开（Session 02-a）。前序文件：`docs/progress/progress-P0.md`（M-P0 已收官冻结只读；未清偿债务 L-1/L-3/L-4 已迁移至本台账，另新增 L-5）。
> 验收契约：02-a = `docs/plans/2026-10-08-002-p1a-logic-carrier-plan.md` R1-R5；02-b = 定稿 §4 T14-T16（活 plan 于 02-b 启动时落盘）。

## 里程碑

| 里程碑 | 内容 | 状态 |
|---|---|---|
| M-P1 | 核心浏览 parity（对标官方 13 spec 行为面） | ⏳ 0/2 批次（02-a/02-b） |

## 进行中

- Session 02-a：T9.5 → T10 → T11 → T12 → T13 → T13.5（2026-10-08 启动，阶段 2.5 已批准）

## 待启动

- Session 02-b（T14/T15/T16），前置 = 02-a 收官 + L-5 CSS Modules/iframe 决策

## 已完成

（暂无）

## 阶段验收（R1-R5，02-a 收官时填）

| 条目 | 内容 | 结论 | 证据 |
|---|---|---|---|
| R1 | 五值拒绝矩阵 + addressFailure snapshot 语义 | 待验 | — |
| R2 | checkpoint 往返/去重/replace-forget/rehydrate 容错 | 待验 | — |
| R3 | mock 桥：元素属性/release 时序/dispose join/pending abort/workspace 三态 | 待验 | — |
| R4 | 真实桌面协议全路径（含失败态与拦截防御正向路径） | 待验 | — |
| R5 | 四命令+gate 绿 + ≥6 spec + testing.md 更新 | 待验 | — |

## 风险

- fake webview harness 保真度（对照官方范式）；02-b CSS Modules 选型（T14 决策）

## 技术债（台账）

| 债务 | 等级 | 归属 | 依据 |
|---|---|---|---|
| L-1 shadow DOM 注入保真未覆盖 | 🟢 | P5/T54 | 定稿§7 FR-R6 |
| L-3 UA 共享 partition 实测 | 🟢 | T40 | 定稿§7 FR-R3 |
| L-4 快捷键 catch 宽度 | 🟢 | T22 | Session 01 阶段 5 |
| L-5 BrowserNavigation/iframe 载体延后（无桥=降级卡差异已披露） | 🟢 | 02-b（T14 决策点） | plan-002 A2 + 2.5 确认 |

## 已验锚点（台账）

| 锚点 | 所在 commit | 验证来源 |
|---|---|---|
| （02-a 执行中登记） | — | — |
