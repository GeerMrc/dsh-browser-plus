# AGENTS.md — dsh-browser-plus

dsh-browser-plus 是 DSH（DeepSeek Harness 0.2.0-rc.2）的出仓第三方 Cordis 插件：安装即接管桌面客户端内置浏览器，提供网页翻译（全文/双语）与显示尺寸模式。开发遵循 session 治理硬约束（见下）。

## Session 治理硬约束（一句话）

每个 session 必须按 `docs/governance-sessions.md` §3.4 六阶段推进：前序审核 gate 三分级（§3.1.1）→ 计划 + 独立审核 → **阶段 2.5 人工终审** → 逐一 TDD 执行（禁批量）→ 独立回顾审核 → 独立交叉验证 → 收尾 6 件套（session 记录 / progress+STATUS 更新 / 踩坑沉淀 / CHANGELOG / 接力指令）。启动入口：`.session-start`；进度看板：`docs/STATUS.md`。

## 项目红线

- **独立性红线（ADR-0010）**：禁止参考/复制/引用任何既有本地"独立插件-浏览器"项目实现与经验；设计输入仅限 DSH 官方仓库只读调研与 Electron 公开文档。
- **四串纪律**：npm 包名 / patch 行 id（=settings namespace）/ settings section id / locale namespace 四角色不得混用（见 docs/dont-do.md）。
- 禁止 git add -A；Conventional Commits；TDD 适用域按治理文档。

## 环境

- Node ^22.19 || >=24（本机经 `~/.nvm/versions/node/v22.23.2` 验证）；pnpm 11.x；命令统一绝对路径/PATH 前缀执行，禁止全局安装。
- DSH desktop profile 管理：`/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh plugin --profile desktop <args>`（应用须初始化并完全退出后操作；写 $DSH_HOME，属高危命令先报备）。
- DSH 仓库（只读参考）：`/Volumes/IPFSJK/Zcode/deepseek-harness`（fix/readonly-stack-020rc2）。

## 文档地图

架构 `docs/00-architecture.md`；治理 `docs/governance-sessions.md`；任务源 `docs/session-roadmap.md`；进度 `docs/STATUS.md` + `docs/progress/`；验收契约 `docs/plans/`；决策 `docs/decisions/`；负向清单 `docs/dont-do.md`；证据 `docs/evidence/`。
