# 冻结副本（origin plan，非活 plan）

> 本文件为 2026-10-08 定稿计划 v1.0 的原文冻结副本（正本：/Volumes/IPFSJK/Zcode/reports/dsh-browser-analysis/dsh-browser-plus-开发实现计划.md）。
> 活 plan 自 001 起（docs/plans/2026-10-08-001-p0-foundation-plan.md）。修订不回写本文件。

---

# dsh-browser-plus 开发实现计划（定稿 v1.0）

| 项 | 值 |
|---|---|
| 项目 | `dsh-browser-plus` — 出仓第三方 Cordis 插件，安装即接管 DSH 桌面客户端内置浏览器 |
| 独立目录 | `/Volumes/IPFSJK/Zcode/dsh-browser-plus/`（全新独立 git 仓库；**禁止引用任何既有本地插件-浏览器项目经验**，全部设计仅源自 DSH 仓库只读调研） |
| 目标 DSH 版本 | 0.2.0-rc.2（peer 真实 semver range 含 prerelease；devDeps 精确钉版，npm `next` dist-tag） |
| 计划版本 | v1.0（2026-10-08 定稿，已经 R2 二次审核 + X1 攻击审查 + X2 完整性确认三重独立验证） |
| 审核记录 | R2 GO-WITH-CONDITIONS；X1 12 项修正全部吸收；X2 13 项补充全部吸收。逐条映射见 §9 |

---

## 0. 四串纪律（贯穿全计划，X1-M1）

同一个插件涉及四个不同角色的字符串，任何一处写错都会静默失效或直接抛错：

| 角色 | 值 | 用途 | 写错后果 |
|---|---|---|---|
| npm 包名 | `dsh-browser-plus` | patch insert 行的 `name`（Loader 模块解析）、`__ModuleLoader__.load({id})` 的 id、`dsh.client.inject` 数组元素 | 模块解析失败/加载失败/注入边静默失效（system.ts:268-271 查不到即跳过） |
| patch 行 id | `dsh-browser-plus` | entry 唯一键、**settings namespace**（configForms.get 的参数）、plugin-manager 开关目标 | settings 表单永远 unavailable（无报错） |
| settings section id | `browser-plus` | `settings.section` slot 注册 id + nav 展示 | nav 过滤错乱 |
| locale namespace | `browserPlus` | `ctx.locale.register` / `LocaleNamespaceMap` 增强 | t() 解析失败 |

## 1. 立项定义

- **目标**：接管内置浏览器（kind `'browser'`），MVP = 核心浏览 parity + 网页翻译（全文/双语）+ 显示尺寸模式（自由/Mobile/Pad）+ 地址栏聚焦 + 快捷键 + 设置页 section + 双语 i18n。
- **非目标（MVP）**：Web(iframe) 形态翻译/右键（跨源不可行；官方浏览器 web 端本就默认禁用）；触摸仿真/设备度量覆写（主进程 API）；模型可见工具（元素选择进 session 属后续版本，见 T55 预留）；翻译代理服务自部署。
- **范围裁剪（决策项 D10，推荐已确认待用户最终确认）**：MVP 锁 desktop profile。依据：用户需求全部以桌面客户端为对象；官方行 web 端默认禁用；接管补丁禁用官方行对 web 无实际损失。
- **默认值规格（X2-D2，验收硬项）**：翻译功能默认启用（enabled=true）；**不自动翻译**（autoTranslateOnLoad=false，仅显式触发）；默认模式=全文翻译；默认目标语言=随 DSH 系统语言（zh→zh-CN，en→en，用户可覆盖）。

## 2. 关键决策（ADR 预登记，编号即未来 docs/decisions/ADR-000x）

- **ADR-0001 接管方式**：包自带 `dsh.bundle.patch: ['./cordis.patch.yml']`（bundle 层，安装时 append 到 bundles 列表末尾，晚于 web-app 层 → override 生效，profile-plugins.ts:104-124）。patch 内容：`- insert: [{id: dsh-browser-plus, name: dsh-browser-plus}]` + `- id: ui-sidebar-browser\n  disabled: true`（**override 行不得带 `name`**，带错即静默跳过，vendor/include/src/index.ts:115-118）。我们的行带 `disabled: !!js "ctx.get('profileContext')?.name !== 'desktop'"`（desktop 启用，其余禁用）。卸载/移除 bundle → 官方行自动恢复。
- **ADR-0002 恢复运维语义**：桌面崩溃恢复 `sanitizeProfile` 会把用户层 cordis.patch.yml rename 为 `.bak-*` 并把 bundle 列表重置为模板（profile-sanitize.ts:18-40；installed 依赖保留）→ 我们的 bundle 会移出激活列表，需经 Plugins 页一键重启用。此为已知运维路径，写入用户文档；patch 放包内 bundle 层（不放用户层）正是为了让恢复后可经 Plugins 页找回。
- **ADR-0003 client bundle 自建契约**：产物钉死 `lib/client.js`（exports['./client'] 指向它）；CJS 闭包，banner/footer 逐字复刻官方（`window.__ModuleLoader__.load({ id: 'dsh-browser-plus', factory: (require) => { var module = { exports: {} }; var exports = module.exports; … return module.exports; } });`，tsdown.client.ts:604-625 为 ground truth）；`load` 第三参数 `chunk` 仅在需要 `require.async` 动态 chunk 时使用（MVP 不用动态 chunk）；运行时 require 仅限 baseline 9 specifier **整串精确匹配**：`react`、`react/jsx-runtime`、`react-dom`、`react-dom/client`、`@deepseek-ai/cordis`、`@deepseek-ai/dsh-client-store`、`@deepseek-ai/dsh-client-ui-slots`、`@deepseek-ai/dsh-client-ui-primitives`、`@deepseek-ai/dsh-client-ui-dockkit`（platform.ts:8-14）；其余依赖全部内联；跨包（ui-sidebar-right/locale/shortcuts 等）仅 `import type`（构建期擦除，运行时零依赖）；**自建构建必须带 purity 自检**（产物中断言不存在 baseline 以外的裸 require 跨包 specifier——仓内 gate 不适用于出仓产物）；同一包名只允许一个 Loader 行。
- **ADR-0004 插件双面结构**：同一 Loader 行双面（host 面经包 main `lib/index.js` 提供 Config/apply/翻译服务；client 面经 `./client` 提供全部 UI）。host 半：`export function apply(ctx)` + `export const Config = z.object({...})`（`@deepseek-ai/schemastery`，用户可编辑字段 `.volatile()`；被 patch 插入的行会被 SettingsForms 遍历到，settings/src/index.ts:302-332）。client 半：`export const inject = ['slots','locale','sidebarRight','sidebarRightTabs']` + `export function apply(ctx)`，shortcuts/workspaces 用惰性 `ctx.inject(['shortcuts'],...)`（对齐官方 ui-sidebar-browser/src/client/index.ts:40,46,98）；包级 `dsh.client: { platform: 'web', inject: ['@deepseek-ai/dsh-api-workspace-controller','@deepseek-ai/dsh-client-ui-sidebar-right','@deepseek-ai/dsh-client-ui-session'] }`（**包名数组**，对齐官方 package.json:31-40）。
- **ADR-0005 tab kind 复用**：注册 kind `'browser'`（multiple:true，priority 缺省=extension 带进 force）；在自有包内做 `SidebarRightTabParamsMap` 的 `browser: { url?: string }` 类型增强（identical 重复声明合法）；收益：ui-chat 链接"侧栏打开"按 kind 探测无感切换到我们（apply.ts:129-130,229-230）。
- **ADR-0006 翻译子系统**：host 半翻译服务 `class BrowserPlusTranslateService extends TypertRemoteService`（自动被 Gateway 发现，api/gateway/src/index.ts:328-346；范例提供侧 packages/boot/plugin-manager/src/index.ts:176-184）；client 半 `ctx.inject(['remote'], ...)` + `ctx.remote.$mount({package, descriptors})` 手写 descriptors（`TypertRemoteContribution` 见 typert/protocol/src/types.ts:424-429）。**硬约束：第三方 namespace 无 forwarded events**（API_REMOTE_FORWARDED_EVENTS 白名单封闭）→ 纯请求/响应（翻译进度用批量分页轮询，不做推送）。注入通道：`executeJavaScript` 提取→host 翻译→回注（不在 guest 内发网络请求，绕开目标站 CSP connect-src）。供应商抽象：默认 `google-free`（host 半 Node fetch，零 key；限流/ToS 风险已登记 R4），可选 `deepl`（用户 key；明文存 profile patch 的风险在设置页文案显式提示）。
- **ADR-0007 快捷键策略**：默认键按 platform 显式声明。`browserPlus.new`：desktop 三平台 primary+T（官方行禁用后空闲；官方被用户重新启用时注册冲突 → 我们的注册包 try/catch 降级为不注册并依赖官方 `browser.new` 的 kind 派发——仍打开我们的 tab）。`browserPlus.translate.toggle`：desktop 三平台 primary+alt+KeyT。`browserPlus.viewport.mode`：desktop 三平台 primary+alt+KeyM。**约束：desktop:linux 保留表禁 primary+{C,V,X,Z,Y,Q,H}**（configuration.ts:95-112），KeyT/KeyM 不在保留表。全部默认键在 T22 以官方全量盘点+冲突矩阵复核，registry fail-loud 为最终门。
- **ADR-0008 持久化**：`defineStore({ persist: 'dsh.browser.plus.v1', ... })` + slots 注册（对齐官方 store.ts:20-35 路径；**实际 localStorage key 由引擎拼为 `dsh.browser.plus.v1.<sessionId>`**，插件不手拼）。store 包导出面为 `defineStore`/`createSnapshotStore`。读取端容错 undefined（rehydrate 无 schema 校验）。
- **ADR-0009 设置页接入**：注册 `settings.section`（id `browser-plus`，order 17——该 order 在 settings.section 空闲；注意 settings.general.item 的 17 已被 link-opening 占用，不同 slot 无冲突）。这是对仓库惯例（第三方 feature 插件走 Plugins 页 `plugins.item`）的**有意偏离**，依据用户明确要求"在 DSH 设置页面引入"。设置行组件复刻 `PreferenceRow` 模式（14/22 标题 + 12/18 描述 + 16px 0 padding + 0.5px 分隔线 + 36px 控件，仅用 `--dsw-alias-*` token）。configForms 走 `whileServed(['dsh-browser-plus'], ...)`（namespace=行 id）。
- **ADR-0010 独立性红线**：本立项禁止参考/复制/引用任何既有本地"独立插件-浏览器"项目实现与经验；设计输入仅有 DSH 官方仓库（只读调研产物）与 Electron 公开文档。执行期每阶段审核含此项检查。

## 3. 包结构（对齐 voice-input-bundle 形状，X1-M12）

```
dsh-browser-plus/
  package.json        # name: dsh-browser-plus；description（Plugins 页展示必需）
                      # exports: {".":"./lib/index.js", "./client":"./lib/client.js", "./types/*":"./lib/types/*", "./cordis.patch.yml":"./cordis.patch.yml"}
                      # files: [lib, cordis.patch.yml]
                      # peerDependencies: @deepseek-ai/cordis（真实 range）+ @deepseek-ai/dsh-app-boot（真实 semver 含 prerelease，触发安装期兼容检查）
                      # dsh: {client:{platform:'web',inject:[三个包名]}, bundle:{patch:['./cordis.patch.yml']}}
  cordis.patch.yml    # 见 ADR-0001
  src/index.ts        # host 半（apply/Config/翻译服务 TypertRemoteService）
  src/client/         # client 半（definition/index(BrowserBody/Title)/controller/navigation/store/electron carrier/translate/modes/menu/settings/locales.ts）
  build/client.config.ts  # 自建打包（tsdown 或 rolldown；契约见 ADR-0003）
  tests/              # vitest + jsdom
  docs/               # architecture.md / decisions/ADR-0001..NNNN / testing.md(手动协议) / evidence/TXX.md / error-log.md / compatibility.md / extension-points.md
  CHANGELOG.md
```

## 4. 分期任务清单（逐项验收；证据全部落 docs/evidence/TXX.md）

### P0 立项与骨架
- **T00 治理基建**：git init（main）、目录骨架、CI 脚手架（typecheck/lint/test/build 四命令）、docs taxonomy、CHANGELOG、**汇报模板固化（任务ID/状态/证据/审核结论/未完成项/技术债/下一步，逐任务+逐期双粒度）**、**角色清单固化（规划/执行/审核/二次确认/交叉验证五角色独立 Agent，执行≠审核）**、ADR-0001..0010 落盘、独立性红线执行检查项。验收：模板与清单入 docs；`pnpm i && pnpm build && pnpm test` 绿。
- **T01 client 工厂 spike**：以官方 `packages/client/ui-sidebar-browser/lib/client.js`（真实构建产物）+ `tsdown.client.ts:604-625` 为 ground truth，产出最小 bundle（空 tab 注册）并加载成功；purity 自检脚本同时交付（断言产物内除 baseline 9 specifier 外无跨包 require；jsx-runtime specifier 逐字核对）。验收：desktop profile 安装后右侧栏出现我们的空 tab；Plugins 页显示（name/version/description）。证据：安装日志+截图+产物 header diff。
- **T02 接管补丁验证**：patch 落包内 bundle 层；双向验证（安装→官方 tab 被替换、Cmd+T→我们的 tab；移除 bundle→官方恢复）；`sanitizeProfile` 恢复演练（备份 patch、重置 bundles → Plugins 页重启用路径走通）。验收：三路径全过。证据：录屏+profile cordis.patch.yml diff。
- **T03 依赖与兼容矩阵**：devDeps 精确钉 0.2.0-rc.2（ui-sidebar-right/ui-primitives/ui-slots/locale/shortcuts/store/ui-settings 等相关包，npm `next` tag）；peer 写真实 range；`dsh plugin allow-version` 规程文档化。验收：干净 profile 安装 preflight 通过（peer 检查不拒绝）。证据：preflight 输出。

### P1 核心浏览 parity（对齐官方 13 spec 行为面，X1-M11）
- **T10 地址校验与失败分类**：七类拒绝（empty/invalid/credentials/protocol/application-origin/超长/纯端口）+ `addressFailure` 语义（不导航、`role="alert"`）；单测矩阵全覆盖。
- **T11 导航状态机与持久化**：entries/index/request/navigation(failure/unknown 态+revision) 状态机；`defineStore` per-session 持久化；未知 URL 态语义（地址栏"URL 已变化"标记 + 禁外部打开）。验收：单测覆盖状态机全迁移 + 重启恢复。
- **T12 控制器/Frame 分层与 lease 生命周期**：BrowserController/BrowserFrame 分层；`dshDesktop.browser.acquire(workspace)` 租约、一次性 attach、controller dispose 时 `Promise.all` releaseAll；**partition 必须等于 lease 批准值**（will-attach-webview 强制，browser-guests.ts:72-93）；workspace 键解析（Session→workspace→`cwd:<path>`；无→`session:<id>`）。验收：guest 生命周期单测（mock 桥）+ 桌面多 tab 开关无泄漏（lease 计数日志）。
- **T13 Electron 载体**：webview 元素创建（partition/name/allowpopups/src=`about:blank#lease`）、事件绑定（dom-ready/did-navigate(-in-page)/did-fail-load/render-process-gone/destroyed）、首文档 clearHistory、keepMounted、桥探测（`protocolVersion===1 && browser`）与 iframe 降级决策（MVP：无桥时显示受限提示卡片，不实现 iframe 载体）。验收：崩溃恢复重试、隐藏保留、Session 切换保留三场景录屏。
- **T14 BrowserBody/Title 工具栏**：后退/前进/重载/地址栏+Go(:focus-within)/外部打开/失败卡片/恢复卡片；样式走 T25 parity 基线。验收：与官方逐控件对照截图。
- **T15 弹窗转新 tab 与聊天链接联动**：`onOpenRequested` → 地址校验 → 开新 tab；kind `'browser'` + params map 增强 → ui-chat"侧栏打开"无感切换。验收：目标站 window.open 场景 + 聊天链接点击进我们的 tab。
- **T16 回归基线**：T10-T15 手动协议固化进 docs/testing.md（逐条勾选），测试规模对齐官方 13 spec 清单（列出对标表：apply/body/title/controller/frame/navigation/url/store/workspace/electron-frame/electron-lifecycle/harness）。

### P2 UX 基础增强
- **T20 地址栏聚焦**：新建 tab（Cmd+T/browserPlus.new/引导入口）打开即 `ref.focus()`+全选；验收显式点名 Cmd+T 空白窗口路径。证据：录屏（对照官方缺口）。
- **T21 右键菜单基础设施**：webview `'context-menu'` 事件 → guest 坐标→宿主坐标换算 → `MenuSurface/Menu` 自绘（Escape/外点关闭/焦点归还，TabMenu 范例）；首版条目：后退/前进/重载/外部打开；**文案动态化框架**（条目 label 走 t() + 运行时参数，为 T35"翻译为 X/还原原文"两态预留）。验收：菜单交互全过+token 一致。
- **T22 快捷键框架 + 官方盘点**：**前置交付物：官方快捷键全量清单+冲突矩阵**（盘点 packages/client/shortcuts 保留表 + 各 ui 包注册的默认键，含 browser.new/page.refresh/shortcuts.open 等）；按 ADR-0007 注册三命令（按 platform 声明；linux 保留键约束显式核对）；官方重启用冲突降级策略（ADR-0007）实现+演练。验收：注册零抛错；改键面板（Cmd+/）三命令可见可改可持久化。证据：冲突矩阵文档+面板截图。
- **T23 设置 section 骨架**：`settings.section` 注册（id/order/label 经 t()）+ `configForms.whileServed(['dsh-browser-plus'])` 接线 + 占位行（关于/重置）；样式按 ADR-0009。验收：设置页出现新 section；Host 侧改动行写入 profile patch（diff 证据）。
- **T24 i18n 命名空间与语言切换验收**：`ctx.locale.register('browserPlus',{zh,en})` 双语齐全；**运行时语言切换验收：切换 DSH 语言后插件全部 UI 文案即时生效（含设置 section label、菜单、图标 aria）且默认翻译目标语言联动跟随，无需重启**；自建文案 gate（产品文案仅 locales.ts）。验收：中英切换全 UI 截图对比 + gate 零误报。
- **T25 样式 parity 基线（横切）**：token 复用清单（`--dsw-alias-*` 全集 + 28×28 工具钮/38px 工具栏/16px 图标 stroke1/14-22 与 12-18 字号/36px 控件/0.5px 分隔线）；交付"新增 UI 必须过对照截图"的验收规程并追认 T14/T21/T23。验收：全部新增 UI 与官方并排对照图集。

### P3 翻译子系统
- **T30 host 翻译服务**：`TypertRemoteService` 子类 + client `$mount` 手写 descriptors（请求/响应，无事件）；供应商抽象（google-free 默认/deepl 可选）+ 批量、超时、限流退避、错误分类（429/网络/无效 key/语言不支持）。验收：mock HTTP 单测 + client→host 调用往返日志。
- **T31 注入引擎·全文模式**：IIFE 提取脚本（文本节点遍历、跳过 script/style/code、稳定节点标记、批量上限）→ host 翻译 → 回注替换 + 原文 WeakMap 保真还原。验收：jsdom 单测（提取/替换/还原幂等）+ 5 个真实站点（含 2 个 SPA）前后截图。
- **T32 注入引擎·双语模式**（X2-D1 独立验收）：原文保留 + 译文 `<span data-bp-tr>` 并列插入（insertCSS 排版：分段对齐、行内块、可折叠样式钩子）；双语↔全文模式切换时 DOM 无损迁移。验收：双语 DOM 结构单测 + 真实站点双语截图 + 模式切换往返还原。
- **T33 每 tab 翻译状态与触发链**：默认值规格落地（§1）；三触发路径（工具栏图标/右键条目/快捷键）；开启后 did-navigate(-in-page) 自动重译；还原；状态（未译/翻译中/已译+模式角标）入 store。验收：三路径一致 + 导航保持 + 还原 + 重启后状态恢复。
- **T34 翻译设置行**：默认模式（全文）/目标语言（默认"随系统语言"，显式可选列表）/供应商/DeepL key（明文风险提示文案）。验收：变更即时生效+重启保留（profile patch diff）。
- **T35 翻译 UI 接线**：地址栏后翻译图标（三态+模式角标，样式过 T25）；右键菜单"翻译为〈目标语言〉/ 还原原文"两态条目（文案随 locale 与目标语言动态化）；`browserPlus.translate.toggle` 快捷键接线（**归属 P3**，X2-D6）。验收：录屏覆盖三态+两态+快捷键。

### P4 尺寸模式
- **T40a 常用尺寸调研（前置）**：产出常用设备逻辑分辨率结论与出处（拟 Mobile 390×844＝iPhone 12–15 基准宽；Pad 820×1180＝iPad Air/Pro 11"），入 docs/evidence/T40a.md。验收：结论含至少两个独立出处。
- **T40 模式引擎**：free/mobile/pad 状态机；CSS 视口宽度约束+居中+设备框样式；`element.setUserAgent` 按模式 UA（Mobile=iOS Safari、Pad=iPad Safari）于加载前与切换时应用；UA 为元素级但共享 partition 的影响范围实测（同 workspace 双 tab 双模式）并记录；还原 free 恢复默认 UA。验收：三模式即时切换 + UA 生效证据（UA 检测站点截图对比）+ 影响范围实测记录。
- **T41 模式切换 UI**：图标位置**精确为"地址栏输入框与翻译图标之间"**（用户需求原话）；下拉菜单三选+当前高亮。验收：位置对照图 + token 一致。
- **T42 尺寸设置**：Mobile/Pad 宽高可自定义（默认值取 T40a 结论）；非法值校验（最小/最大范围）。验收：自定义即时生效+重启保留。
- **T43 模式快捷键与持久化**：`browserPlus.viewport.mode` 循环切换；每 tab 模式入 store v1。验收：快捷键循环三模式 + 重启保留。

### P5 交付与治理收口
- **T50 版本与 CHANGELOG**：v0.1.0；Keep a Changelog；conventional commits 全程回溯核查。
- **T51 打包分发与双向恢复**：tarball 安装全流程文档；干净 profile：tarball 安装→接管生效→卸载/移除→官方恢复 三步证据链（含 plugin-manager remove 语义验证，失败则手册移除补丁行作为兜底文档）。
- **T52 兼容性与升级预案**：DSH 版本矩阵；peer 拒绝场景演练（allow-version 规程）；DSH 升级破坏面 checklist（tab-registry/slots/shortcuts/locale/client 工厂格式/TypertRemoteService/保留键表）。
- **T53 错误登记簿**：全程问题四段式（现象/根因/修复/预防）。
- **T54 终验交叉验证与复盘**：独立 Agent 对照本计划逐任务核 evidence；技术债清单；复盘文档；**经验沉淀产物**（可复用的出仓插件开发要点文档，含四串纪律/工厂契约/remote 面三件硬知识）。
- **T55 扩展点与上游适配机制**：`docs/extension-points.md`（哪些接口承诺对扩展稳定：host 服务 API/注入引擎接口/控制器载体抽象；哪些内部可变）；**上游官方增强适配机制**：每次 DSH release 对官方 ui-sidebar-browser 包做 diff 评估→导入 checklist（用户要求"考虑官方相关功能增强扩展可引入适配"）；元素选择进 session 的预留方向 ADR（数据通路草案，不动 MVP 范围；若涉模型可见面则另评 session 事件义务与 broker 约束）。

## 5. 测试与质量门

- **单测**（vitest+jsdom）：地址校验/导航状态机/store/提取回注引擎（全文+双语）/模式尺寸解析/Config schema/UA 映射。
- **手动协议**：docs/testing.md 逐条勾选留证（T16 固化，后续每期扩充）。
- **自建 gate**：typecheck / lint / i18n 文案 gate / **bundle 产物断言**（banner 逐字、id=包名、baseline 不内联、exports 指向 lib/client.js）/ purity 自检（T01）。
- **证据规范**：docs/evidence/TXX.md + 截图/录屏/日志，对应任务 ID；样式类验收必须并排对照官方。

## 6. 治理（X2-G 组全落实）

- **角色隔离清单（G2）**：规划 Agent（本计划）/ 执行 Agent（逐任务）/ 每期审核 Agent（独立上下文验收 evidence）/ 二次确认 Agent（关键决策与期门）/ 终验交叉验证 Agent（T54）。执行与审核禁止同上下文。
- **流程门禁（G3/G4）**：本计划已经 R2+X1+X2 三重独立审核 = "任务清单定稿前独立二次审核"门禁已过（记录于 §9）；执行期逐任务推进，禁止批量/跳项/跨流程；每任务 100% 完成+证据后方可标记 completed；未完成必须如实上报并追问继续。
- **分支与提交**：`main` + `feature/<phase>-<task>`；逐任务小步 conventional commits；每期合并前过该期审核 Agent。
- **汇报（G7）**：T00 固化模板，逐任务+逐期双粒度（任务ID/状态/证据/审核结论/未完成项/技术债/下一步）。
- **文档分类（G5）**：docs taxonomy 在 T00 定义（architecture/decisions/testing/evidence/error-log/compatibility/extension-points）；经验沉淀在 T54 点名产物。
- **错误登记（G6）**：error-log.md 四段式。

## 7. 风险登记（R1-R10）

| # | 风险 | 缓解 |
|---|---|---|
| R1 | client 工厂契约偏差（banner/require 语义/chunk） | T01 以官方构建产物逐字节比对 header + purity 自检 + 产物断言 gate |
| R2 | TypertRemoteService descriptors 手写复杂度/无事件通道 | T30 spike 先行（提供侧+消费侧双范例已定位）；失败降级：翻译请求改由 client 直连供应商（CORS 执行期实测） |
| R3 | UA 元素级覆写影响共享 partition 范围未实测 | T40 实测双 tab 双模式并记录；必要时 MVP 降级为仅宽度约束（UA 移入设置开关） |
| R4 | google-free 端点限流/ToS | 供应商抽象+错误分类 UI 提示+文档声明；用户可切 DeepL |
| R5 | DSH pre-stable 升级破坏 | T52 checklist + peer 检查 + allow-version 规程 + T55 上游 diff 机制 |
| R6 | 复杂站点注入保真（shadow DOM/虚拟滚动） | T31/T32 五站点协议；shadow DOM root 递归列为债务不计硬门 |
| R7 | 卸载路径（plugin-manager remove 语义未取证） | T51 演练 + 手册兜底 |
| R8 | 官方行被用户重新启用 → primary+T 注册冲突 | ADR-0007 降级策略（try/catch + 依赖官方 kind 派发，Cmd+T 仍开我们的 tab）+ T22 演练 |
| R9 | 桌面恢复重置 bundle 列表 | ADR-0002 运维路径文档 + T02 演练 |
| R10 | 四串混用导致静默失效 | §0 纪律 + T01/T23 验收显式核对 + code review 检查项 |

## 8. 验收总表（需求 → 任务）

| 需求 | 任务 | 验收锚点 |
|---|---|---|
| 安装即接管替换 | T01/T02/T51 | Cmd+T→我们的 tab；卸载恢复官方；恢复重启用路径 |
| R1 翻译图标/右键/设置入口/不自动翻译 | T21/T35/T23/T33/T34 | 三触发路径；默认值规格四项逐条 |
| R2 设置页风格一致 | T23/T25/T34/T42 | token 清单+并排对照图集 |
| R3 全文/双语+默认值+目标语言 | T31/T32/T33/T34 | 双语独立验收；默认全文/随系统/可覆盖 |
| R4 Cmd+T 聚焦 | T20 | 显式 Cmd+T 空白窗口路径 |
| R5 模式切换+位置+可配尺寸+默认调研 | T40a/T40/T41/T42 | 图标位置精确性；UA 证据；调研出处 |
| R6 快捷键 | T22/T35/T43 | 官方盘点+冲突矩阵；翻译/尺寸双接线；改键可用 |
| 语言切换一致 | T24 | UI 文案+目标语言联动、免重启 |
| 治理全流程 | T00/T50-T55 | 模板/角色/门禁/沉淀产物齐备 |

## 9. 审核与修正记录（计划期）

- **R2（出仓门槛复核）**：GO-WITH-CONDITIONS。补齐事实：客户端包全部 npm 可装（0.2.0-rc.2 在 next tag）；官方 tsdown preset 不可出仓获得→自建契约（ADR-0003）；peer 检查仅 @deepseek-ai/dsh-* 对 app-boot 版本；桥对主框架任意插件开放；`params.httpreferrer` 会被主进程清空。
- **X1（可执行性攻击，12 项修正全吸收）**：M1 四串纪律（§0）；M2 patch 落包内 bundle 层+override 不带 name+恢复语义（ADR-0001/0002）；M3 dsh.client.inject=包名（ADR-0004）；M4 client 插件 export inject/apply 面（ADR-0004）；M5 bundle 契约细化（ADR-0003）；M6 remote 提供侧范式+无事件通道（ADR-0006/R2 风险）；M7 快捷键按 platform 声明+linux 保留键+重启用冲突策略（ADR-0007/R8）；M8 settings namespace=行 id+plugins.item 惯例偏离论证（ADR-0009）；M9 store API 名与 key 引擎拼接（ADR-0008）；M10 kind 复用+params map 增强（ADR-0005）；M11 P1 任务扩容对标官方 13 spec（T10-T16）；M12 包形状按 voice-input-bundle+真实 semver peers（§3）。
- **X2（需求/治理完整性，13 项补充全吸收）**：D1 双语独立任务（T32）；D2 默认值规格集（§1）；D3 样式 parity 横切任务（T25）；D4 尺寸默认调研（T40a）；D5 官方快捷键盘点（T22 前置）；D6 翻译快捷键归属 P3（T35）；D7 右键两态+动态文案（T21/T35）；D8 语言切换运行时验收（T24）；D9 独立性红线条款（ADR-0010）；D10 二次确认门禁+汇报模板固化（T00/§6）；D11 沉淀产物点名（T54）；D12 desktop-only 裁剪待用户确认（§1 决策项）；D13 图标位置精确化（T41）。

## 10. 待用户确认的决策项（执行前，均有推荐默认值）

1. **D10 范围裁剪**：MVP 锁 desktop profile（推荐，依据 §1）；若需 web 形态，翻译/右键功能不可用需另行设计（iframe 跨源硬限制）。
2. **D4 翻译供应商默认**：默认 google-free 零 key（开箱即用，推荐）+ 可选 DeepL（用户 key）；如需默认其他供应商（如自建/智谱）请指定。
3. **许可证**：项目 LICENSE 选择（MIT 推荐）。

（完）
