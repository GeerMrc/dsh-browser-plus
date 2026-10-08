# Plan — 2026-10-08-001 P0 立项与骨架（Session 01）

> plan 是**验收契约**：R1-R6 是 progress 阶段验收对照正本，验证矩阵是各阶段验证单源引用。
> 命名空间：本包裸 R# = 验收条目；项目风险一律 FR-R#（定稿计划 §7）。
> 阶段 2 审核记录：第一轮 NEEDS REVISION（3 阻塞+7 中+12 低，已全修订）；复审 APPROVED（2026-10-08，附 3 条建议已吸收进本 plan：①R# 命名空间声明（本头注）②T01 降级态显式化（见 T01 验收要点）③顺序依赖留痕（见 T01/T02 备注））。
> 阶段 2.5 用户批准：2026-10-08（含 D10 desktop-only 确认 + ADR-0007 部分提前落地声明：browserPlus.new 提前至 T01）。

## 目标

完成 M-P0：治理套件落地 + 工程基建 + client 工厂契约验证 + 接管补丁双向验证 + 依赖兼容矩阵，使插件可在真实 desktop profile 加载并接管官方内置浏览器。

## 背景

定稿计划 v1.0（docs/plans/2026-10-08-000-origin-plan-frozen-v1.0.md，冻结副本非活 plan）§4 P0。约束：四串纪律（ADR 列表）；官方 tsdown preset 不可出仓（ADR-003）；desktop profile 须用 Desktop 自带 CLI 且应用退出后操作。

## 任务分解（WBS）

| 任务 | 内容 | 验收要点 | 前置 |
|---|---|---|---|
| T00 | 工程治理基建：git init(main)+首提交(.gitkeep)；package.json（name/description/exports/files/peers/dsh 声明，指向 T00 即落的最小 insert-only cordis.patch.yml）；tsconfig；src/index.ts 空 apply；build/client.config.ts；vitest；npm scripts{build,test,typecheck,lint,gate:bundle}；docs taxonomy 七类 + reporting-template.md；testing/error-log/compatibility 骨架 | 四命令 exit 0；git 首提交存在；产物存在断言绿。分类=脚手架（不证红） | 无 |
| T01 | client 工厂 spike+new-tab：解包 npm tarball 0.2.0-rc.2 登记正本形态入 evidence；自建打包产出 lib/client.js；最小 client=注册 kind 'browser' 空 tab（body/title seat 以自有插件 id）+ browserPlus.new（desktop 三平台 primary+T，try/catch 降级）+ purity 自检脚本 | R1（逐字节→规范化+AST 降级比较，差异明细入证据）；R2 前半。**降级态显式化**：T01 期间 browserPlus.new 处于降级未注册态（官方 browser.new 占用 primary+T），Cmd+T 经官方命令 kind 派发到我们的 tab；改键面板出现 browserPlus.new 以 T02 之后为断言点。**顺序依赖留痕**：降级机制依赖我们 insert 行位于产品 bundles 之后（append 语义） | T00 |
| T02 | 接管补丁双向验证：cordis.patch.yml 仅追加 `- id: ui-sidebar-browser / disabled: true`（不带 name）→ 接管态验证（Cmd+T 宿主=browserPlus.new；改键面板可见）+ 移除 bundle 恢复官方 + sanitizeProfile 恢复演练（命令原文入证据） | R2 后半 + R3 + R4。**顺序依赖留痕**：同 T01 | T01 |
| T03 | 依赖与兼容矩阵：devDeps 精确钉 0.2.0-rc.2（npm next tag）；peer 真实 semver range；allow-version 规程入 docs/compatibility.md | R6（preflight 绿 + 拒绝场景红） | T00 |

## 验收条目（R1-R6）

- **R1** `pnpm build` 产出 lib/client.js；banner/footer 与 npm tarball 0.2.0-rc.2 正本先逐字节比较，仅构建器空白/缩进差异则按"规范化空白后逐字 + AST 等价"降级判定（差异明细登记 docs/evidence/T01.md）；id=dsh-browser-plus；purity 自检绿（产物内 require 仅 baseline 9 specifier）。
- **R2** 安装 desktop profile 后：Plugins 页显示 dsh-browser-plus（name/version/description）；browser tab 为我们实现；Cmd+T 打开我们的 tab——前半（T01，官方行未禁用）：经官方 browser.new kind 派发；后半（T02，官方行禁用）：经 browserPlus.new（宿主=我们）。
- **R3** 移除 bundle 后官方浏览器恢复（tab/快捷键/链接联动回到官方实现）。
- **R4** sanitizeProfile 恢复演练：用户 patch rename→.bak、bundles 重置后，经 Plugins 页重启用成功。
- **R5** typecheck/lint/test/build 四命令 exit 0；vitest 覆盖 purity 自检 + 包清单断言（exports/files/dsh 声明）。
- **R6** T03 preflight：`dsh plugin --profile desktop add` preflight 输出 peer 兼容检查通过；红=preflight 拒绝场景演练（构造不匹配 peer range→被拒）。

## 验证矩阵（必填；各阶段引用本节，不重写命令与数字）

| 验证面 | 触发时机 | 责任阶段 | 采信规则 |
|---|---|---|---|
| build + 产物断言脚本（banner/purity/exports） | 任务绿证 | 3 | 红→绿各 1 次 |
| 安装/卸载/恢复手动协议（命令原文入 evidence） | T01/T02 逐路径 | 3 | 逐路径截图/录屏/日志 |
| T03 preflight（绿=钉版通过；红=不匹配被拒演练） | 任务绿证 | 3 | 红→绿各 1 次 |
| 全量四命令（typecheck/lint/test/build） | 汇总 | 4 | 每 session ≤1 次（唯一责任点，命令原文+实测数字） |
| 用户路径冒烟（安装→Cmd+T→卸载恢复） | 冒烟 | 5 | 以用户路径执行 1 次 |

尾注：重负载命令（build/typecheck/lint/test）一律串行执行，禁止并发。

## 角色映射与红线检查

| 治理角色 | 承载 |
|---|---|
| 规划 Agent | Session 01 计划期（plan 001 + 定稿 v1.0，已经 R2/X1/X2 审核） |
| 执行 Agent | 阶段 3 主 Agent 逐一 TDD |
| 审核 Agent | 阶段 0（无前序 session，以计划期三重审核代位，留痕）+ 阶段 2（两轮独立 Agent） |
| 二次确认 Agent | 阶段 4 独立回顾审核（含独立性红线核查：本轮有无引入既有本地插件实现/经验引用） |
| 交叉验证 Agent | 阶段 5（含独立性红线核查） |

## 债务归属映射（🟢 延后项正本）

| 债务 | 等级 | 归属 | 依据 |
|---|---|---|---|
| L-1 shadow DOM 注入保真未覆盖 | 🟢 | P5 复盘（T54） | 定稿§7 FR-R6 |
| L-2 plugin-manager remove 语义未取证 | 🟢 | T51 | 定稿§7 FR-R7 |
| L-3 UA 共享 partition 影响未实测 | 🟢 | T40 | 定稿§7 FR-R3 |

## 风险

- FR-R1 工厂契约偏差 → tarball 唯一正本 + 分级比较规则 + purity 自检 + gate 断言
- FR-R5 DSH pre-stable → T03 钉版 + peer 检查 + compatibility.md 规程
