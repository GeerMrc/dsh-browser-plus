# Project profile — dsh-browser-plus 接管审核轮 2026-12-20

> 阶段 0/1 事实落档（takeover-review 程序）。上一轮接管档案：`docs/takeover/2026-12-09/`。本轮为增量审核轮：覆盖 beta.20→beta.22 期间的变更 + 全量机械重筛 + 发布链就绪审计。

## 第 0 步 · 入口与宿主事实

| 事实 | 值 | 取得方式 |
| --- | --- | --- |
| `dsh` CLI 入口 | `/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh`（存在） | `ls` 实测 |
| 宿主版本 | **0.3.0-rc.1** | `<dsh> --version` 实测（与 Info.plist 一致） |
| shell node | v20.18.3（**与 pnpm 11 系错配**：`node:sqlite` 缺失崩） | `node --version` |
| 环境处置 | 处置路①：`export PATH="$HOME/.nvm/versions/node/v22.23.2/bin:$PATH"` 前插（nvm 在档 v22.23.2 / v24.24.0） | 预检命中后放行 |
| 仓 packageManager | `pnpm@11.23.0`（clone 内 install 实际自切换 11.23.0 ✓） | package.json + install 输出 |
| 测试命令 | `pnpm test`（vitest run）；门序 typecheck→build→test | package.json scripts |

**技能知识基线自检**：实测宿主 0.3.0-rc.1 == 基线上界 0.3.0-rc.1 → **基线适用直接走**。生态 dist-tags 快照（2026-12-20）：`@deepseek-ai/dsh` latest/next = **0.3.0-rc.4**（同线领先 3 个 rc，非跨线；`engines.dsh >=0.3.0-rc.1 <0.4.0` 覆盖整条 0.3 线，准入不动）——漂移注记，断代面审计见 takeover-report §A4。

**三态分流**：**当前线（常规接管）**——目标宿主 = 0.3 线（rc.1 开发锚 + 同线 rc.2–rc.4 审计）。

## 阶段 1 · 现状盘点

### 机械初筛（legacy-diagnose.mjs，只读不复制）

exit 1：**P1×2 / P2×1 / P3×1 / review×7**（逐条判定见 takeover-report.md）。

- P1：无 git remote；无 release automation（`.github/` 缺席）——即 STATUS 挂账 D-2
- P2：package.json 无 repository 字段
- P3：空 catch 9 处（逐条人工核实为注释背书 best-effort，见报告）
- review×7：typert 运行时钉版 / client 构建覆盖命名 / entry 无 name 导出 / tag↔版本失同步 / 无 locale / ui-sidebar-browser 禁用行 / dsh.bundle.patch 数组形态

### 历史密钥扫描（scan-secrets.mjs）

**零命中**（935 blobs）。——`scan-secrets: no secret-looking content in history`

### 测试基线（clone 规程，$TMPDIR 全新 clone）

| 门 | 结果 |
| --- | --- |
| `pnpm install --frozen-lockfile` | ✓（9.3s，pnpm 11.23.0） |
| `pnpm typecheck` | ✓ |
| `pnpm build` | ✓（lib/index.js + lib/client.js） |
| `pnpm test` | ✓ **25 文件 / 395 用例全过**（1.6s） |

结论：**基线可复现、零缺陷项**。注：vitest 实跑 395 用例，README 写 392、CHANGELOG 写 413（grep 计数口径）——用例数三方不一致，入文档失真清单。

### git 健康面

| 面 | 值 | 判定 |
| --- | --- | --- |
| 默认分支 | `main` | ✓（模板 workflow 触发器兼容） |
| 远端 | **无** | ✗ D-2（OIDC/TP/provenance 全链不可用） |
| lockfile | `pnpm-lock.yaml`（v9.0）在档、frozen 安装通过 | ✓ 同步 |
| 构建物入库 | 无（lib/*.tgz 均 ignore） | ✓ |
| tag | 仅 `v0.1.0-beta.1`（2026-10-10 → d790bf1 旧提交） | ✗ D-3 失同步 |
| 工作区 | **携带 beta.21/22 未提交变更**：10 文件 +293/−81（CHANGELOG/STATUS/error-log/package.json/BookmarkManager/BrowserPlusBody/device-icons/styles/body.spec/styles.spec）+ 2 新增（session-09 文档、evidence 目录）；HEAD=4532560（beta.20） | 裁定项 1 |
| 提交纪律 | Conventional Commits、AI Bot 单作者、无 merge 噪声 | ✓ |

### 版本线（versioning §1a）

- `package.json` 0.1.0-beta.22 == CHANGELOG 最新条目 beta.22 ✓
- npm：**`dsh-browser-plus` 裸名已被占用**（见下）
- 历史 tag 不回补、不推送（本地 tag 永不推送纪律；裁定项 6）

### npm 生态面（2026-12-20 实查，显式官方 registry）

| 事实 | 值 |
| --- | --- |
| `dsh-browser-plus`@npm | **存在**：maintainer `particlelight <3427045937@qq.com>`；版本线 0.0.0-stage→0.5.0/0.5.1/0.5.2（2026-10-03 ~ 10-22）；GitHub `ParticleLight/dsh-browser-plus`（公开可达） |
| 与本仓关系 | **独立撞名**：本仓 2026-10-08 由 AI Bot 从零脚手架（T00），git 作者仅 `AI Bot`；npm 包描述为 CDP 共享浏览器（Electron 42.9.3），与本仓（接管侧栏 tab + 翻译 + 书签，Electron 44 线）架构不同 |
| 身份核验（versioning §1a 前置步） | 本机账号 maricgeer **不在** maintainers 列表 → **停**：非「落后待对齐」，禁按 registry 覆盖 → **改名/归属 P0 裁定**（takeover-report 裁定项 0） |
| 本机 npm 登录态 | agent shell 未登录（whoami E401）——手动首发本就须用户交互终端 |

### 依赖漂移面

- devDeps 18 项 `@deepseek-ai/dsh-*` 全钉 0.3.0-rc.1；npm 线已至 0.3.0-rc.4（同线）→ A4 断代审计裁决是否抬锚
- `@deepseek-ai/dsh-typert-protocol: 0.3.0-rc.1` 精确钉于 dependencies（ADR-006 翻译子系统 + manifest.spec 断言）→ 有意 format-guard，已核实记录

### 分发面（npm pack --dry-run）

- tarball：51 files / 82.6 kB / 335.7 kB unpacked；白名单 = lib 产物 + cordis.patch.yml + package.json
- description 真文案 ✓（列表回退面可用）
- 缺 locale/ 与 docs/plugin-page.*.md（B6 补装后白名单联动）

### 治理文档权威序（阶段 2 摘要）

STATUS.md 为权威：M-P0..M-P3.5 ✅、M-P4 实完未刷表、**M-P5 收口 v0.1.0 ⏳（本轮目标）**；挂账：D-2 发布链、D-3 tag 对齐、0.4 线上界收紧、门6 三小票。22 plans / 11 ADR / 21 session 记录齐备。
