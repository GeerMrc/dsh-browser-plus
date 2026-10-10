# Plan — 2026-10-10-011 P4 尺寸模式（Session 05，roadmap ⏳ 行）

> 验收契约。定稿计划 §4 P4（T40a/T40/T41/T42/T43）+ R5/R6 相关面。官方仓无先例（ui-sidebar-browser 零 viewport 尺寸/UA 代码）——插件新功能，无 parity 参照。
> 前序：Session 04.9 收官（alpha.21）；阶段 0 gate（独立 Agent，2026-10-10）：**ENTRY-APPROVED，入态 🟢**——树净于 21ba207、治理五面一致（STATUS/roadmap/CHANGELOG/session 记录/plan 戳）、版本三方吻合、零 🔴🟡 债务、末 5 提交无半落地；台账 🟢 项均不阻 P4，本轮须主动消费 **L-3（UA 共享 partition 实测，T40 清偿）**。
> 2.5：用户批准 2026-10-10（AskUserQuestion「批准，开始 P4 开发」）——T40a-T43 逐一 TDD。
> 计划审核（阶段 2，独立 Agent）：首轮 **NEEDS REVISION** 必改 6（①free 恢复 UA 的缓存源不健全——mobile 模式重启时 createElement 预设 useragent 会让"创建时缓存"捕获到模式 UA 且 getUserAgent 需 guest 已加载；改为 **override-free 懒捕获**：首个无属性创建的 guest 上取默认 UA（plugin/controller 级一次，navigator.userAgent 兜底），spec 钉「mobile 创建→切 free→UA=app 默认」②T41 结论与本仓 E-4 机制矛盾——guest 点击永不到 host DOM，工具栏锚定 Menu 的外点关闭对页面点击不可达；下拉打开时**复用 data-bp-menu-scrim**，验收加「点 guest 区域关闭」③T42「即时生效」被静默弱化——加 config 订阅重应用：当前受限 tab 立即套用新宽（纯 host CSS，无需 reload）④T42 高度字段无消费者——定为**高度上限语义**（cap 至 pane 高+垂直居中），字段为活约束⑤T41 补 frozen 证据产物：位置对照截图 + token 一致检查入本任务验收⑥setMode 通道纪律——**直调不经 command()**（addressRevision bump 丢地址草稿，同 plan-010 必改④）；loading 语义定为：setMode 立即 setUserAgent（元素级、后续加载生效）+ 仅 !loading 才 reload（与 T54 门同款），spec 钉两分支；另钉「setMode 在 guest 尚未创建时即存于 frame 级，createElement 预设覆盖懒建 guest」）+ should-fix 吸收（宽度 clamp min(configured, available)；partition 限制文档家=compatibility.md）→ 全部吸收，视为 **APPROVED**。

## 调研结论（Explore 事实单，file:line 在案）

- 工具栏挂点：地址盒（BrowserPlusBody.tsx:184-196）与翻译图标（:197-214）之间即 T41 指定位置；注意 guest 点击永不到 host DOM（E-4）——下拉打开须挂 data-bp-menu-scrim（既有 F1 模式）。
- 视口：`.bp-viewport{flex:auto...}` 撑满（styles.ts:38/:43）——设备框模式需停止拉伸（width 约束+margin auto+边框新类）；restore/placeholder 为 absolute inset:0 覆盖整 pane 不受影响。
- 每 tab 持久化：translateFlag 模式（persistence.ts:24 可选字段 + controller withFlag 合并写）照抄为 viewportFlag。
- UA 注入点：WebviewElement 接口无 setUserAgent（presentation.ts:7-20）——需扩 setUserAgent/getUserAgent；createElement 可预设 `useragent` 属性；加载前应用点=loadPending dom-ready→loadURL 之间（frame.ts:218）；模式切换=live setUserAgent（元素级立即生效于后续加载）+ 仅 !loading 时 reload（T54 门同款）；**free 恢复源=override-free 懒捕获**：首个无 useragent 属性创建的 guest 上取默认 UA（plugin/controller 级一次缓存；navigator.userAgent 兜底）——不可在"创建时缓存"（mobile 重启会把模式 UA 当默认）。
- 快捷键：browserPlus.viewport.mode 占位已注册（⌘⌥M，shortcuts.ts:161-168，resolve 恒 pass）——接 createControllerResolve 严格焦点同款 + PUBLISHED_COMMAND_IDS。
- 下拉原语：ui-primitives Menu（selectedId 单选高亮/anchor/portal）直接表达三选。
- 设置模式：host Config 节点 sibling（viewport: {mobileWidth...}，volatile）；settings 行走既有 .bp-setting* 形态 + R7 行内反馈。

## 任务清单（逐一 TDD，T40a→T40→T41→T42→T43）

### T40a 常用尺寸调研（前置，纯 evidence）
- Mobile 390×844（iPhone 12-15 基准宽）、Pad 820×1180（iPad Air/Pro 11"）——**至少两个独立出处**（执行期 Web 检索取证），入 docs/evidence/T40a.md。默认值即此。

### T40 模式引擎（free/mobile/pad 状态机 + UA）
- carrier 无关接口：BrowserPlusFrame 可选 `viewport` 控制（setMode(mode)）——**直调不经 controller.command()**（addressRevision bump 会丢地址栏半输草稿，plan-010 必改④同因）；setMode 在 guest 未创建时即存 frame 级（懒建 guest 经 createElement 预设生效）。Electron 实现=立即 setUserAgent（Mobile=iOS Safari UA、Pad=iPad Safari UA、free=懒捕获默认 UA）+ 仅 !loading 时 reload；createElement 预设 useragent（新 guest 加载前生效）。
- 宽度即时重应用：尺寸设置变更经 config 订阅对当前受限 tab 立即套用（纯 host CSS，无 reload）——T42「即时生效」验收落点。
- CSS：viewport 按 data-mode 约束宽（**clamp：min(设定宽, 可用宽)**）+水平居中+设备框边框；高度为**上限语义**（cap 至 pane 高+垂直居中）；token 入 T25 白名单；webview 内层填充不变。
- controller：viewportFlag per-tab（模式同 translateFlag：可选字段+withFlag 合并+防篡改校验）；模式切换经 frame.viewport；尺寸活读全局设置。
- UA 共享 partition 影响范围实测（同 workspace 双 tab 双模式）：证据入 evidence；若 UA 泄漏跨 tab，如实记录于 compatibility.md（不改 partition 结构）。
- 验收 spec：三模式状态机循环/UA 写入时机（创建前/切换时/free 恢复=懒捕获默认）/setMode 两分支（loading 中仅 UA 不 reload；非 loading UA+reload）/guest 未创建时存 frame 级/防篡改；UA 生效证据=UA 检测站点截图对比（装版后 evidence）。

### T41 模式切换 UI
- 地址盒与翻译图标之间插图标按钮+Menu 三选（selectedId 高亮当前）；**下拉打开时挂 data-bp-menu-scrim**（guest 点击关闭，E-4/F1 同款）；图标用 ui-primitives 现有设备/显示器类图标（执行期选型，无则用通用图标并记录）。
- 模式标签 locale 三键 + 悬停提示（含 ⌘⌥M 有效键位，navShortcut 通道）。
- 验收 spec：位置（地址盒之后翻译之前的 DOM 序）/三选项与当前高亮/选择派发 setMode/快捷键提示/**点 guest 区域经 scrim 关闭**；evidence：位置对照截图 + 新 token 入 T25 清单。

### T42 尺寸设置（设置页 + host schema）
- host Config 加 `viewport` 节点：mobileWidth/mobileHeight/padWidth/padHeight（默认=T40a 值；范围校验 min/max，非法值 loud）。
- settings 页两行（Mobile/Pad 各宽×高数字输入）+ R7 行内保存反馈；reset 行扩展。
- 即时生效：模式引擎活读设置（下次 setMode/切换立即用新值）；重启保留（volatile 持久化，既有通道）。
- 验收 spec：schema 默认值与范围拒绝/设置行渲染与写入多段 path/活读生效。

### T43 模式快捷键与持久化
- viewport.mode resolve 接 createControllerResolve（严格焦点，聊天输入不触发）→ 循环 free→mobile→pad→free；入 PUBLISHED_COMMAND_IDS（提示/菜单键位）。
- 每 tab 模式随 viewportFlag 持久化：重启恢复（controller initial 种子 + mount 应用）。
- 验收 spec：循环顺序/焦点语义/持久化往返（initial→apply→store 写回）。

## 执行流程
阶段 2 审核一轮（必改吸收后 APPROVED）→ 2.5 用户批准 → 阶段 3 五任务逐一 TDD（T40a 纯 evidence 先行）→ 阶段 4 独立审核（全量唯一责任点）→ 阶段 5 交叉验证 + alpha.22 装版，**同期采集三件装版期证据**：UA 检测站点截图对比（T40）、同 workspace 双 tab 双模式 partition 影响实测（T40/L-3 清偿）、T41 位置对照截图 → 阶段 6 收尾六件套 + 汇报（复验移交：三模式切换/UA 生效/设置自定义/快捷键/重启保留）。图标选型记录：官方原语无设备类图标，按钮取 IconCompactOutlineRegular（紧凑语义；Fullscreen 为备选）+ 模式角标沿用翻译按钮 badge 语言。

## 诚实预期
- UA 切换需 reload 才对页面生效（站点在加载时读 UA）——切换模式=一次刷新，与 T54 还原同体验。
- UA 为元素级但 partition 共享——同 workspace 双 tab 双模式的相互影响以实测为准，如实记录（必要时文档化「UA 按 partition 生效」限制）。
- 设备框为视觉约束（宽度+居中+边框），不做触摸事件模拟/媒体查询欺骗（dvh/dpr 不变）——移动版式由站点响应式自身决定。

> 执行结果（阶段 6 回填）：T40a（f8f20c1）/T40（ba79ee3）/T41（31ea14c）/T42（2ad02f2）/T43（dc6c585）→ 阶段 4 独立审核 **NEEDS REVISION** 一轮闭环（47f985e：BL-1 resolver 按值冻结〔R6b 同型第三发，一行委托修复〕+ SF-2 懒捕获竞态〔probe 实证 per-guest touched 修复〕+ SF-3 尺寸行 R7 反馈渲染 + SF-4 三件装版期证据归宿钉死 + NOTEs）→ 332/332 六门绿 → alpha.22 装版（cmp 三态合一 + viewport 特征 18 处亲验 + host schema 命中 + 重启存活）。**装版期三件证据（UA 检测截图/partition 双 tab 实测/位置对照截图）移交用户复验采集**（桌面 webview 无法脚本化截图——工具面限制如实记录；L-3 清偿随 partition 实测完成）→ 复验 5 项移交用户。

## 不做的事
- 不做触摸事件模拟、dpr/dvh 欺骗、devtools emulate 全套（超出「显示尺寸模式」范围）。
- 不改 partition/lease 结构（UA 影响范围实测后如实文档）。
- 不做每 tab 自定义尺寸（自定义在全局设置，per-tab 只存模式）。
- 不动翻译子系统（reload 边沿交互由既有 T39/T49/T54 状态机承载，验收时观察即可）。
