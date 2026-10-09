# Progress — M-P3 翻译子系统

> 2026-10-09 新开（Session 04 阶段 0）。前序文件：`docs/progress/progress-P2.md`（M-P2 已收官冻结只读；未清偿债务 L-1/L-3/L-7/L-8 迁移至本台账，锚点随迁更正）。
> 验收契约：04 = `docs/plans/2026-10-09-005-p3-translation-plan.md` R1-R8。

## 里程碑

| 里程碑 | 内容 | 状态 |
|---|---|---|
| M-P3 | 翻译可用（全文+双语翻译三触发路径 + 目标语言随系统） | 🚧（Session 04 进行中） |

## 进行中

- Session 04（T30-T35，plan-005 R1-R8）：阶段 0 处置已完成（🟡×4 + 合并复测清单 + dev-profile 评估落档）→ T30 执行中

## 待启动

（无）

## 已完成

### Session 04 阶段 0（2026-10-09）

一句话结论：前序审核 PASS 附条件（🔴×0 🟡×4，全为文档对齐类）→ 🟡×4 全处置 + R3 正式复测合并清单建立（evidence/smoke-03-hotfix.md alpha.10 节，16 项 C1-C16）+ dev-profile 评估结论落档 + 抽样冒烟采信阶段 0 审核实跑（menu/nav 14/14、body 20/20）。

## 阶段验收（R1-R8，04 收官时填）

| 条目 | 内容 | 结论 | 证据 |
|---|---|---|---|
| R1 | 阶段 0 处置六项落地 | PASS | （本 commit：合并清单/勘误/锚点补行/L-8 行号更正/dev-profile 落档/采信登记） |
| R2-R8 | T30-T35 + 汇总装版 | — | 待执行 |

## 风险

- google-free 端点非官方契约（可变更/限流）——错误分类+退避兜底，真实站点属用户冒烟
- SRC 参数名解析依赖构建形态（host tsc 直出/client 非压缩）——wire 契约防御 spec 钉住
- executeJavaScript 往返大小/SPA 动态节点——分页上限；v1 只译提取时存在节点（已知限制）

## 技术债（台账）

| 债务 | 等级 | 归属 | 依据 |
|---|---|---|---|
| L-1 shadow DOM 注入保真未覆盖 | 🟢 | P5/T54 | 定稿§7 FR-R6 |
| L-3 UA 共享 partition 实测 | 🟢 | T40 | 定稿§7 FR-R3 |
| L-7 ui-primitives 传递依赖追装 11 个 | 🟢 | P5/T54 清理（删除属高危命令待批；测试 mock 化后多数非必需） | Session 02-b T14b |
| L-8 持久化读回 restoreTarget.url 直达 window.open 不复验（低危：写入已门控，仅本地篡改可注入） | 🟢 | **P3/T34 本棒同 PR 清偿**（修法：external 打开前过 parseBrowserAddress） | Session 03 阶段 5 D-1；锚点随迁更正：external.ts:7-9（直达点）+ BrowserPlusBody.tsx:142/:179（消费点），:62/:124 为派生点 |

## 已验锚点（台账）

| 锚点 | 所在 commit | 验证来源 |
|---|---|---|
| （随迁）全量 vitest 17 文件 109 例 + 四命令/gate exit 0（Session 03 收官基线） | 9d6cca5 | Session 03 阶段 4 独立亲跑 |
| （随迁）安装副本 lib 与本地构建逐字节一致 @0.1.0-alpha.7 | 928c6c1 | Session 03 阶段 5 独立 cmp |
| （随迁）工厂 apply(假 ctx) 全程不抛且注册完整 | 928c6c1 | Session 03 阶段 5 独立 |
| （随迁）四串纪律零混用 / client bundle 纯度 / 三 ADR 零漂移 | 9d6cca5 | Session 03 阶段 5 独立 grep 对照 |
| （补行，阶段 0 审核 🟡3 处置）hotfix 全链测试基线 109→114→117→127 例（逐 commit 静态清点独立佐证；末态 127/18 文件） | 9df4e03 | Session 04 阶段 0 独立审核 |
| （补行）R3 后子集冒烟 menu 7+nav 7=14/14、body 20/20 实跑绿；typecheck/lint 串行 exit 0 | 4b67dcb | Session 04 阶段 0 独立审核 |
| （补行）安装态 @0.1.0-alpha.10：node_modules 副本 version+lib/{client,index}.js+types 在位（只读核对） | 90bfd62 | Session 04 阶段 0 独立审核 |
