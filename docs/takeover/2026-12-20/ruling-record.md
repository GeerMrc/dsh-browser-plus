# Ruling record — dsh-browser-plus 接管审核轮 2026-12-20

> 阶段 6 用户裁定落档。裁定输入：takeover-report.md §六（0–8）+ 追加项 9。
> 裁定方式：AskUserQuestion 三轮，2026-12-20，主会话接管审核（会话标识 sess_307161b8-81f8-4003-836c-2390c7cd6fac）。
> 计划批准前置三裁定（ExitPlanMode 批准，2026-12-20）：全链首发 v0.1.0 / 新建 GitHub 公开仓 / 上游同线审计+按需升级（A4 零命中→不升锚，已按此执行）。

## 裁定结论

| # | 事项 | 结论 | 依据摘要 |
| --- | --- | --- | --- |
| 0 | npm 包名（P0 撞名） | **A：scoped `@maricgeer/dsh-browser-plus`**（已验空 E404） | 裸名被 particlelight 占用（0.5.x 独立实现）；maricgeer 不在维护者列表，versioning §1a 禁覆盖他人线；scoped 保留语义名+明确归属。entry id / SETTINGS_ENTRY_ID 保留 `dsh-browser-plus`（宿主语义 ns=entry id）；ADR-004 修订「包名腿分离」 |
| 1 | beta.21/22 未提交变更 | **A：拆两笔提交**（R26 / E-14）+ 记账收尾笔 + 接管档案笔 | 历史可回溯，符合仓内惯例 |
| 2 | ui-sidebar-browser 硬禁用（ADR-001） | **A：维持 + B10 补对称验证** | 生产验证充分；真机补「禁用→官方 tab 恢复」证据 |
| 3 | 死旋钮 autoTranslateOnLoad | **A：删除** | 无读取点/无控件，plan-017 自认；0.x 阶段 patch 容纳 |
| 4 | tunables → Config 范围 | **B：仅可达性类**（auto 探测超时/探测缓存/三处并发） | 部署可变面优先；批参数/短标签维持常量，避免 Config 膨胀 |
| 5 | 未使用 devDeps | **A：14 项全删** + 刷 lockfile | 交叉验证全域 grep 逐项复核零引用 |
| 6 | 历史 tag v0.1.0-beta.1 | **A：保留本地 + 永不推送纪律** | 历史留痕；纪律落本记录与 STATUS：release.yml 上线后**永不 `git push --tags`**、永不推送 v0.1.0-beta.1（推送即触发发布管线） |
| 7 | 设置页风格偏差 | **A：ADR-012 记有意偏离**（即写即存 mutate per field；自绘 select） | ADR-009 基础上补记两偏差点+回看条件，零代码改动 |
| 8 | CHANGELOG 融合 | **A：CalVer 日常条目 + 版本式发布头**（`## vX.Y.Z — 日期`） | 最小扰动；四方一致锚点可机检（preflight 版本去重） |
| 9 | bp-debug-menu 调试后门 | **A：移除** | 生产路径逐次 localStorage 读+lint 不覆盖；冒烟需要时临时加回，不长期留存 |

## 版本号声明（versioning §5 第 9/10 项预登记）

- 本轮首发 **v0.1.0**（用户计划批准明示）。插件版本阶梯 0.1.x 与宿主 0.3.x 线 major.minor 不同（0.1 ≠ 0.3），无数值巧合；声明：**插件版本阶梯独立导出，非宿主版本同步**。
- 历史版本号占用核对：0.1.0 在本仓历史中未作为发布号使用过（beta 线为 0.1.0-beta.N 形态，与 0.1.0 release 语义不冲突）；npm 侧新 scoped 名无任何版本占用。

## 只读纪律解除白名单（阶段 6 → 阶段 7）

以下路径解除只读，按 dev-plan.md 任务执行；未列路径仍只读：

- `src/**`、`tests/**`、`scripts/**`（缺陷修复、死代码清理、文案、tunables、改名联动、门禁脚本适配）
- `package.json`（name/repository/engines 不动/devDeps 删/files/exports/版本）、`pnpm-lock.yaml`
- `cordis.patch.yml`（仅 insert `name:` 腿 → `@maricgeer/dsh-browser-plus`；`id:` 与官方行禁用行不动）
- `README.md`、`tsconfig.json`（paths）、`.gitignore`（补 `.env`）
- 新增：`docs/plugin-page.{zh,en}.md`、`locale/{zh,en}.json`、`.github/workflows/{ci,release}.yml`、`scripts/{release-preflight,scan-secrets}.mjs`、`docs/decisions/adr-012-*`
- `CHANGELOG.md`（接管批次条目 + v0.1.0 发布头）、`docs/STATUS.md`、`docs/decisions/adr-004`（修订注记）、`docs/sessions/`、`docs/evidence/`
- 仓根未跟踪历史 `*.tgz` 清理（58 个，构建产物被 ignore）
- git 操作：B0 三笔提交 + 接管档案提交 + 整改各任务提交；**禁止 `git add -A`、禁止推送任何历史 tag**

伴生改动预授权（小伴生在白名单内追加一行注记即可）：改名引发的测试断言联动、devDeps 删除引发的 lockfile 连带。

**伴生注记（B0，2026-12-20）**：裁定 1「拆两笔」执行时发现 R26 与 E-14/F-2/F-3/F-6 在 `src/client/view/styles.ts` 的单行 cssText 模板字面量内物理交织（`.bp-managerPanel` 宽度修复与管理器类重构同处一行），hunk 级拆分不可行，构造中间文件态等同伪造历史。调整为：一笔 `fix(r26+e14)` 代码提交（提交信息内分轮记账，沿仓内 folds 惯例）+ 独立 `chore(release)` 记账笔——裁定 1 的回溯性意图由分轮记账信息保障。

**伴生注记（B2，2026-12-20，裁定 5 修正）**：裁定 5「14 项全删」执行时 9 个测试文件收集失败——`@deepseek-ai/dsh-client-store` 的 lib 期静态导入 `zustand`/`immer`，`@deepseek-ai/dsh-client-ui-primitives` 静态导入 `anser`/`clsx`/`diff`/`mdast-util-from-markdown`/`mdast-util-gfm`/`micromark-extension-gfm`/`shiki`/`simple-icons`/`dsh-util-code-language`/`dsh-util-workspace-path`，而这些宿主包**均未在自身 dependencies/peerDependencies 声明它们**（宿主 app 运行时自供）。本仓 devDependencies 对这 12 项的实际角色 = **测试/typecheck 环境的供给声明**，非死依赖；深审与交叉验证的「零引用」判定只扫了本仓代码面，未覆盖宿主包转导导入面。修正：仅删 `mdast-util-math`、`micromark-extension-math` 2 项（全扫描零需要），其余 12 项恢复。教训沉淀：删 devDeps 前必须扫 `node_modules/@deepseek-ai/*/lib` 的转导导入（本仓代码 grep 零引用 ≠ 可删）。takeover-report §四 S2#8 相应修正为「2 项可删」。

---

## 完结标记（2026-12-20，Session 10 收官）

本 ruling-record 所辖接管流程**完结**：裁定 0–9 全部执行完毕并核销（核销台账 docs/evidence/2026-12-20-takeover/write-off-ledger.md）；B0–B10 整改 + C1–C4 发布链 + v0.1.0 闭环验收 ALL GREEN；挂账处置：D-2 核销、D-3 转 v0.1.1 起 tag 纪律、门6 三小票 F-1'/F-4'/F-8' 于 v0.1.1 批全清。后续发布纪律以 CHANGELOG 发布锚点与 release-preflight 门为准，不再回本记录补裁定；新的用户裁定自新记录起。

- 伴生注记（v0.1.1 批，2026-12-20）：6 语种 locale 扩展（ja/ko/fr/de/es/ru/pt/it 语言名键已有，正文文案仅 zh/en）经评估**不纳入 v0.1.1**（收尾打磨定位，双语面完整非缺陷）→ 登记为 v0.2.0 评估项（STATUS 当前位置块在案）。
