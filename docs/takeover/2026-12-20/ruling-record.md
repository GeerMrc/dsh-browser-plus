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

---

## 附：fleet-2026-12-20 审计处置记录（2026-12-21，B1+B2 只读核验轮 @ a875499）

> 外部 fleet 审计（dsh-plugin-standards S14 套件 want-list）的逐行处置落档；非新用户裁定，不重开上文完结标记所辖流程。核验全程只读 + 本记录一笔写入；`pnpm test` 25 文件 424/424 绿、真退出码 0（证据 fleet-2026-12-20-exec/browser-plus/01-pnpm-test.out）。**总结论：全部有意，NO-RELEASE（不升 0.1.2）。**

| 套件行 | 处置 | 证据 |
| --- | --- | --- |
| P0×2（0.2.2-rc.5 装不上） | 有意——套件钉旧宿主口径的产物 | `engines.dsh >=0.3.0-rc.1 <0.4.0`（package.json:97）+ dsh-app-boot peer 同区间（:51）；takeover-report §五 A4「准入不动」；write-off-ledger 订正段「P0×2 仅在套件钉旧宿主 0.2.2-rc.5 口径下出现…设计内」 |
| P3 空 catch 9 处 | 有意——计数=3 编译期注释体 + 6 个 CLEAR_SITE_DATA_SCRIPT 模板串内文本 | 9↔11 漂移=机械扫描 vs 人工清点口径差（takeover §八「P3-1 计数 9→11」在档）：机械 9 = url.ts:38、providers.ts:152/416（均注释命名理由）+ clear-site.ts:12,13,17,21,25,34（串内）；人工 11 另含 url.ts:32、controller.ts:271 两个控制流体 catch。无「无注释真空 catch」；P3-1 已核实记录维持（证据 02-empty-catch-census.txt） |
| review typert-protocol 运行时依赖 ×1 | 有意（ADR 在档，**含 placement**） | ADR-006（host 半 extends TypertRemoteService）+ tests/manifest.spec.ts:59-67 显式断言 `pkg.dependencies['@deepseek-ai/dsh-typert-protocol']`（placement+钉版双断言，注释载明「peer-only would rely on transitive hoisting」）+ takeover-report §二行 1；运行时导入 src/translate/service.ts:6、providers.ts:3 今日复核在场 |
| review README 语言集不对称（zh vs locale zh+en） | 有意——**在档裁定已找到** | docs/evidence/2026-12-20-takeover/write-off-ledger.md:25「有意：README zh-only，en 面由 plugin-page 双语卡承载（B6）」；fleet 审计「无裁定」结论系未搜 evidence/ 目录，撤回 gap 候选 |
| review locale 文案对账（人工确认） | 常设行——治理归属在档 | write-off-ledger.md:26（B3 六处修正 + B6 双语卡）+ gate-i18n.mjs 结构门（键齐/无死键/无散落 CJK）；准确性维度归人工常设 |
| review client 半区构建覆盖 | 已核实（维持） | scripts/build.mjs:71 写 lib/client.js（esbuild，entry src/client/index.ts:38，:72-75 头契约自检）+ gate-bundle.mjs 产物断言；takeover §二行 2 |
| review entry 无 inject 列表 | 有意——**在档裁定已找到** | write-off-ledger.md:24「apply 全程 ctx.inject 惰性…Cordis 合法形态；不补显式 []」+ src/index.ts:90-97 代码注释（:94「static inject only resolves for loader-mounted plugins」）；撤回 X1 无裁定候选 |
| review ui-sidebar-browser 禁用 | 有意（ADR-001） | adr-001-takeover-patch.md（T02 override 行）+ ruling-record 裁定 2「维持 + B10 补对称验证」 |
| review dsh.bundle.patch 非字符串 | 有意（合法） | 宿主 packages/boot/app-boot/src/profile.ts bundlePatchFiles 接受 `string \| string[]`（55-61 区段今日复核）；takeover §二行 7 |
| review client bundle id 为求值非字面 | **有意（本记录=fleet 要求的显式裁定）**：id 取自 manifest 包名（build.mjs:12 `PKG_ID = pkg.name` → :60 `id:` 头）=宿主共享 preset 对齐形态（fleet 同批 websearch 同型）；护栏=scripts/gate-bundle.mjs:53-57 动态断言（读 package.json 比对已构建 lib/client.js 的 `id:` 行逐字一致）+ manifest.spec.ts 三腿断言；与 write-off-ledger.md:27 既有「已核实」记录一致，扫描行维持 review 级常设 | 本行左列 |

诊断发射不变性：本轮零代码改动，legacy-diagnose 对本仓输出（含 P3 行 9 处与 P0×2）确定性地逐字节不变。
