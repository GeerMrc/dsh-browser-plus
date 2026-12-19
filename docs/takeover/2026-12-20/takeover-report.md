# Takeover report — dsh-browser-plus 接管审核轮 2026-12-20（差距报告）

> 输入：legacy-diagnose 机械初筛 + 两轮独立深审（仓盘点 / src+client 逐文件质量深审）+ A4 断代面审计。
> 程序：takeover-review 阶段 3–5。分级：P0（阻断发布/装不上）> P1（指导有错/门可绕过）> P2（未达标准）> P3（小问题）> review（人工核实后升档或降「已核实记录」）。

## 一、分级缺口清单

### P0-1 · npm 裸包名已被第三方占用（新发现，阻断首发）

- **现象**：`npm view dsh-browser-plus` → 0.5.2 线，maintainer `particlelight <3427045937@qq.com>`，GitHub `ParticleLight/dsh-browser-plus`（公开）。
- **证据**：npm registry JSON（versions 0.0.0-stage/0.5.0/0.5.1/0.5.2，2026-10-03~10-22）；本仓 git 作者全量仅 `AI Bot`（2026-10-08 T00 从零脚手架）→ 独立撞名，非同源。
- **身份核验**（versioning §1a 前置步）：本机账号 maricgeer 不在 maintainers 列表 → **禁按 registry 对齐，禁覆盖他人版本线**。
- **影响面（改名时联动，交叉验证补全）**：① `cordis.patch.yml` insert `name`（= 新包名；`id` 保留 dsh-browser-plus）；② client bundle 注册 id（`scripts/build.mjs:9` PKG_ID / 工厂 id，第三腿 = 包名逐字）；③ npm TP 三元组；④ `package.json` name + repository.url；⑤ `README.md:1,24`（标题与安装命令——**撞名期间 `dsh plugin add dsh-browser-plus` 装的是第三方包**，直接用户面误导）；⑥ `tsconfig.json:14` paths 映射；⑦ 按包名断言的测试（`tests/manifest.spec.ts:11,85-86`、`tests/remote-descriptors.spec.ts:23,27`、`tests/browser/apply.client.spec.ts:355`——可当改名机械护栏）。另涉本仓**四串纪律**（ADR-004：包名/行 id/section id/locale namespace，前三相等）——entry id 与 SETTINGS_ENTRY_ID（ns=entry id）可保留 `dsh-browser-plus`，ADR-004 需修订注记「包名腿分离」。
- **处置**：裁定项 0（用户裁定：scoped 改名 / 换裸名 / 确认 particlelight 归属）。**任何候选名先 `npm view <名> --registry https://registry.npmjs.org` 验空**（`dsh-browser-suite` 即实测已被占）。

### P1-1 · 无 git remote（= 挂账 D-2）

OIDC/Trusted Publisher/provenance 整条自动发布链不可用。处置：Phase C 建公开仓（用户已裁定新建）。

### P1-2 · 无 release automation（`.github/` 缺席）

npm 随 tag 自动发布无承载。处置：B7 补装 ci.yml + release.yml（标准档）+ preflight/scan-secrets 脚本。

### P2-1 · package.json 无 repository 字段

TP 校验 repository.url 与 GitHub 仓精确匹配。处置：B7 补（owner 确认后）。

### P3-1 · 空 catch 11 处（逐条人工核实，非吞错）

`url.ts:32,38`（非法输入拒绝语义）、`providers.ts:107`（best-effort body 读）、`providers.ts:369`（探测失败轮换）、`clear-site.ts` ×6（`:12,13,17,21,25,34` guest 页内 best-effort，设计使然）、`controller.ts:277`（guest 已亡）。**全部有控制流/注释依据**——降「已核实记录」，不改（DSH 规范「空 catch 命名错误与理由」：guest 页脚本 catch(e){} 形态保持，host 侧已注释背书）。

## 二、review 项核实结论（升档 / 降「已核实记录」）

| 初筛 review | 核实结论 | 依据 |
| --- | --- | --- |
| typert-protocol 运行时钉版 | **已核实记录**（有意 format-guard） | ADR-006 翻译子系统 + `tests/manifest.spec.ts` 依赖钉版断言；wire 契约随宿主线精确对齐是设计选择 |
| client 半区构建/检查覆盖 | **已核实记录**（自定义 build.mjs：esbuild client bundle + 工厂契约 + `gate-bundle.mjs` 产物断言 + 单 typecheck 罩全树） | `scripts/build.mjs`；`scripts/gate-bundle.mjs`；tsconfig include src+tests。CI 命名适配（`--if-present` 步对齐仓内实际脚本名）归 B7 |
| entry 无 `name` 导出 | **小缺口 → B4 补**（契约 §1 function 形态列 name 于 named exports；生产可跑但补齐无成本） | `src/index.ts` 仅导出 Config/apply |
| tag↔版本线失同步 | **= 挂账 D-3 → 裁定项 6** | tag 仅 beta.1；HEAD=beta.20 + 工作区 beta.21/22 未提交 |
| 无 locale/*.json（列表回退） | **缺口 → B6 补装**（用户诉求详情页） | 详情页/列表双回退 package.json |
| patch 禁用运行时行 ui-sidebar-browser | **有意偏离（ADR-001 在档）→ 裁定项 2** | 非 ui-settings-* 纯编辑面；接管-交还对称性靠 patch 层装卸实现（禁用插件 → patch 层移除 → 官方行恢复，待 B10 真机对称验证） |
| dsh.bundle.patch 数组形态 | **已核实记录（合法）** | 宿主源码 `packages/boot/app-boot/src/profile.ts:55-61` `bundlePatchFiles` 明确接受 `string \| string[]` |

## 三、契约核对（阶段 3 审计态三断言）

- ① insert 信封：✓（`- insert:` + `[{id, name}]`）
- ② disabled 行归属：自有行 desktop 门控（`!!js` 合法位）+ `ui-sidebar-browser`（有意偏离，见上）
- ③ 三腿一致：✓（package.json name == patch insert name == build.mjs `PKG_ID`，逐字）
- peer 双声明：✓（cordis ~4.2.0、dsh-app-boot 区间，devDeps 均有副本）
- 注入三类违规：**零命中**（无 agent/pre-step、无 kind:'user'、无 runtime-context；grep 命中均为翻译供应商 HTTP 参数）
- 分发面：51 files 白名单干净（无治理文档泄漏）；B6 后需复核

## 四、深审缺陷清单（独立代码深审，S1–S9 摘要）

### S1 功能性风险（→ B1，TDD）
1. `src/client/view/BrowserPlusSettings.tsx:340,351` — viewport 尺寸行以 `translate !== undefined` 为渲染门（错门；form 缺 translate 节时尺寸行静默消失）；现有测试 mock 恒含 translate 默认值未暴露
2. `src/client/index.ts:96-116` — 三个设置订阅（display/translateEnabled/viewport watcher）不经 effect、无卸载反订阅（重载/HMR 泄漏）
3. `src/client/remote-translate.ts:152-161` — await 后注册竞态 + `wired` rejection 分支静默吞错（无日志无状态面）

### S2 死代码 / 未使用（→ B2，按裁定 3/5）
4. 死旋钮 `autoTranslateOnLoad`（`src/index.ts:14,50`、`BrowserPlusSettings.tsx:14`；plan-017 自认遗留）
5. 死沙箱接缝 `BrowserPlusSandboxControl`/`sandboxEnabled`（`src/client/browser/frame.ts`）
6. 死参数 `isolated`（`controller.ts:563,588`；运行时调用点不传）
7. `clampFlyoutRect` 仅测试引用；运行时 `BrowserPlusBody.tsx:87` 内联硬编码与 `browserPlusMetrics`（styles.ts:88-90）漂移风险
8. 未使用 devDeps **14 项**（交叉验证全域 grep 复核）：`anser`、`diff`、`immer`、`mdast-util-from-markdown`、`mdast-util-gfm`、`mdast-util-math`、`micromark-extension-gfm`、`micromark-extension-math`、`shiki`、`simple-icons`、`zustand`、`clsx`、`@deepseek-ai/dsh-util-code-language`、`@deepseek-ai/dsh-util-workspace-path`——代码零引用（唯一「命中」为 `bookmarks.ts:146` 注释提及 immer，非导入）

### S3 文案/文档腐化（→ B3）
9. locale 过期文案 **6 处**（zh 3 + en 3）：zh `locales.ts:6,12,15`；en `:125`（guide.description）、`:131`（about.description）、`:134`（translate.description）——「后续版本启用」类表述与 M-P3/M-P4 已收官状态不符
10. README 失实：兼容段「≥0.2.2-rc.5（Electron 44）」vs engines 0.3.0-rc.1 区间；用例数 392 vs 实跑 395 vs CHANGELOG 413（三方不一致）；patch 行为描述把 `disabled: !!js` 写成代码行为
11. `definition.ts:2-3` 误导注释（宣称 priority band 接管，代码未设 priority）

### S4 调试残留（→ B4）
12. `BrowserPlusBody.tsx:285` — `localStorage.getItem('bp-debug-menu')` 生产路径 console.warn 后门

### S5 吞错（→ B1#3 覆盖）
13. `remote-translate.ts:161` 唯一无依据吞错点（同 S1#3）

### S7 重复/漂移（→ B4）
14. provider 联合字面量手抄 5 处（`controller.ts:21`、`engine.ts:18,27`、`remote-translate.ts:50,70`、`translate/settings.ts:26`）未复用 `TranslateProviderId`
15. 孤儿/堆叠 JSDoc ×4（`controller.ts:259-270`、`bookmarks.ts:230-233`、`electron/frame.ts:62`、`menu.ts:37-43`）
16. `providers.ts:325` 字面 5 与 `GOOGLE_CONCURRENCY` 平行

### S8/S9 结构（→ 裁定 4）
17. 自造 `{code,message}` 错误形状 vs 宿主 HarnessError 体系（RemoteError 侧已 typed 完备；客户端引擎/控制器为本地形状——评估是否需对齐，默认维持+记录）
18. tunables 硬编码：auto 探测超时 2500ms/缓存 5min、并发 5/5/2、批参数 25/7000/50/10/2000/120s、书签短标签 10 字符——部署可变性存疑（大陆可达性场景探测超时/并发是典型用户诉求）→ 裁定 4 定范围
19. settings aria-label 复用组名键（`settings.group.viewport`）语义应为对象键（→ B4）

### 测试缺口（→ B1/B4 随修随补）
- 「form 缺 translate 节」渲染盲区（S1#1 的潜伏温床）；`mountBrowserPlusTranslate` rejection 路径；`clearSiteData`/guest 脚本负路径；订阅卸载语义；README/CHANGELOG/实跑用例数对账

## 五、A4 · 断代面审计（0.3.0-rc.1 → rc.4）

**结论：零漂移，无需适配清单为空。**（独立审计代理，tag 对 `dsh-v0.3.0-rc.1..rc.4` 全区间 diff 复核）

- 插件消费的 11 个宿主包（store/ui-slots/ui-dockkit/ui-primitives/ui-sidebar-right/ui-settings/shortcuts/typert-protocol/api-remotes/api-workspace-controller/locale）rc.1→rc.4 源码变更总计 **1 处注释修改**（ui-settings client index 持久化策略注释），API 面（类型/签名/运行时成员）零变化。
- Electron 桥 `protocolVersion: 1`（apps/desktop/src 全目录零 diff）；`Menu` `anchorPoint` 形态逐字未变（**R22 类断代不复现**，rc.4 `Menu.tsx:249` 与插件用法 `BrowserPlusBody.tsx:512,537` 匹配）；tab-registry priority band、`ConfigForm.mutate`、shortcuts catalog、typert Remote 错误面、`$mount` 逐项核实无变化。
- 官方 upgrade-guide 在 rc.4 仅含 rc.1/rc.2 条目，rc.2 主题（chat-tools/CUA）不触及插件消费面。
- **处置**（依用户既定裁定「同线审计+按需升级」，零命中 → 不动）：devDeps/dependencies 锚维持 0.3.0-rc.1（与本机宿主实测线一致）；`engines.dsh >=0.3.0-rc.1 <0.4.0` 已覆盖整条 0.3 线（含 rc.4），准入不动。审计结论归档备查；0.4 线出现时按 E-13 收紧上界。

## 六、待用户裁定项（A6 输入）

| # | 事项 | 选项 | 默认建议 |
| --- | --- | --- | --- |
| 0 | **npm 包名**（P0） | A scoped `@maricgeer/dsh-browser-plus`（已验空可用）；B 新裸名（实证可用例：`dsh-browser-tab`/`dsh-browser-pro`/`dsh-browser-extra`/`dsh-viewport-browser`，均可，选定前再验空一次）；C 用户确认拥有 particlelight 账号（则走版本线对齐裁定） | A（保留语义名+明确归属；entry id 可留 dsh-browser-plus，ADR-004 修订为包名腿分离） |
| 1 | beta.21/22 未提交变更提交策略 | A 按仓内惯例一笔 `fix(r26+e14)` + release 记账；B 拆 R26/E-14 两笔 | B（历史可回溯） |
| 2 | ui-sidebar-browser disabled 维持（ADR-001） | A 维持 + B10 真机对称验证补证；B 改造为 priority 接管 | A（现状生产验证充分） |
| 3 | 死旋钮 autoTranslateOnLoad | A 删除（Config 字段+重置列表）；B 实装自动翻译 | A（plan-017 已自认死旋钮） |
| 4 | tunables → Config 范围 | A 全量入 Config；B 仅可达性类（探测超时/缓存/并发）；C 不动 | B（用户可感知的部署变量优先） |
| 5 | 未使用 devDeps 11 项 | A 删除+刷 lockfile；B 保留 | A |
| 6 | 本地历史 tag v0.1.0-beta.1 | A 保留本地、记「永不推送」纪律；B 删除 | A（历史留痕） |
| 7 | 设置页风格偏差（即写即存 mutate vs 官方 SettingsForm；自绘 select） | A 落 ADR-012 记有意偏离；B 改造对齐官方 | A（ADR-009 已有基础，补记两偏差点） |
| 8 | CHANGELOG CalVer 式样 × 版本式发布头融合 | A 保持 CalVer 条目 + 追加 `## v0.1.0` 版本式发布头（四方一致锚点）；B 全量改版 | A（最小扰动） |

## 七、技术债登记（挂账，不阻断）

- 0.4 线上界收紧（宿主 0.4 出现时 `includePrerelease` 放行 rc，须收紧 `<0.4.0`——CHANGELOG E-13 在档）
- 门6 三小票（F-1' root 拼写期 / F-4' bar 截断 / F-8' 可访问名）
- 语言覆盖：正式宿主卡 8 语言 vs 本插件 zh/en（其余回退 en）——发布后可增量
- `remote.models` 无类型面 as 转型（上游类型漂移无编译保护；官方消费先例同型）
- `dsh.client.inject` 含未被消费的 `@deepseek-ai/dsh-client-ui-session`（manifest.spec 刻意断言、历史有据；与 A4 消费清单 12 vs 11 不对账）——必要性待问询或列待清冗余（交叉验证新发现）
- `.gitignore` 缺 `.env`（当前零 process.env 读取无现实泄漏；公开仓前补一行成本为零——交叉验证新发现）
- `scripts/lint.mjs:2` 注释自述与规则不符（实际仅禁 log/info/debug，warn/error 放行）——注释收窄（交叉验证新发现，B3 顺手）
- 仓根 58 个历史 .tgz（git 零跟踪、被 ignore；公开/移交前清理避免误判——交叉验证新发现）
- `.session-start` 与 docs/ 治理文档含本机路径细节（非密钥；公开仓 Phase C 前脱敏过一遍——交叉验证新发现）

## 八、交叉验证记录（A5）

- 裁定：**需修订后可 → 修订已完成**（小修不回炉：P3-1 计数 9→11、S2#8 11→14 项、S3#9 补 en :125/:131、裁定项 0 示例名换实证可用候选 + 验空步骤、P0-1 影响面补 README/tsconfig/测试三腿、技术债补 4 条）。
- 实质面：全部分级项、review 结论、S1–S9 抽查、契约断言、P0-1 撞名事实**证据成立、无曲解、无擅自升降级**。
- 正面确认（交叉验证）：地址消毒（http/https 白名单+凭据拒绝+应用源阻断+16KB 上限）、翻译注入全走 nodeValue/textContent（全树零 innerHTML）、外链 window.open noopener+noreferrer——不可信输入面处理良好。
