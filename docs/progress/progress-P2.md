# Progress — M-P2 UX 基础

> 2026-10-08 新开（Session 03）。前序文件：`docs/progress/progress-P1.md`（M-P1 已收官冻结只读；未清偿债务 L-1/L-3/L-4/L-7 迁移至本台账）。
> 验收契约：03 = `docs/plans/2026-10-08-004-p2-ux-basics-plan.md` R1-R7。

## 里程碑

| 里程碑 | 内容 | 状态 |
|---|---|---|
| M-P2 | UX 基础（地址栏聚焦/右键菜单/快捷键/设置 section/i18n/样式 parity 基线） | 🚧 Session 03 进行中 |

## 进行中

- Session 03（M-P2 UX 基础）：阶段 0 处置（02-b 审核 🟡×7）→ T20-T25 逐一 TDD → 装版 alpha.7+ → 阶段 4/5/6

## 待启动

（无——Session 03 执行中；其后 = Session 04 P3 翻译子系统，见 roadmap ⏳ 行）

## 已完成

（Session 03 收官时填）

## 阶段验收（R1-R7，03 收官时填）

| 条目 | 内容 | 结论 | 证据 |
|---|---|---|---|

## 风险

- T21 webview context-menu 坐标 guest 语义（Electron dts 未明说；zoom=1 假设，用户冒烟核对项）
- 文案 gate 提取器覆盖面以现存两形态为界（三元双字面量/模板串动态前缀），新形态出现时扩展白名单

## 技术债（台账）

| 债务 | 等级 | 归属 | 依据 |
|---|---|---|---|
| L-1 shadow DOM 注入保真未覆盖 | 🟢 | P5/T54 | 定稿§7 FR-R6 |
| L-3 UA 共享 partition 实测 | 🟢 | T40 | 定稿§7 FR-R3 |
| L-4 快捷键 catch 宽度 | 🟢（本棒 T22 清偿中） | T22 | Session 01 阶段 5 |
| L-7 ui-primitives 传递依赖追装 11 个（clsx/simple-icons/shiki/anser/diff/mdast×4/micromark×2/workspace-path/code-language） | 🟢 | P5/T54 清理（删除属高危命令待批；测试 mock 化后多数非必需） | Session 02-b T14b |

## 已验锚点（台账）

| 锚点 | 所在 commit | 验证来源 |
|---|---|---|
| 抽样冒烟 body.spec 8/8（增量采信链：02-b 基线 76/76 clean-archive 之上，收官后零产品代码变更——6d0954c docs-only） | 6d0954c | Session 03 阶段 0 |
