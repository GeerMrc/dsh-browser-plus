# Testing — 手动协议与测试策略

> 单测（vitest）覆盖可纯化逻辑；桌面真实路径按本文件手动协议逐条执行并留证（截图/录屏/日志入 `docs/evidence/`）。

## 环境前置

- Node：`~/.nvm/versions/node/v22.23.2`（PATH 前缀）；pnpm 11。
- 桌面应用退出状态（desktop profile 变更前置）。
- dsh CLI：`/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh`。
- 桌面应用**无文件日志面**（~/Library/Logs/DeepSeek Harness/ 空，Session 03 阶段 5 实证）——"日志无报错"类验收改用口径：主进程存活 + DiagnosticReports 无崩溃记录。

## 环境纪律（E-1 预防）

- 开发循环中每次内容变更必须 `npm version <patch-alpha+1> --no-git-tag-version` 后再 `pnpm pack`（同版本 file: tarball 不会更新安装副本）。

## client bundle 的 Node 冒烟等价式（module 型包不能直接 require）

```bash
node -e "global.window={__ModuleLoader__:{load(m){global.__m=m}}}; eval(require('fs').readFileSync('<lib/client.js 路径>','utf8')); const m=global.__m; const exports=m.factory(()=>({})); console.log('id ok:', m.id==='dsh-browser-plus', 'exports:', Object.keys(exports), 'inject:', exports.inject)"
```
预期：`id ok: true`、`exports: [ 'apply', 'inject' ]`、`inject: [ 'slots', 'locale', 'sidebarRight', 'sidebarRightTabs' ]`

## 协议清单（随分期扩充）

### T01 安装加载（R2 前半）

1. `pnpm build && pnpm pack` → 产出 tarball。
2. `<dsh-cli> plugin --profile desktop add <tarball 路径>`（命令原文入 evidence）。
3. 启动 DeepSeek Harness → Plugins 页显示 dsh-browser-plus（name/version/description）。
4. 右侧栏出现 Browser tab 为我们的实现（extension 带 in force）。
5. Cmd+T → 打开我们的 tab（经官方 browser.new kind 派发；browserPlus.new 处于降级未注册态）。

### T02 接管双向（R2 后半/R3/R4）

1. cordis.patch.yml 追加禁用行 → 重新 pack/add → 官方行禁用，Cmd+T 宿主=browserPlus.new；改键面板（Cmd+/）出现 browserPlus.new。
2. `<dsh-cli> plugin --profile desktop remove dsh-browser-plus`（或等效）→ 官方浏览器恢复。
3. sanitizeProfile 演练（命令原文入 evidence）→ Plugins 页重启用 → 接管恢复。

### T03 preflight（R6）

1. 绿：正常 add 输出 peer 兼容通过。
2. 红：构造不匹配 peer range 的包 → preflight 拒绝。

### 02-a 桌面协议（R4 路径；plan-002 矩阵的执行载体见下方偏差记录）

1. 装版（alpha.4+）后打开 Browser tab，输入 `example.com` 回车 → 页面加载、标题/URL 显示。
2. 再输入第二站点导航 → 回退/前进可用性随历史变化；重载刷新当前页。
3. 隐藏右侧栏再展开（keepMounted）→ 页面保留不重建。
4. 输入不存在的域名（如 `nonexistent-xyz-test.example`）→ 失败文案（role=alert）显示，工具不崩溃。
5. （正向防御）页面内点击 `javascript:` 类链接或被主进程拦截的目标 → 地址不变。
6. 重启应用 → Browser tab 显示"上次页面：〈标题〉"与恢复按钮，点击后加载。

> **偏差记录（2026-10-08，plan-002 验证矩阵修订）**：R4 的交互路径执行载体由"阶段 3 执行侧截图/日志"调整为"阶段 5 用户冒烟清单逐条勾选留证"——本会话终端无屏幕录制权限（Session 01 已证），自动截图不可行；R4 断言集不变，脚本化面（安装落位/产物一致性/应用存活）已在 evidence/T13.5.md 留证。此偏差随阶段 2.5 已批计划作计划内微调留痕（验收标准不变）。

### P1 13 面对标表（T16 定稿）

| 官方面 | 我方 spec | 状态 |
|---|---|---|
| url | tests/browser/url.spec.ts（14） | ✅ |
| store | tests/browser/store.spec.ts（6） | ✅ |
| controller | tests/browser/controller.spec.ts（7） | ✅ |
| workspace | tests/browser/workspace.spec.ts（4） | ✅ |
| electron-frame | tests/browser/electron-frame.spec.ts（10） | ✅ |
| electron-lifecycle | tests/browser/electron-lifecycle.spec.ts（5） | ✅ |
| harness（共享） | tests/browser/electron-harness.ts | ✅ 镜像 |
| browser-frame | tests/browser/frame.spec.ts（2） | ✅ |
| browser-body | tests/browser/body.spec.tsx（12） | ✅ |
| browser-title | tests/browser/title.spec.tsx（2） | ✅ |
| apply.client | tests/browser/apply.client.spec.ts（9） | ✅ |
| apply.host | tests/host.spec.ts（3） | ✅ |
| browser-navigation | — | ⛔ 豁免（L-5 wontfix：BrowserNavigation 仅 iframe 载体消费，desktop-only 产品线不迁） |

### T25 对照截图规程（新增 UI 必过；正本 docs/evidence/T25-style-parity.md）

1. 触发面=任何新增/改动的可视 UI（类名新增或 cssText 规则变更）；自动面先过 styles.spec token 白名单+块数断言。
2. 官方侧取像：移除/禁用我方 bundle 行 → 官方对应面截图 → 恢复装版（web 端豁免——官方行默认禁用）。
3. 并排对照图入 docs/evidence/ 对应任务节；视觉主观面用户勾选；偏差按 error-log 四段式登记。
4. 执行者=用户侧（终端无屏幕录制/截图权限，R4 偏差口径）。

### T24 语言切换运行时协议（用户侧执行，免重启验收）

1. 装版 alpha.7+ 后，DSH 设置 → 通用 → 语言：zh↔en 切换（不重启应用）。
2. 插件全部 UI 文案即时跟随：浏览器工具栏按钮 aria/title（后退/前进/重载/外部打开）、失败条、恢复卡、右键菜单条目、设置 section「浏览器增强/Browser Plus」nav 与行文案、Cmd+/ 快捷键面板三命令 label。
3. 截图对比：zh 与 en 各一张全 UI（工具栏+右键菜单+设置 section+快捷键面板），入 docs/evidence/T24-i18n.md。
4. 偏差登记：任何需重启/不跟随的面记入 evidence 并按 error-log 四段式处置。

### T20/T21/T22/T23 用户冒烟项

见 docs/evidence/ 对应任务节与 Session 03 收尾清单（本文件为协议正本，逐条勾选留证）。

### P3 翻译链用户冒烟协议（Session 04 起；装版 alpha.11+）

前置：合并复测清单（evidence/smoke-03-hotfix.md「alpha.10 正式复测合并清单」节 C1-C16）与本节翻译链项一并执行。

1. **全文翻译**：Browser tab 打开一个英文站点（如 example.com 以外的真实内容页）→ 工具栏翻译图标点击 → 三态观察（busy→已译+「文」角标）→ 右键菜单「翻译为简体中文」等价触发 → 快捷键 ⌘⌥T 等价触发（三路径收敛，同一 tab 一次只译一次）。
2. **还原**：已译态点图标或菜单「还原原文」→ 原文恢复。
3. **双语模式**：设置 section 翻译模式切「双语」→ 新开 tab 或重新翻译 → 原文+译文并列（span 注入）；模式切换往返（已译页在两种模式间迁移，无二次翻译等待）。
4. **自动重译**：已开启翻译的 tab 导航新页面 → 自动重新翻译（无需再点）。
5. **目标语言**：设置切目标语言（auto/显式）→ 新翻译即生效；「随系统语言」跟随 DSH 语言设置。
6. **供应商**：默认 google-free 免 key 可用；切 deepl 无 key → 错误分类提示（invalid-key 面）；有 key → 真实翻译。
7. **重启保留**：改设置（模式/语言/供应商）→ 重启应用 → 设置保留（profile cordis.patch.yml diff 留证）；已开启翻译的 tab 重启后恢复加载并自动重译。
8. **真实站点矩阵**：5 个站点（含 2 个 SPA，如 news/social/docs 类）全文前后截图 + 双语截图 + 模式切换录屏（R4 偏差口径：用户侧执行，入 evidence/T31-T32.md 或新建节）。
9. **可选 dev-profile**：C16 项（第二 profile 建制实测，非阻塞）。

## 纪律

每条勾选留证；命令原文 + 实测输出入 evidence；失败按 error-log 四段式登记。
