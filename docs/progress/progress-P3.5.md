# Progress — M-P3.5 翻译增强

> 2026-10-09 新开并收官（Session 04.5）。前序文件：`docs/progress/progress-P3.md`（M-P3 收官冻结只读；债务 L-1/L-3/L-7 迁移至本台账）。
> 验收契约：04.5 = `docs/plans/2026-10-09-006-p35-translate-enhancement-plan.md` R1-R6。

## 里程碑

| 里程碑 | 内容 | 状态 |
|---|---|---|
| M-P3.5 | 翻译增强（google 批量化提速/Edge 免费源+auto 可达性/DSH 模型 LLM） | ✅ 2026-10-09（Session 04.5；用户冒烟移交） |

## 进行中

（无——M-P3.5 收官）

## 待启动

- Session 05（M-P4 尺寸模式）：开工输入 = 04/04.5 移交（用户冒烟合并清单 C1-C16 + 翻译链 9 项 + P3.5 计时/auto/LLM 体感）+ L-3 清偿（T40）+ T43 接线 viewport.mode

## 已完成

### Session 04.5（2026-10-09）

一句话结论：T36-T38 三任务全部完成（100%），plan-006 R1-R6 全 PASS（阶段 4 两轮 COMPLETE〔251/251 基线 + 必改×2 修复复审 259/259〕；阶段 5 两轮 COMPLETE〔C-1 envelope 修复 410f7e5 + alpha.15 复审〕）。**基线**：23 spec 文件 264 例；alpha.15 接管态运行。

| 任务 | 结果 |
|---|---|
| 阶段 0 处置（plan-006 + 🟡×3 + dont-do 合并条目） | ✅ dfa4c92 |
| T36 google translate_a/t 批量化（实测双形态） | ✅ dd4c113 |
| T37 Edge authless + auto 可达性路由 + 轮换 | ✅ 0e593d4 |
| T38 DSH 模型 LLM（ctx.inject 接线 + 模型行 + one-shot 登记） | ✅ 5917280 |
| 阶段 4 必改（20s 超时接线 + LLM 单段对齐） | ✅ 7bd732e |
| 装版 alpha.14 | ✅ 4841ddc |
| 阶段 5 C-1（modelCatalog envelope 解包）+ D-8 清偿 + D-6 登记 | ✅ 410f7e5 |

## 阶段验收（R1-R6）

| 条目 | 内容 | 结论 | 证据 |
|---|---|---|---|
| R1 | 阶段 0 处置 | PASS | dfa4c92（STATUS 闭合/绿证链更正/假件类化/dont-do） |
| R2 | T36 批量化（25段+编码 7000 预算/折分/400 细化） | PASS | translate-service 批量组；evidence/T36-T37-probe.md |
| R3 | T37 Edge + auto（探测/缓存/轮换/默认翻转） | PASS | edge/auto router spec 四组 + service 集成；探针实测 |
| R4 | T38 LLM（接线/prompt/终态/映射/模型行/one-shot 登记） | PASS | llm 组 spec；evidence/T38-llm.md；阶段5 C-1 修复后模型行真实可达 |
| R5 | 全量 + 装版 | PASS | 阶段4 亲跑 251/251+四命令 exit 0；alpha.14→15（cmp ×4 逐字节） |
| R6 | 交叉验证 + 用户冒烟 | PASS（工程面）| 安全4/4 契约4/4（C-1 修复后）前瞻3/3 安装态4/4；计时/auto/LLM 体感移交用户 |

## 风险

- Edge 端点无 SLA（关停先例 #6451/#6456）——auto 轮换缓解；真实限流体感归用户冒烟
- gtx/t 端点同属非官方客户端端点——对齐折分+400 细化兜底；社区头部实现同形态在用
- 单段 CJK 极长（>7000 编码）独超预算——provider-failed 分类兜底，段级留真实站点观察

## 技术债（台账）

| 债务 | 等级 | 归属 | 依据 |
|---|---|---|---|
| L-1 shadow DOM 注入保真未覆盖 | 🟢 | P5/T54 | 定稿§7 FR-R6 |
| L-3 UA 共享 partition 实测 | 🟢 | T40 | 定稿§7 FR-R3 |
| L-7 ui-primitives 传递依赖追装 11 个 | 🟢 | P5/T54 清理 | Session 02-b T14b |
| ~~D-6 dsh-llm 腿超时不对称（87s vs 官方 5min idle watchdog）~~ ✅ 清偿 2026-10-09 | — | T47 批级 120s 墙钟超时（mergeRequestSignal）覆盖原不对称面，不再依赖官方 watchdog 兜底 | Session 04.7（f76ec28 审核修正后归 network 上梯） |
| （backlog 候选）视口优先渐进翻译、翻译缓存去重 | 🟢 | P5 窗口评估 | plan-006 债务节 |

## 已验锚点（台账）

| 锚点 | 所在 commit | 验证来源 |
|---|---|---|
| **阶段 4 正式全量基线：22 文件 251/251 + 四命令 exit 0（唯一责任点）** | 5917280 | Session 04.5 阶段 4 独立亲跑 |
| 必改修复后全量 259/259 + typecheck/lint exit 0 | 7bd732e | Session 04.5 阶段 4 复审亲跑 |
| C-1 修复后全量 264/264（23 文件）+ 四命令 exit 0 | 410f7e5 | Session 04.5 阶段 5 复审亲验采信 |
| 安装副本 lib/{client,index}.js + lib/translate/{providers,service}.js cmp 逐字节一致（cmp+shasum 双证）@0.1.0-alpha.14；alpha.15 client.js cmp 一致 + 装运 bundle 含 flattenModelCatalogOptions（:1605 envelope 解包亲见） | 4841ddc / 410f7e5 | Session 04.5 阶段 5 独立 |
| Node 工厂冒烟（安装副本）id/exports/inject 正常；host 冒烟 inject(['llm'])→provide('browserPlusTranslate') 恰一次、Config 七字段默认（provider 'auto'/llmModel ''） | 4841ddc | Session 04.5 阶段 5 独立 |
| 端点实测：translate_a/t 双响应形状 + Edge authless JSON 形状（curl 原文留证） | dd4c113/0e593d4 | evidence/T36-T37-probe.md |
