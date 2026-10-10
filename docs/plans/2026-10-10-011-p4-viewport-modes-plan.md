# Plan — 2026-10-10-011 P4 尺寸模式（Session 05，roadmap ⏳ 行）

> 验收契约。定稿计划 §4 P4（T40a/T40/T41/T42/T43）+ R5/R6 相关面。官方仓无先例（ui-sidebar-browser 零 viewport 尺寸/UA 代码）——插件新功能，无 parity 参照。
> 前序：Session 04.9 收官（alpha.21）；阶段 0 gate（独立 Agent，2026-10-10）：**ENTRY-APPROVED，入态 🟢**——树净于 21ba207、治理五面一致（STATUS/roadmap/CHANGELOG/session 记录/plan 戳）、版本三方吻合、零 🔴🟡 债务、末 5 提交无半落地；台账 🟢 项均不阻 P4，本轮须主动消费 **L-3（UA 共享 partition 实测，T40 清偿）**。
> 2.5：计划模式批准待记。
> 计划审核（阶段 2，独立 Agent）：待跑。

## 调研结论（Explore 事实单，file:line 在案）

- 工具栏挂点：地址盒（BrowserPlusBody.tsx:184-196）与翻译图标（:197-214）之间即 T41 指定位置；工具栏驻 host DOM，下拉自身点击/外点关闭无需 guest scrim。
- 视口：`.bp-viewport{flex:auto...}` 撑满（styles.ts:38/:43）——设备框模式需停止拉伸（width 约束+margin auto+边框新类）；restore/placeholder 为 absolute inset:0 覆盖整 pane 不受影响。
- 每 tab 持久化：translateFlag 模式（persistence.ts:24 可选字段 + controller withFlag 合并写）照抄为 viewportFlag。
- UA 注入点：WebviewElement 接口无 setUserAgent（presentation.ts:7-20）——需扩 setUserAgent/getUserAgent；createElement 可预设 `useragent` 属性；加载前应用点=loadPending dom-ready→loadURL 之间（frame.ts:218）；模式切换=live setUserAgent + reload（T54 reload 路径现成）；free 恢复=guest 创建时缓存初始 UA 再写回。
- 快捷键：browserPlus.viewport.mode 占位已注册（⌘⌥M，shortcuts.ts:161-168，resolve 恒 pass）——接 createControllerResolve 严格焦点同款 + PUBLISHED_COMMAND_IDS。
- 下拉原语：ui-primitives Menu（selectedId 单选高亮/anchor/portal）直接表达三选。
- 设置模式：host Config 节点 sibling（viewport: {mobileWidth...}，volatile）；settings 行走既有 .bp-setting* 形态 + R7 行内反馈。

## 任务清单（逐一 TDD，T40a→T40→T41→T42→T43）

### T40a 常用尺寸调研（前置，纯 evidence）
- Mobile 390×844（iPhone 12-15 基准宽）、Pad 820×1180（iPad Air/Pro 11"）——**至少两个独立出处**（执行期 Web 检索取证），入 docs/evidence/T40a.md。默认值即此。

### T40 模式引擎（free/mobile/pad 状态机 + UA）
- carrier 无关接口：BrowserPlusFrame 可选 `viewport` 控制（setMode(mode)）；Electron 实现=live setUserAgent（Mobile=iOS Safari UA、Pad=iPad Safari UA、free=恢复创建时缓存的初始 UA）+ 模式切换 reload（复用 T54 reload 语义）+ createElement 预设 useragent（新 guest 加载前生效）。
- CSS：viewport 按 data-mode 约束宽+居中+设备框边框（token 入 T25 白名单）；webview 内层填充不变。
- controller：viewportFlag per-tab（模式同 translateFlag：可选字段+withFlag 合并+防篡改校验）；模式切换经 frame.viewport；尺寸活读全局设置。
- UA 共享 partition 影响范围实测（同 workspace 双 tab 双模式）：证据入 evidence；若 UA 泄漏跨 tab，记录并降级为「UA 按 partition 生效」的如实文档（不改 partition 结构）。
- 验收 spec：三模式状态机循环/UA 写入时机（创建前/切换时/free 恢复）/reload 触发/防篡改；UA 生效证据=UA 检测站点截图对比（装版后 evidence）。

### T41 模式切换 UI
- 地址盒与翻译图标之间插图标按钮+Menu 三选（selectedId 高亮当前）；图标用 ui-primitives 现有设备/显示器类图标（执行期选型，无则用通用图标并记录）。
- 模式标签 locale 三键 + 悬停提示（含 ⌘⌥M 有效键位，navShortcut 通道）。
- 验收 spec：位置（地址盒之后翻译之前的 DOM 序）/三选项与当前高亮/选择派发 setMode/快捷键提示。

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
阶段 2 审核一轮（必改吸收后 APPROVED）→ 2.5 用户批准 → 阶段 3 五任务逐一 TDD（T40a 纯 evidence 先行）→ 阶段 4 独立审核（全量唯一责任点）→ 阶段 5 交叉验证 + alpha.22 装版（UA 生效证据同期采集）→ 阶段 6 收尾六件套 + 汇报（复验移交：三模式切换/UA 生效/设置自定义/快捷键/重启保留）。

## 诚实预期
- UA 切换需 reload 才对页面生效（站点在加载时读 UA）——切换模式=一次刷新，与 T54 还原同体验。
- UA 为元素级但 partition 共享——同 workspace 双 tab 双模式的相互影响以实测为准，如实记录（必要时文档化「UA 按 partition 生效」限制）。
- 设备框为视觉约束（宽度+居中+边框），不做触摸事件模拟/媒体查询欺骗（dvh/dpr 不变）——移动版式由站点响应式自身决定。

## 不做的事
- 不做触摸事件模拟、dpr/dvh 欺骗、devtools emulate 全套（超出「显示尺寸模式」范围）。
- 不改 partition/lease 结构（UA 影响范围实测后如实文档）。
- 不做每 tab 自定义尺寸（自定义在全局设置，per-tab 只存模式）。
- 不动翻译子系统（reload 边沿交互由既有 T39/T49/T54 状态机承载，验收时观察即可）。
