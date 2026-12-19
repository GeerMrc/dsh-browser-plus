# R26 书签管理器官方对齐精修 — 批准计划（0.1.0-beta.21，本地开发不发布）

> 用户报障：管理器滚动已 OK，但视觉粗糙——字体大小协同、边框/层级关系、整体比例需对齐官方 DSH 规范。
> 规划：双路独立 Explore Agent 取证（01 官方度量正本 / 02 插件根因审计），计划于 2026-12-16 经用户批准。

## 官方度量正本要点（宿主 0.3.0-rc.1 工作树，file:line 见 01 报告）

- 行节奏：行/细节字号 `--dsw-font-xs-13`（13/20）；会话面板行 28px/R8、行内动作钮 24×24 R4；菜单行 34px 节奏
- 树先例（FileTree）：每级缩进 22px（16px 槽+6px gap）；文件夹/文件靠图标类型+tertiary 色区分，无字重差
- 图标：官方导出 `IconPlusOutlineRegular`/`IconCloseOutlineRegular`/`IconTrashOutlineRegular`/`IconFolderCloseRegular`（`@deepseek-ai/dsh-client-ui-primitives/client`，16 网格、non-scaling-stroke）；IconMinus 官方不存在，官方删除语汇=trash
- 行内编辑原语 `InlineEditor`：28px/R8/13px/0.5px l4 边（Input 原语无 sm 变体）
- placeholder 官方答案：`--dsw-alias-label-tertiary`；行 hover：`(hover:hover)` 内 `--dsw-alias-interactive-bg-hover`
- 计数胶囊（SessionPanel）：16px 高 999px、11/500 tabular-nums、interactive-bg-hover 底
- footer 范式（DirectoryBrowser）：左 outline Button+Plus 图标 / spacer / 右动作钮，两端同语汇
- 危险钮：官方无 danger variant，消费者覆写（state-error-primary + interactive-bg-hover-danger，PluginManagerPage.module.css:708-752 取精确值）

## 插件根因（beta.20 实证，file:line 见 02 报告）

1. 列网格破格：select `width:auto`（随分组名 68–132px 浮动）+ 标题 flex:1 吸收差额；文件夹名输入固定 96px 无 flex 填充 → 删除钮悬行中部；行内联 paddingLeft 覆盖 cssText（深度 0 行 16px vs 头/脚 12px 错位）
2. 层级倒挂：缩进步长 20px < 文件夹行前导 24+8=32px → 子行文本比父文件夹名更靠左；无 IconFolder
3. 占位符：每行无条件全 chrome 32px 输入空壳 → 16 个灰「备注」盒读作内容
4. 图标混源：管理器本地 Lucide 24 网格圆头图标 vs 工具栏官方 16 网格；头部 × hover 背景被特判禁用而行内钮不禁
5. 行密度：34px 行被 32px Input+3px padding 架空（实际 ~38-40px）；行 hover bg-layer-1 与输入框背景相同融边；同行输入 14px vs 标题 13px 混排
6. 计数：裸 `rows.length` 无容器样式
7. footer 失衡：24px 裸图标钮 vs 28px Button；「清除全部书签」危险动作按普通 outline 呈现
8. 杂项：空态无 font 规则；标题 JS slice(0,10) 先于 CSS ellipsis；死类 `.bp-managerLabel`/`.bp-managerUrl` + `.bp-managerFolder{flex:none}` 无效果

宽度/高度不动：460px + `min(78%,560px)` 为 R23/R24 用户已确认比例，本轮只做内部对齐。

## 执行计划（六门；角色隔离）

### 门0 · 独立二次审核（新 Agent，独立上下文）
核对计划 vs 两份取证：无遗漏（9 项截图问题全有修法）、无曲解（官方值引用正确）、处置合理（无越权改数据模型/无发明非官方样式）。必改项吸收后才进门1。

### 门1 · 逐项执行（TDD，禁批量；每项红→绿留证）
- R26-1 图标单源化：管理器 4 处 + 正文 2 处 DI IconFolder → 官方四图标（/client specifier 值导入）；删除钮 → IconTrashOutlineRegular + 危险配色；删头部 × hover 禁用特判；本地 device-icons 无消费者则整体退役（grep 亲证）
- R26-2 列网格+层级：select 定宽 `width:132px;flex:none`（复用 managerSelectMaxWidth）；文件夹名输入改 flex:1（新类 managerFolderName，min-width:0）→ 删除钮两类行同列右对齐；缩进 base 16→12（对齐头/脚 12px）、step 20→32（≥ 前导 24+8）；文件夹行加 IconFolder 16px tertiary 前导（不加字重差）
- R26-3 行节奏+字号统一：首步验证 `InlineEditor` 是否从 ui-primitives/client 导出——是则 StagedText 内核换 InlineEditor（28/R8/13）；否则作用域覆写复刻 InlineEditor 度量（注释注明）；行 34px = 28+2×3；行 hover → interactive-bg-hover（hover:hover 包裹）；删标题 JS slice → 纯 CSS ellipsis；补 `.bp-managerEmpty{font:var(--dsw-font-xs-13)}`
- R26-4 占位符钉子：`.bp-managerInput input::placeholder{color:var(--dsw-alias-label-tertiary)}`
- R26-5 计数胶囊：`.bp-managerCount` → SessionPanel badge 度量（16px 高 999px、min-width 16、padding 0 5px、11/500 tabular、interactive-bg-hover 底+label-secondary）；语义不变（节点总数）
- R26-6 footer 平衡：左端官方 Button outline sm + IconPlusOutlineRegular(14) +「新建文件夹」；右端「清除全部书签」危险覆写类（从 PluginManagerPage.module.css:708-752 取精确官方值）
- R26-7 死类清理：删 `.bp-managerLabel`/`.bp-managerUrl`/`.bp-managerFolder{flex:none}`（grep 零消费者亲证）
- 全部数值过 `browserPlusMetrics`；styles.spec.ts 钉子随项同步；body.spec.tsx 同步

### 门2 · 六门回归
test（395 基线+新增）/typecheck/lint/build/gate:bundle 全绿。

### 门3 · 打包冒烟 + 沙箱
bump 0.1.0-beta.21 → build → pack → ModuleLoader 工厂冒烟（官方图标导入/badge 规则/select 定宽/占位符规则/死类零残留）→ DSH_HOME 沙箱 add + dump 零警告 → 泄漏三查 → 删沙箱。

### 门4 · 生产装版（用户退出应用后）
`dsh plugin --profile desktop add <tgz>`（beta.20→beta.21）→ cmp 三态合一 → 重启应用存活 → 插件页「运行中」。

### 门5-6 · 复盘沉淀
CHANGELOG beta.21；STATUS；docs/sessions/2026-12-16-session-09.md；docs/evidence/2026-12-16-manager-polish/（逐项红绿证据）；独立回顾审核 + 交叉验证；冒烟清单移交用户。

## 不做的事
- 不改面板宽高；不改数据模型（计数语义、书签结构原样）
- 不推送/不发布/不打 tag（本地开发，用户既定纪律）；不动宿主仓；不做七场景外功能新增
- 不发明非官方样式值——全部修法可回溯到 file:line 官方先例
