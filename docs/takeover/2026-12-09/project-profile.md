# ② 项目概况（接管现状盘点）

- 对象仓：`/Volumes/IPFSJK/Zcode/dsh-browser-plus`（本地仓，**无 git remote**，`git remote -v` 空）
- 审核日：2026-12-09；执行 Agent：ZCode 主会话（规划+门1）；盘点来源：3 个独立 Explore Agent 报告 + 机械初筛 + clone 基线

## 第 0 步宿主事实

| 事实 | 值 | 取得方式 |
| --- | --- | --- |
| dsh CLI 入口 | `/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh`（存在） | `ls` |
| 宿主版本 | **0.2.2-rc.5**（CFBundleShortVersionString = CFBundleVersion） | 读 Info.plist |
| 技能基线自检 | 实测 0.2.2-rc.5 = 基线上界 → 基线适用直接走 | 技能 SKILL.md 知识基线节 |
| Electron | 44.x（^44.0.0 → ^44.7.0，大版本未变） | 宿主仓 tags diff apps/desktop/package.json |
| 测试命令 | `pnpm test`（vitest run）；无 packageManager 字段 → 本机 nvm Node v22.23.2 + pnpm 11.x（仓 AGENTS.md 约定；clone 基线实际以 pnpm 11.23.0 安装） | 读 package.json / AGENTS.md |

## 仓基本盘

- 版本 0.1.0-beta.16（2026-10-12 后停更），main @ d837325，工作树干净（`git status --short` 空）；tag 仅 `v0.1.0-beta.1`（与 package.json 版本线不一致，见缺口 G-08）
- 38 源文件 / 25 spec×388 用例 / 42 个历史 tgz（gitignored）；src 零 TODO/FIXME
- 治理链齐备且自洽到 beta.16：STATUS / roadmap / progress×5 / plans×22 / sessions×18 / evidence×16 / decisions(ADR-001..011) / error-log(E-1..E-11) / dont-do
- roadmap 仅剩 Session 06（M-P5 收口 v0.1.0）⏳

## clone 规程测试基线（阶段 1）

- $TMPDIR 全新 clone → `pnpm install --frozen-lockfile` ✓ → `pnpm test` **388/388 绿** → `typecheck` ✓ / `lint` ✓ / `build` ✓ / `gate:bundle` ✓（gate:i18n 为套内 spec，含于 388）
- 结论：**基线可复现，无结构性接线缺陷**

## 机械初筛（legacy-diagnose --host 0.2.2-rc.5）

P1×3 / P2×5 / P3×1 / review×7，逐条并入 ⑥ 缺口表；`scan-secrets`：880 blobs 零命中

## 生态快照

- 上游宿主 0.2.0-rc.2 → 0.2.2-rc.5 间 client+browser-use 面变更 1769 提交；关键断代：Menu 原语删 `getAnchorRect`（新增 `anchorPoint`/`contextual`）、Tooltip 气泡 CSS 重构（max-width 施式改为 `min(50vw,calc(100vw-24px))`+overflow、placement 模块新增；`maxWidth`/`gap` prop 为 rc.2 已有，rc.5 新增 focusDelayMs/onlyWhenClipped）、Floating UI 对齐视觉视口（#6666）、可配置字号族
