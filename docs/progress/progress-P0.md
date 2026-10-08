# Progress — M-P0 立项骨架

> 本文件是 M-P0 阶段的进度台账。2026-10-08 新开（Session 01），同日收官。
> 验收契约：`docs/plans/2026-10-08-001-p0-foundation-plan.md` 的 R1-R6。

## 里程碑

| 里程碑 | 内容 | 状态 |
|---|---|---|
| M-P0 | 插件可在真实 desktop profile 加载并接管官方内置浏览器 | ✅ 1/1 批次（2026-10-08；UI 终证 6 项移交用户冒烟，偏差归 Session 02 阶段 0） |

## 进行中

（无——阶段收官）

## 待启动

- Session 02（M-P1 核心浏览 parity）：前置 = M-P0 收官 ✓ + 用户冒烟结果吸收 + P1 前置缺口 10 项（session 01 记录"下一步"节）

## 已完成

### Session 01（2026-10-08）

一句话结论：T00-T03 全部完成（100%），R1-R6 全 PASS。六阶段留痕：阶段 0（计划期三重审核代位 PASS）→ 阶段 2 两轮（NEEDS REVISION→修订→APPROVED）→ 阶段 2.5 用户批准（2026-10-08）→ 阶段 4（NEEDS FIX→四项修复→复审 PASS）→ 阶段 5（COMPLETE）。**基线**：vitest 7/7（阶段 4 亲跑）。

| 任务 | 内容 | 结果 |
|---|---|---|
| T00 | 工程治理基建（治理套件+构建管线+四命令+首提交） | ✅ `dc26f20` |
| T01 | client 工厂 spike + browserPlus.new（R1 正本比对 + R2 前半） | ✅ `b6de28e` + 修复 `ce045a9` |
| T02 | 接管补丁双向验证（R2 后半 + R3 + R4 + L-2 清偿） | ✅ `109c702` |
| T03 | 依赖与兼容矩阵（R6 红绿双证） | ✅ `35e319c` |

## 阶段验收（R1-R6）

| 条目 | 内容 | 结论 | 证据 |
|---|---|---|---|
| R1 | client 产物契约：工厂 banner/footer 逐字节（仅 id 差异）、purity 绿 | PASS | docs/evidence/T01.md；阶段 4 复核 + 独立拉正本复验（61426 字节） |
| R2 | 安装后接管（文件/运行时层全实证；UI 断言按矩阵归用户冒烟） | PASS（UI 终证移交） | T01.md/T02.md；阶段 4 复审运行时探针反转 + 阶段 5 Node 冒烟 |
| R3 | 移除 bundle 后官方恢复 | PASS | T02.md（三面移除 + 复验） |
| R4 | sanitize 恢复演练 | PASS（等价复现 + GUI 正路在用户冒烟） | T02.md |
| R5 | 四命令 exit 0 + vitest 覆盖 manifest/purity 断言 | PASS | 阶段 4 亲跑记录（7/7） |
| R6 | preflight 绿 + 拒绝场景红 | PASS | T03.md（拒绝输出与 DSH 源码逐字吻合） |

## 风险

- FR-R1 工厂契约偏差（已缓解：正本+gate 断言，负向用例验证）
- 阶段 5 观察项：快捷键 catch 偏宽 + 第三方占 primary+T 时降级注释失真残余 → **T22 收窄**（🟢）

## 技术债（台账）

| 债务 | 等级 | 归属 | 依据 |
|---|---|---|---|
| L-1 shadow DOM 注入保真未覆盖（不计 P3 硬门） | 🟢 | P5 复盘（T54） | 定稿§7 FR-R6 / T31-T32 豁免条款 |
| ~~L-2 plugin-manager remove 语义未取证~~ | ~~🟢~~ | ✅ **Session 01 T02 清偿**（remove 实测：deps/bundles/node_modules 三面移除 + 官方行恢复；证据 docs/evidence/T02.md） | — |
| L-3 UA 元素级覆写对共享 partition 影响未实测 | 🟢 | T40 | 定稿§7 FR-R3 |
| L-4 快捷键注册 catch 宽度偏宽 + 兜底注释失真残余 | 🟢 | T22 | Session 01 阶段 5 观察（a） |

## 已验锚点（台账）

| 锚点（file:line 或基线项） | 所在 commit | 验证来源 |
|---|---|---|
| 全量基线：typecheck/lint/build/gate exit 0；vitest 7/7 | 79cdc23 | Session 01 阶段 4 审核（agent_62763f22 复审报告） |
| 工厂契约：lib/client.js 头 6 行与 tarball 正本逐字节（仅 id 行差异） | 79cdc23 | 同上（od 字节复证） |
| 运行时探针：profile 内 import('dsh-browser-plus') OK（exports=[apply]） | ce045a9 | 阶段 4 复审（首轮同探针 ERR_MODULE_NOT_FOUND 已反转） |
| R6 拒绝链：peer ^0.1.0 → installation rejected + rollback | 35e319c | 阶段 5 与 plugin-compatibility.ts:98-101 逐字核对 |
