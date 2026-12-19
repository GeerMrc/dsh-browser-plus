# DSH 官方 UI 设计规范度量提取报告（Agent A，只读，74 次取证）

> 供 dsh-browser-plus 书签管理弹窗对齐。所有路径均为绝对路径；行号以当前 0.3.0-rc.1 工作树为准。只读提取，未修改任何文件。

## 1. 设计规范文档

### docs/ui-radius.md（圆角刻度与例外）
`/Volumes/IPFSJK/Zcode/deepseek-harness/docs/ui-radius.md`

- 圆角总表（L30-37）：
  - `< H20` 小细节 → `R4` `--dsw-radius-xs`（keycap、行内代码、微小控件）
  - `H20–28` 紧凑控件 → `R8` `--dsw-radius-sm`（小按钮、紧凑图标钮、紧凑菜单项）
  - `H32–40` 标准控件/单行 cell → `R12` `--dsw-radius-md`（按钮、输入、select、导航行）
  - 大控件/分组内容 → `R16` `--dsw-radius-lg`
  - 独立内容卡（设置卡、消息气泡）→ `R20` `--dsw-radius-xl`
  - 主围合面（Composer、对话框、面板）→ `R28` `--dsw-radius-panel`
- 具体默认（L41）：`Button sm=H28/R8、md=H36/R12`；标准 H32 输入与 H36 selector 用 R12。
- 嵌套几何（L71）：标准菜单外层 R16、4px padding、item R12；紧凑菜单外层 R12、4px、item R8；`SegmentedControl` R12 外/R8 段。
- 例外（L50-54）：圆/胶囊必须 `border-radius:50%/999px` 配 `corner-shape: round`；不要为普通控件引入 10/14/18/24px 局部值；`calc()` 由真实 inset 派生不算新档。
- 设置卡材质（L98-108）：`border-radius: var(--dsw-radius-xl); border: 0.5px solid var(--dsw-alias-settings-card-stroke); background: var(--dsw-alias-settings-card-fill)`；抬升面（菜单/弹窗/面板）用 `border: 0` + `--dsw-elevation-*`（阴影自带 0.5px 描边层），不得再叠中性描边。

### docs/web-styling.md（token/material 节）
`/Volumes/IPFSJK/Zcode/deepseek-harness/docs/web-styling.md`

- L9：`ui-theme` 拥有 `--dsw-*` 静态刻度/语义别名/排版/动效/阴影；feature 包只消费 `--dsw-alias-*`，禁止复制静态色值或写字面色（L20）。
- L22：字号必须配行高，优先用主题排版变量。
- L29：抬升面规则（同上）。
- L35：中性 `--dsw-alias-border-*` 平边框与分隔线一律 0.5px hairline（按钮、输入、卡、行分隔线、菜单分隔线）；虚线与状态色边框保留 1px。
- L27：`:hover` 必须包在 `@media (hover: hover)` 内；选中/展开/按下/键盘焦点样式放在该条件外。
- L30-31：现有/新增下拉与选择菜单必须用 `Menu` 或 `MenuSurface`；Modal 遮罩保持半透明暗色不 blur。

### .agents/skills/dsh-client-ui-ux/references/alignment.md
- L5-11：先布局结构后视觉校准；图标留白属于布局盒；放大目标不得移动图标盒。
- L17-25：对齐轴选表——左缘轴（导航标签/列表标题/字段标签同角色共用一条刻意的轴）、垂直中心（单行图标/标签行）、双缘（标题/操作行：左组贴内容缘、右组贴尾缘）。
- L15：footer 关闭钮 vs 操作行的测量要明确选择「控件缘」还是「完整图标盒缘」并保持一致。

### .agents/skills/dsh-client-ui-ux/references/spacing.md
- L5-13：先按对象/动作/重复单元识别分组，再选 gap；无显式 divider 时相邻组间距需肉眼大于组内间距；标题要更靠近自己的内容而非前一组。
- L15-17：判断实际留白（含 padding、行高、边框），CSS margin 比率不构成分组依据。
- L19：本 skill 不定义数字刻度——数字刻度来自 web-styling/ui-theme 与既有页面先例。

## 2. 字体刻度（ui-theme）

定义文件：`/Volumes/IPFSJK/Zcode/deepseek-harness/packages/client/ui-theme/src/styles/gradient-shadow-text.css`（`--dsw-font-*` 全表都在此，base.css 只提供家族/圆角/动效基础变量 L18-23）

| token | 值 | 行 |
|---|---|---|
| `--dsw-font-xl-24` | 600 24px/32px | L185 |
| `--dsw-font-l-20` | 500 20px/28px | L192 |
| `--dsw-font-m-18` | 500 16px/28px | L199 |
| `--dsw-font-base-16` | 400 16px/24px | L206 |
| `--dsw-font-base-strong-16` | 500 16px/24px | L213 |
| `--dsw-font-s-14` | 400 14px/22px | L220 |
| `--dsw-font-s-strong-14` | 500 14px/22px | L227 |
| `--dsw-font-xs-13` | 400 13px/20px | L234 |
| `--dsw-font-xs-strong-13` | 500 13px/20px | L241 |
| `--dsw-font-xxs-12` | 400 12px/18px | L248 |
| `--dsw-font-xxs-strong-12` | 500 12px/18px | L255 |
| `--dsw-font-xxxs-11` | 400 11px/14px | L262 |
| `--dsw-font-xxxs-strong-11` | 500 11px/14px | L269 |

（另有 markdown 角色 token：h1 21/30、h2 19/28、h3 18/26、h4/base 14/24、table 13/22、small 12/20、code 12/19 等，L65-183。）

**「13px 行/细节字号」官方消费例**：
- 菜单 item：`font-size: 13px; line-height: 20px`（`ui-primitives/src/client/Menu.module.css` L220-221）
- 会话面板行：`font: var(--dsw-font-xs-13)`（`ui-session-panel/src/client/SessionPanel.module.css` L482）
- FileNavigator 树：`font-size: var(--dsh-content-font-size-secondary, 13px); line-height: 1.5`（`ui-sidebar-files/src/client/FilesBody.module.css` L10-11、L42-43）
- DisclosureRow 折叠标题：13px/24px（`ui-primitives/src/client/DisclosureRow.module.css` L103-107）

**分组/节标题官方字号字重**：
- 插件管理器组标题 `.groupTitle`：`14px / 22px / 500`（`ui-plugin-manager/src/client/PluginManagerPage.module.css` L357-363）
- 详情节标题 `.sectionTitle`：`14px / 20px / 500`（同文件 L1623-1628）
- 设置通用组标题 `.groupTitle`：`13px / 22px / 500`（`ui-settings-general/src/client/GeneralSection.module.css` L34-40）
- 会话面板节标题 `.title`：`var(--dsw-font-xxs-12)` + `font-weight: 500`、secondary 色（`SessionPanel.module.css` L353-362）
- → 结论：分组标题官方模式 = 14/22/500（大组）或 13/22/500（设置组）或 12/18/500（面板节）。

**placeholder 颜色官方 token**：
- Input 原语：`.input::placeholder { color: var(--dsw-alias-label-tertiary) }`（`ui-primitives/src/client/Input.module.css` L36-38）
- SearchField：同 `--dsw-alias-label-tertiary`（`SearchField.module.css` L68-70）
- FileNavigator 搜索框/规则输入用更浅的 `--dsw-alias-label-dimmed`（`FilesBody.module.css` L339-341、L473-475）
- ModelsSection 输入：`--dsw-alias-label-tertiary`（`ui-settings-models/src/client/ModelsSection.module.css` L1096-1098）
- 专门 token 只有 markdown 场景的 `--dsw-alias-markdown-placeholder`（`ui-theme/src/styles/design-platform.css` L274/L429）；表单类 placeholder 官方答案 = `--dsw-alias-label-tertiary`。

## 3. 行式列表度量（官方同类 UI）

### ① PluginManagerPage 插件行（卡式行）
`/Volumes/IPFSJK/Zcode/deepseek-harness/packages/client/ui-plugin-manager/src/client/PluginManagerPage.module.css`
- 卡 hover 面：`.card { margin: 0 -8px; border-radius: var(--dsw-radius-xl) }`，卡间距 `gap: 2px`（L440-456）
- 卡头：`.cardHead { gap: 14px; padding: 8px }`，图标 48px（L16-17、L458-463、L465-476）
- 标题 `.cardTitle`：14/20/500（L503-510）；描述 `.cardDesc`：13/18 tertiary（L564-567）
- 尾部控件区 `.cardEnd` gap 8（L614-621）
- hover：`.cardLink:hover { background: var(--dsw-alias-interactive-bg-hover) }`、`:active` 用 `--dsw-alias-interactive-bg-active`（L523-531）
- 数据行 `.row { padding: 12px 2px; border-bottom: 0.5px solid var(--dsw-alias-border-l2) }` 最后一行去线（L1691-1698）

### ② 设置行（PreferenceRow / LanguageRow）
- `/Volumes/IPFSJK/Zcode/deepseek-harness/packages/client/ui-chat/src/client/settings/PreferenceRow.module.css` L3-9：`display:flex; gap:8px; padding:16px 0; border-bottom:0.5px solid var(--dsw-alias-border-l2)`；标题 14/22/400 primary（L28-33）、描述 12/18/400 tertiary（L35-40）
- `/Volumes/IPFSJK/Zcode/deepseek-harness/packages/client/locale/src/client/LanguageRow.module.css` L1-9 注释即官方口径："figma 'Setting-Cell': gap 8, pad 16/0, hairline separator"，标题 14/22/400
- ConfigField（ui-primitives）：`.field { gap:6px; padding:12px 0 }`，字段间 0.5px l2 分隔（`ConfigField.module.css` L1-2）

### ③ FileNavigator 树行
`/Volumes/IPFSJK/Zcode/deepseek-harness/packages/client/ui-sidebar-files/src/client/FileTree.module.css`
- 每级缩进：`.level .level { padding-left: calc(16px + 6px) }` = 22px/级（L9-11；16px 是展开钮槽宽 + 6px gap）
- 行内 padding：`.action { gap:6px; padding:5px 10px }`，整行 hover 填充（L26-42）
- 行圆角 R12（`.row`、`.action`，L23、L40）
- hover：`.row:hover { background: var(--dsw-alias-interactive-bg-hover) }`；当前文件 `.current { background: var(--dsw-alias-interactive-bg-active) }`（L57-70）
- 文件夹/文件区分手法：文件夹图标走 `--dsw-alias-label-tertiary`（`.icon` L72-76），文件用带色的 FileTypeIcon `.fileIcon` 16px（L78-81）；无字重区分，颜色+图标类型区分
- 树容器（FilesBody）：`padding: 8px 0 8px 8px`、13px/1.5（`FilesBody.module.css` L185-196、L42-43）

### ④ 会话面板列表行
`/Volumes/IPFSJK/Zcode/deepseek-harness/packages/client/ui-session-panel/src/client/SessionPanel.module.css`
- 行规格注释（L446-462）：一行 28px；图标中心距行首 14px、菜单钮中心距行尾 14px
- `[data-session-panel-row]`：`gap:8px; min-height:28px; padding:0 6px; border-radius: var(--dsw-radius-sm); font: var(--dsw-font-xs-13)`（L470-483）
- 图标 16×16（L526-539）；两行行（detail 行）body `padding:4px 0`、detail 12px/17px tertiary（L553-578）
- 行动作钮：24×24、`margin:-4px`、R4、hover 只变字色不变底（L605-619、L642-644）；行 hover = `--dsw-alias-interactive-bg-hover`，按下 = active（L625-666）
- 侧栏面板行（SidebarRoot）：`min-height:32px; padding:5px (12px-3px paint inset); R12; line-height:22px; hover=interactive-bg-hover`（`ui-sidebar/src/client/SidebarRoot.module.css` L770-796）

## 4. Input / Select 几何

### Input 原语
`/Volumes/IPFSJK/Zcode/deepseek-harness/packages/client/ui-primitives/src/client/Input.module.css`
- `.wrap`：`height:32px; padding:0 8px; gap:6px; border:0.5px solid var(--dsw-alias-border-l4); border-radius:var(--dsw-radius-md); background:var(--dsw-alias-bg-layer-1)`（L1-10）
- focus：`border-color: var(--dsw-alias-state-business-primary)`（L12-14）
- `.input`：14px/22px；`(pointer:coarse)` 提到 16px（L25-44）
- 无 sm 变体（`Input.tsx` 只有 `icon` prop，L14-24）。紧凑内联编辑用 `InlineEditor`：`min-height:28px; padding:3px 8px; 0.5px l4 边; R8(sm); font: var(--dsw-font-xs-13)`（`InlineEditor.module.css` L1-19）——这是「行内 13px 小输入」的官方原语。

### 官方 select 的实现
- 设置页主选择器是自绘：按钮 + 共享 `Menu`（见 `PreferenceRow.tsx` L27-56、`LanguageRow.tsx`）；按钮几何 `.selector { height:36px; padding:0 14px; gap:12px; border:none; R12; background:var(--dsw-alias-bg-module-platform); 14/22 }`（两处 module.css 的 `.selector`，行号见上节）
- 原生 `<select>` 用在表单型设置（枚举短选项）：`ui-settings-models/src/client/ModelsSection.module.css`
  - `.input`：`height:32px; padding:0 10px; 0.5px l4; R12; 14/22; bg-layer-1`（L1065-1077）
  - `select.input { max-width:240px; cursor:pointer }`（L1081-1084）
  - `.selectInput { appearance:none; padding-right:32px; 12px 数据 URI chevron 右 12px 居中 }`（L1170-1179）
  - placeholder：`--dsw-alias-label-tertiary`（L1096-1098）
- ui-primitives `ConfigField.module.css` L6-9 也包原生 select：`padding:6px 12px; 0.5px l4; R12; bg-layer-3`
- settings-form `.input`：`height:34px; padding:0 12px; 0.5px l4; R12; bg-layer-3; 13px`（`settings-form/fields.module.css` L115-125）
- 注：`bp-settingSelect` 类名在本仓不存在（全仓 grep 0 命中）。
- 插件管理器安装输入：`height:40px; padding:0 14px; 0.5px l4; R12; bg-layer-3; 13px`（`PluginManagerPage.module.css` L840-850）

## 5. 图标钮

- 官方 icon button 尺寸刻度 = 24 / 28 / 32：
  - 24×24：会话面板行内动作钮（R4，`SessionPanel.module.css` L605-619）；Menu footer/SearchField clear 24×24 R8（`SearchField.module.css` L36-41）；grip 24×24（SessionPanel L389-404）；`wizardClose` 24×24 R8（PluginManagerPage L1224-1236）
  - 28×28：插件管理器 `.iconButton`（`PluginManagerPage.module.css` L645-656：`width/height:28px; R8; color:var(--dsw-alias-label-caption)`）；Modal 关闭钮 28×28 R8（`Modal.module.css` L102-115）；FilesBody `.tool` 28×28、svg 15px、`padding:6px`（`FilesBody.module.css` L244-263）；`.moreBack` 宽 28
  - 32×32：`(pointer:coarse)` 下 `.searchTool` 放大到 32（FilesBody L529-532）
- hover 填充模式：`@media (hover: hover)` 内 `background: var(--dsw-alias-interactive-bg-hover)`，按下 `--dsw-alias-interactive-bg-active`；图标色常从 `label-caption/secondary` 提到 `label-secondary/primary`（PluginManagerPage L658-667、Modal L117-121、FilesBody L271-276）
- 危险图标钮：`.deleteButton` 28×28 R8，`color: var(--dsw-alias-state-error-primary)`，hover `--dsw-alias-interactive-bg-hover-danger`（PluginManagerPage L730-752）
- IconPlus / IconMinus / IconClose 导出情况：
  - 导出渠道：`ui-primitives/src/client/index.ts` L135 `export * from './icons/index.tsx'` → 插件可直接 `import { ... } from '@deepseek-ai/dsh-client-ui-primitives/client'`（如 `PreferenceRow.tsx` L3 的用法）
  - `IconPlusOutlineRegular/Medium`：`icons/index.tsx` L82-85 ✅
  - `IconCloseOutlineRegular/Medium` L142-145、`IconCloseFillRegular/Medium` L148-151、`IconCloseCircleFillRegular/Medium` L154-157 ✅
  - `IconMinus` 不存在（icons/index.tsx、artwork.ts、ui-theme icon-sprite.ts 中 "minus" 0 命中）。官方减号/移出需求以 `IconCloseOutline`/`IconTrashOutlineRegular`(L262-265)/`IconCloseCircleFill` 表达。图标 props 只有 `size`/`className`，色走 currentColor（`icons/props.ts` L1-8）。
  - 树/分组可用：`IconFolderOpenRegular/Medium` L394-397、`IconFolderCloseRegular/Medium` L400-403、`IconChevronDown/Left/Right/UpOutline*` L112-139、`IconTreeCorner*` L406-409。

## 6. 计数 / badge 先例

- 会话面板计数胶囊（最正式的「数字+胶囊底色」）：`.badge { min-width:16px; height:16px; padding:0 5px; border-radius:999px; corner-shape:round; font-size:11px; font-weight:500; font-variant-numeric:tabular-nums; line-height:16px }`，总数款 `.badgeTotal { background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-secondary) }`（`SessionPanel.module.css` L290-317）
- 侧栏切换 count：`width:calc(var(--digits)*1ch); 12px/500/tabular-nums; margin-inline-start:5px`（`SessionPanelToggle.module.css` L142-149）
- 插件管理器：
  - 标题旁状态胶囊 `.statusTag { height:18px; padding:0 7px; font-size:10px; line-height:1 }`（`PluginManagerPage.module.css` L399-404）
  - 节标题旁计数 `.sectionCount`：纯文本 12/18 secondary，与 14/20/500 标题并排（L1630-1634）
  - 运行徽标 `.attemptBadge { padding:0 6px; R8; bg-layer-3; 11/18 secondary }`（L1385-1394）
  - 刷新计数 `.refreshCount { font-variant-numeric: tabular-nums }`（L1953-1956）
- 通用 Pill 原语：`height:24px; padding:0 8px; gap:4px; 999px+corner-shape:round; 12/18; bg-layer-2`（`ui-primitives/src/client/Pill.module.css` L1-14）

## 7. 对话框几何

### Modal 原语
`/Volumes/IPFSJK/Zcode/deepseek-harness/packages/client/ui-primitives/src/client/Modal.module.css`
- 默认宽：`.dialog { width: min(380px, 100%) }`，`padding: 0 0 24px`，纵向 `gap:20px`，`border-radius: var(--dsw-radius-panel)`(R28)，`border:0`，`background: var(--dsw-alias-bg-layer-2)`，`box-shadow: var(--dsw-elevation-prominent)`（L33-48）
- 外层留白：`padding: max(24px, var(--dsh-frame-overlay-top,24px)) 24px`（L6-15）；遮罩 `--dsw-alias-bg-mask-1`（L24-30）
- 头：`.header { padding:22px 24px 12px; gap:8px }`；标题 16/24/500（figma wt510→500）（L70-84）；关闭钮 28×28 R8（L102-121）
- 体：`.body { margin-top:20px; padding:0 24px }`（有 header 时 8px，L133-143）；描述 14/22/400（L124-131）
- 脚：`.footer { display:flex; align-items:center; justify-content:flex-end; gap:8px; padding:0 24px }`（L145-151）
- API（Modal.tsx L50-92）：`title/description/footer/headless/tone='warning'`；footer 为 ReactNode。
- 宽度先例：安装对话框 `min(560px,100%)` + `max-height:min(800px,100%)`（PluginManagerPage L789-793）；更新对话框 `min(460px,100%)`（L2218-2221）。

### MenuSurface
`/Volumes/IPFSJK/Zcode/deepseek-harness/packages/client/ui-primitives/src/client/MenuSurface.module.css`
- 圆角：标准 `--dsw-radius-lg`(R16)、`.compact` `--dsw-radius-md`(R12)（L1-8）；padding 由 Menu 卡给 4px（`Menu.module.css` L10-11）；材质 `--dsw-menu-surface-fill` + backdrop-filter（L21-29）

### 「底部左添加 + 右操作」footer 先例
- DirectoryBrowser（目录选择对话框，最贴近书签弹窗的树+底部栏）：`/Volumes/IPFSJK/Zcode/deepseek-harness/packages/client/ui-directory-picker-browse/src/client/DirectoryBrowser.tsx` L1049-1087
  - 左：`Button variant="outline" icon={<IconPlusOutlineRegular size={14}/>}` 新建文件夹；中：显示隐藏 toggle；`<span className={css.footerGap}/>`（`flex:1 1 0`）撑开；右：Cancel（outline）+ Open（primary），均 `min-width:72px`
  - 栏几何：`.footerBar { flex-wrap:wrap; gap:8px; padding:16px 24px }`（`DirectoryBrowser.module.css` L348-356、L394-400）
- EditorFooter（设置卡）：左 Cancel / 右 Commit，notes 在前（`ui-settings-models/src/client/EditorFooter.tsx` L54-79）
- 危险操作变体：Button 无 danger variant（`Button.tsx` 只有 primary/ghost/outline/toolbar，L8-12）；官方做法是消费者覆写：`.danger` 类重绑 `--dsh-button-outline-color` 30% 红框 + hover 8% 红洗（PluginManagerPage L708-714），或 `.dangerButton` 重绑 `--dsw-alias-button-primary-fill/hover` 为 `--dsw-alias-state-error-primary`（L1487-1490），或菜单行 `.danger`（`Menu.module.css` L352-368：红字红图标 + `--dsw-alias-interactive-bg-hover-danger`）。

## 8. 间距刻度与 hairline

- 官方无 gap/padding 数字 token（spacing.md L19 明言不定义数字刻度；base.css 只定义圆角/动效）。经验常用值集（来源同上各文件）：2、4、6、8、10、12、14、16、20、24、28、32；行间 gap 常用 2（卡列表）/8（行内组）/16-20（节间）/24-32（页组）。
- hover/active 填充 token（`ui-theme/src/styles/design-platform.css`）：
  - `--dsw-alias-interactive-bg-hover`：浅色 rgba(38,49,72,.06)（L245）/ 深色 rgba(255,255,255,.08)（L400）
  - `--dsw-alias-interactive-bg-active`：rgba(38,49,72,.1)（L241）/ rgba(255,255,255,.14)（L396）
  - `--dsw-alias-interactive-bg-hover-danger`（L243/L398）
- hairline = 0.5px，无全局 0.5px 长度 token，但有 DPR 感知变量 `--dsh-hairline-width`（运行时 `max(1, floor(0.5*dpr))/dpr` px，`ui-theme/src/client/styles.ts` L12、L27-34）；Button outline 用 `inset 0 0 0 var(--dsh-hairline-width, 0.5px) var(--dsh-button-outline-color, ...)`（`Button.module.css` L56-60）。分隔线直接写 `0.5px solid var(--dsw-alias-border-l2/l3)`。
- 抬升 token：`--dsw-elevation-stroke: 0 0 0 0.5px var(--dsw-elevation-stroke-color)`；`--dsw-elevation-panel/-prominent/-soft`（`gradient-shadow-text.css` L33-39），描边色默认 l4/l3（L17、L24）。

## 官方度量汇总表

| 维度 | 官方值 | 来源（文件:行） |
|---|---|---|
| 圆角刻度 | 4/8/12/16/20/28 = `--dsw-radius-xs…panel` | ui-theme/src/styles/base.css:18-23；docs/ui-radius.md:30-37 |
| 输入圆角/边 | R12 + 0.5px `border-l4`，focus 变 `state-business-primary` | ui-primitives/Input.module.css:7-14 |
| 输入高度 | 原语 32px；设置选择器 36px；表单 32/34px；大输入 40px | Input.module.css:5；PreferenceRow.module.css:46；ModelsSection.module.css:1068；fields.module.css:116；PluginManagerPage.module.css:841 |
| Input sm 变体 | 无；行内小编辑用 InlineEditor 28px/R8/13px | ui-primitives/Input.tsx:14-24；InlineEditor.module.css:5-15 |
| 字号体系 | 11/12/13/14/16/20/24 + 行高 14/18/20/22/24/28/32 | gradient-shadow-text.css:185-274 |
| 行/细节字号 | 13/20（`--dsw-font-xs-13`） | Menu.module.css:220；SessionPanel.module.css:482 |
| 分组标题 | 14/22/500（页级）· 13/22/500（设置组）· 12/18/500（面板节） | PluginManagerPage.module.css:357-363；GeneralSection.module.css:34-40；SessionPanel.module.css:353-362 |
| placeholder | `--dsw-alias-label-tertiary`（浅场景 `label-dimmed`） | Input.module.css:36-38；FilesBody.module.css:339-341 |
| 设置行 | flex，gap 8，padding 16px 0，0.5px l2 分隔，14/22 标题 + 12/18 描述 | PreferenceRow.module.css:3-40；LanguageRow.module.css:1-40 |
| 树缩进 | 每级 22px（16px 展开槽 + 6px gap），行 padding 5px 10px，R12 | FileTree.module.css:9-11,26-42 |
| 树行区分 | 文件夹图标 tertiary 色；文件彩色 FileTypeIcon；无字重差 | FileTree.module.css:72-81 |
| 会话面板行 | min-height 28px，padding 0 6px，gap 8，R8，13/20，图标 16px，行内动作钮 24×24 R4 | SessionPanel.module.css:470-483,526-539,605-619 |
| 侧栏面板行 | min-height 32px，padding 5px（12−3px），R12，22px 行高 | ui-sidebar/SidebarRoot.module.css:772-790 |
| hover 填充 | `--dsw-alias-interactive-bg-hover`；按下 `…-active`；危险 `…-hover-danger` | design-platform.css:241-245,396-400 |
| 图标钮 | 24×24（R4/R8）行内 · 28×28（R8）标准 · coarse 放大 32 | SessionPanel.module.css:605-619；PluginManagerPage.module.css:645-656；FilesBody.module.css:529-532 |
| 图标导出 | IconPlusOutline✅ IconCloseOutline/Fill/CircleFill✅；IconMinus 不存在 | ui-primitives/src/client/icons/index.tsx:82-157（minus 全仓 0 命中） |
| 计数胶囊 | 16px 高 999px 胶囊 11/500 tabular + `interactive-bg-hover` 底 | SessionPanel.module.css:298-317 |
| 计数文本 | 12/500 tabular（标题旁）；18px 高 10px 状态胶囊 | SessionPanelToggle.module.css:142-149；PluginManagerPage.module.css:399-404 |
| Modal | 宽 min(380px,100%)，R28，bg-layer-2，elevation-prominent，头 22/24/12 padding，体 padding 0 24，脚 flex-end gap 8 padding 0 24，底 padding 24 | ui-primitives/Modal.module.css:33-48,70-76,133-151 |
| MenuSurface | R16（compact R12），卡 padding 4px，item R12、行高 34px（dense 30 / compact 24） | MenuSurface.module.css:1-8；Menu.module.css:10-11,25,209-224,240-265 |
| 底部左添加+右操作 | 左 outline Button + IconPlusOutline 14px；右 Cancel(outline)+确认(primary)，gap 8，padding 16px 24px，动作 min-width 72px | DirectoryBrowser.tsx:1049-1087；DirectoryBrowser.module.css:348-400 |
| 危险操作 | 无 Button danger 变体；`.danger` 覆写 outline 色/hover 洗；`.dangerButton` 覆写 primary 填充；Menu `.danger` 行 | Button.tsx:8-12；PluginManagerPage.module.css:708-714,1487-1490；Menu.module.css:352-368 |
| hairline | 0.5px（`--dsh-hairline-width` DPR 感知）；分隔线 0.5px l2/l3 | docs/web-styling.md:35；ui-theme/src/client/styles.ts:27-34 |
| 抬升 | `border:0` + `--dsw-elevation-prominent`（描边为首层阴影） | docs/web-styling.md:29；gradient-shadow-text.css:33-39 |

给 dsh-browser-plus 的直接对齐建议（均为官方值）：书签行用「min-height 28px / padding 0 6px / R8 / 13/20 / 图标 16px / 行内 24×24 R4 动作钮」或「min-height 32px / R12」两档；树分组每级缩进 22px，分组钮图标走 tertiary；内联编辑用 `InlineEditor`（28px/R8/13px）或自绘 32px/R12/0.5px-l4 输入；placeholder 用 `--dsw-alias-label-tertiary`；对话框套 `Modal`（R28、min(380px,100%)，需要更宽用 className 覆写到 min(460–560px,100%)），底部栏按 DirectoryBrowser 的「左 outline+Plus / flex spacer / 右 outline+primary，gap 8、padding 16px 24px」；计数用 SessionPanel 的 16px 999px 胶囊（11/500 tabular）；删除走 `--dsw-alias-state-error-primary` + `interactive-bg-hover-danger` 的消费者覆写模式；减号图标需自备或改用 `IconCloseOutlineRegular`（官方无 minus）。
