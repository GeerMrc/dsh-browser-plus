# 书签管理器视觉结构审计报告（Agent B，只读，88 次取证；dsh-browser-plus 0.1.0-beta.20）

审计基线确认：`package.json:3` = `"version": "0.1.0-beta.20"`；`lib/client.js`（与 beta.20.tgz 同批构建）中的 `bp-manager*` CSS 规则与 `src/client/view/styles.ts` 逐字一致，以下分析对 beta.20 成立。管理器没有官方对照面（宿主 `ui-sidebar-browser` 全包无 bookmark 代码）——它是插件自创面板，其「官方性」只能来自原语与 token。

核心文件：
- `/Volumes/IPFSJK/Zcode/dsh-browser-plus/src/client/view/BookmarkManager.tsx`（下称 BM）
- `/Volumes/IPFSJK/Zcode/dsh-browser-plus/src/client/view/styles.ts`（下称 ST；cssText 全部在第 100 行单行模板串内，下文以「ST:100 `.bp-xxx`」指代）
- `/Volumes/IPFSJK/Zcode/dsh-browser-plus/src/client/view/device-icons.tsx`（下称 DI）
- `/Volumes/IPFSJK/Zcode/dsh-browser-plus/node_modules/@deepseek-ai/dsh-client-ui-primitives/src/client/{Input.module.css, Input.tsx, Button.module.css, icons/artwork.ts, icons/index.tsx, Menu.module.css}`
- `/Volumes/IPFSJK/Zcode/deepseek-harness/packages/client/ui-theme/src/styles/design-platform.css`（token 值）

## 1. 列宽网格

**书签行构成**（BM:83-95）：`[StagedText 备注 .bp-managerInput][Tooltip>span .bp-managerTitle][select .bp-settingSelect][IconTool −]`，行 gap 8px（ST:100 `.bp-managerRow{...gap:8px...}`）。

**文件夹行构成**（BM:78-82）：`[IconTool +][StagedText .bp-managerInput][IconTool −]` —— 注意文件夹名的 StagedText 用的就是备注输入的同一个类 `css.managerInput`（BM:80 与 BM:86 同传 `className={css.managerInput}`）。

各列现值：
- `.bp-managerInput{width:96px;flex:none}`（ST:78 `managerNoteInputWidth:96`，ST:100）。宽度类存在且文件夹行复用它——即文件夹名输入框只有 96px 宽，与备注列同宽，没有独立的「文件夹名宽列」类。`flex:none` = 不伸缩。行内没有任何 `flex:1` 填充物，文件夹行在 24px − 钮之后直接结束：深度 0 时 − 钮右缘 ≈ 16+24+8+96+8+24 = 176px，其后 ~274px 全是空白。
- `.bp-settingSelect{...width:auto;max-width:240px...}`（ST:100 基础规则）+ 行内作用域 `.bp-managerRow .bp-settingSelect{max-width:132px}`（ST:83 `managerSelectMaxWidth:132`）。width:auto 是关键：select 宽度 = 当前选项（所在文件夹名，BM:90-92 `value={node.id}`）文字宽 + 左 pad 10 + 右 pad 32 + 箭头。顶层书签选项是「顶层」（2 字 ≈ 26px 文本）→ select 总宽 ≈68px；10 字文件夹（BM:80 文件夹名 `maxLength={10}`）→ ≈130-132px 触顶。每行 select 宽随分组名在 ~68-132px 间浮动。
- `.bp-managerTitle{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}`（ST:100）——标题 span 是真正的 flex item（官方 Tooltip 用 cloneElement 注入 props，不包 wrapper，见 `.../ui-primitives/src/client/Tooltip.tsx:236-241`）。flex:1 意味着它吸收 select 宽度变化留下的全部差额 → 标题列右缘逐行参差（460px 行宽下差额可达 64px）。但注意 BM:88 的 JSX 截断 `${child.title.slice(0, 10)}…` 先于 CSS ellipsis 生效，所以视觉「…」位置由「10 字符的像素宽（CJK vs ASCII 不同）+ select 宽度」共同决定 → 截断长短参差。

**截图问题的直接对应**：select `width:auto`（ST:100）+ 仅设 `max-width` 不设 `width`/`flex:none` 固定值（ST:100 `.bp-managerRow .bp-settingSelect`）→ select 左缘参差、标题列可变宽；文件夹行无 flex 填充 → − 钮悬在行中部（深 0 时左缘 152px），而书签行 − 钮右对齐于 426px（460−10−24）→ 两种行的删除钮相距 274px，删除钮不成列；右端对齐只存在于书签行内部。另：行内联 `paddingLeft`（BM:76）覆盖了 cssText 的 `padding:3px 10px` 左分量 → 深度 0 行左缩进 16px，与头/脚的 12px 横向 padding 差 4px，行网格与面板框不对齐。

## 2. 占位符样式

渲染路径：StagedText（BM:23-39）→ 官方 `Input`（`.../ui-primitives/src/client/Input.tsx:17-24`）→ `<span class="[module].wrap bp-managerInput"><input class="[module].input" placeholder=.../></span>`。placeholder 属性由原生 `<input>` 渲染。

- 插件 cssText 没有任何 `::placeholder` 作用域规则（ST:100 全文 grep 仅命中类名 `bp-placeholder`，无伪元素）。
- 官方样式即最终样式：`Input.module.css:36-38` → `.input::placeholder{color:var(--dsw-alias-label-tertiary)}`；`.input{font-size:14px;line-height:22px;color:var(--dsw-alias-label-primary)}`（25-34 行）；`@media (pointer:coarse){.input{font-size:16px}}`（40-44 行）。
- token 值（`design-platform.css`）：亮色 label-tertiary = `--dsw-static-neutral-bluish-600` = rgb(129,133,140)（:67,:265），输入背景 `.wrap{background:var(--dsw-alias-bg-layer-1)}` = bluish-00 = rgb(255,255,255)（:56,:182）；暗色 tertiary = bluish-400 = rgb(173,178,184)（:63,:420）。
- 对比度量化：亮色下占位符 ≈3.7:1（14px 文本，低于 AA 4.5:1），实填文本 label-primary = rgb(15,17,21)（:57,:262）≈18.5:1。

**为何截图「占位符无对比」**：(a) 颜色上占位符与面板内其它元信息（计数、空态、悬停箭头）共用 label-tertiary，弱灰、无斜体/字重差；(b) 结构上 BM:86 对每个书签行无条件渲染全边框、全背景的 32px Input 空壳——无备注的行就是一排 16 个带边框的灰字「备注」盒子，占位文本被包裹在完整输入框 chrome 里，读起来像内容而非空位；且 placeholder 文案同时当 `aria-label`（BM:36），别无区分层。

## 3. 层级信号

文件夹行 vs 书签行的全部差异点（BM:78-82 vs 83-95）：
1. 缩进：同一 walk（BM:74-99）里两类行用同一公式 `16 + depth×20`（ST:93-94 `managerIndentBase:16, managerIndentStep:20`；BM:76）——深度 0 行左 pad 16px，子级 36px。
2. 前导元素不同：文件夹行第一件是 24px `IconTool +`，名字输入起点 = 缩进+24+8 = 深度 0 时 48px；子书签的备注输入起点 = 36px（16+20）。子行文本起点比父文件夹名还左 12px —— 因为 `managerIndentStep(20) < 工具钮+gap(32)`，缩进步长被 + 钮吃掉，层级读反。
3. `.bp-managerRow.bp-managerFolder{margin-top:8px}`（ST:84 `managerGroupGap:8`）——唯一「成块」信号，且对每个文件夹行生效（包括首行）。
4. `.bp-managerFolder{flex:none}`（ST:100）——对列向 body 的 flex item 无视觉效果，纯冗余。
5. 没有其它任何差异：无 `IconFolder`（BM:12 只导入 `IconClose, IconMinus, IconPlus`；`IconFolder` 定义于 DI:86-91 却只用于 BrowserPlusBody.tsx:451、490 的书签栏/浮层）、无字重差、无颜色差（文件夹名在同一个 Input 里，样式与备注输入完全相同）。

**为何截图「层级零差」**：文件夹行与书签行共享 Input 外观 + 同字号同色，唯二区分是「行首多了个 +」和 8px 上边距；20px 缩进步长小于行内 32px 前导偏移，父子行的可编辑文本列几乎共线甚至倒挂；用户无法一眼分辨哪行是文件夹、哪层包含哪层。

## 4. 图标钮

`IconTool`（BM:57-59）：`<button class="bp-managerTool" aria-label title onClick>`，无 size 变体。`.bp-managerTool{...width:24px;height:24px;flex:none;...border-radius:var(--dsw-radius-sm)...color:var(--dsh-alias-label-secondary,var(--dsw-alias-label-secondary))}`（ST:81 `managerToolSize:24`，ST:100）——是 24×24 确认；hover `{color:label-primary;background:interactive-bg-hover}`。

来源：IconClose/IconMinus/IconPlus/IconFolder 全部来自本地 `device-icons.tsx`（BM:12 import；DI:70-75/78-83/86-91/94-99），非宿主 ui-primitives。

device-icons 四个实现 vs 宿主官方：
| | 插件 device-icons（Lucide） | 官方 artwork（`icons/artwork.ts`） |
|---|---|---|
| viewBox | `0 0 24 24`（DI:27 等） | `0 0 16 16`（artwork.ts:36/44/64/88） |
| stroke | `STROKE_WIDTH = 24/14 ≈ 1.714`（DI:23），size=14 渲染时缩到 1px | `ICON_REGULAR_STROKE = 1` + `vector-effect="non-scaling-stroke"`（artwork.ts:9） |
| line cap | `stroke-linecap="round"`（DI:28/72/80/96） | 默认 butt（plus/close 无 linecap 声明） |
| 字形占比 | plus/minus 横臂 `M5→h14` = 14/24 ≈ 58%（14px 盒内 ≈8.2px）；close `M18 6 L6 18` = 50%（≈7px） | plus `M2 8H14` = 12/16 = 75%（14px 盒内 ≈10.5px）；close `M2.5→13.5` ≈ 69%（≈9.6px） |
| 语义覆盖 | 有 folder/plus/minus/close，无 trash | 有 `plus-outline`（artwork.ts:36）、`close-outline`（:44）、`trash-outline`（:64）、`folder-close`（:88）；无 minus |

官方可用而未用：`IconPlusOutlineRegular`（icons/index.tsx:82）、`IconCloseOutlineRegular`（:142）、`IconTrashOutlineRegular`（:262）、`IconFolderCloseRegular`（:399）。

**为何截图「图标不成对」**：(a) 同一插件的工具栏混用两套系统——浏览器工具栏 back/forward/reload/external 用官方 16 网格 icon（BrowserPlusBody.tsx:6-15），管理器面板内全是 Lucide 24 网格圆头 icon，同屏两种字形语言；(b) 同为 14px 盒，Lucide 字形物理小 ~22%（8.2px vs 10.5px 臂长），+、−、× 显得又小又轻，与 24px 按钮盒不匹配；(c) 删除语义用 Lucide minus，而官方删除语汇是 trash（无官方 minus 图标）→ − 钮既不官方也无对仗；(d) 头部 × 的 hover 被特判 `.bp-managerHead .bp-managerTool:hover{background:0 0}`（ST:100）禁掉背景，行内 +/− 却有 hover 背景 → 同面板图标钮 hover 行为不一致。

## 5. 头部计数

markup（BM:103-107）：`<div class="bp-managerHead"><span class="bp-managerHeading">书签管理</span><span class="bp-managerCount">16</span><IconTool(×)></div>`。计数是裸数字 `{rows.length}`（BM:105）——`rows` 在 walk 里同时收文件夹与书签（BM:77-95），所以「16」= 全部节点数而非书签数，且无单位词（无「16 项/16 items」）。

样式：`.bp-managerHead{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:.5px solid border-l2}`；`.bp-managerHeading{font-size:14px;line-height:22px;font-weight:500;color:label-primary;flex:1}`；`.bp-managerCount{font:var(--dsw-font-xxs-12);color:var(--dsw-alias-label-tertiary);flex:none}`（均 ST:100）。间距：heading flex:1 把计数推到最右，计数与 × 钮之间 = head gap 8px；计数 12px/18px 灰字垂直居中，紧贴 22px 高的标题基线区，无分隔符、无括号、无徽章背景——截图里「16」看起来像一截漂着的灰色碎片。

## 6. 底部栏

构成（BM:111-115）：`[IconTool +（新建文件夹）][<span style={{flex:1}}/>][Button variant="outline" size="sm" 清除全部书签]`，`.bp-managerFoot{display:flex;align-items:center;gap:8px;padding:8px 12px;border-top:.5px solid border-l2}`（ST:100）。

两端视觉重量：左端是无文字的 24×24 裸图标钮（title/aria 只有「新建文件夹」）；右端是官方 `Button outline sm` —— `Button.module.css:28-33`：height:28px、12px/18px、padding 0 10px、inset hairline（:56-60）。24px 图标钮 vs 28px 描边文字钮：高度差 4px、语汇差（图标 vs 文字）、且脚部的 + 有 hover 背景方块（头部 × 被禁）→ 底栏左轻右重、上暗下亮，两端不对称。清除按钮文字「清除全部书签」（locales.ts）还是全行唯一红色危险语汇按普通 outline 呈现（无 danger 变体）。

## 7. 行呼吸感

- `.bp-managerRow{display:flex;align-items:center;gap:8px;min-height:34px;padding:3px 10px}`（ST:80 `managerRowHeight:34`，ST:100）。
- 行内容最高件 = 官方 Input `.wrap{height:32px}`（Input.module.css:5）+ 0.5px 边框。`.bp-managerRow` 无 `box-sizing:border-box`（cssText 全文仅 `.bp-toolbar`/`.bp-barDrop` 设了）→ `min-height:34` 按内容盒计，32px 输入 + 3+3 padding → 实际行高 ≈ 38-40px，行高由 Input 的 32px 决定而非 34 常量；输入框上下只留 3px 空隙，视觉上「框顶着框」。
- 官方对照缺口：官方行从不把 32px 控件塞进 3px 呼吸里——设置行 `.bp-setting{padding:16px 0}`（ST:100）配 `.bp-settingControl{min-height:36px}`；官方菜单行 `--dsh-menu-row-height:34px`、`.item{min-height:34px;padding:6px 8px;font-size:13px/20px}`（`.../ui-primitives/src/client/Menu.module.css:25,214-221`）行内容是纯文本无内嵌控件。管理器行 = 34 常量 + 32 输入 + 3px pad 的组合没有官方先例，是「输入行」「菜单行」两种官方节奏的杂交体。
- 叠加 hover：`.bp-managerRow:hover{background:var(--dsw-alias-bg-layer-1)}`，而输入框背景同为 `bg-layer-1`（Input.module.css:9）→ hover 时框融进行背景，只剩 0.5px 边框，呼吸感进一步消失。

## 8. 字体消费表

| 元素 | 位置 | 字体现值 | token? |
|---|---|---|---|
| 备注输入文字/占位符 | Input.module.css:31-32 | `font-size:14px;line-height:22px` | 裸值（官方原语如此）；coarse 指针跳 16px（:40-44）；字体族经 body `--dsw-font-family` 继承 |
| 文件夹名输入 | 同上（复用同一 Input） | 14/22 | 裸值（同上） |
| 标题 span | ST:100 `.bp-managerTitle` | `font:var(--dsw-font-xs-13)` = 13px/20px | token |
| move-to select | ST:100 `.bp-settingSelect` | `font:var(--dsw-font-xs-13)` = 13px/20px | token |
| 头部标题 | ST:100 `.bp-managerHeading` | `font-size:14px;line-height:22px;font-weight:500` | 裸值（对齐官方编译产物的 14/22/500 惯例，非 token） |
| 计数 | ST:100 `.bp-managerCount` | `font:var(--dsw-font-xxs-12)` = 12px/18px | token |
| 空态「暂无书签」 | ST:100 `.bp-managerEmpty` 仅设 `color:label-tertiary` | 无任何 font 规则 → 继承宿主 body 默认 | 未定义（漏网） |
| 清除按钮 | Button.module.css:30-31（sm） | `font-size:12px;line-height:18px` | 裸值（官方原语） |
| 图标钮 aria/title | BM:58 | 非视觉 | — |

字号刻度本身来自 ui-theme：`--dsw-font-xs-13:13px/20px`、`--dsw-font-xxs-12:12px/18px`、`--dsw-font-xxxs-11:11px/14px`（ui-theme 编译产物）。管理器同一行内 14px（输入）与 13px（标题/select）字号不一致——输入框文字比旁边的标题大一号，加重「列不齐」感。

## 根因清单（截图问题 → 代码根因 → 修法方向）

1. **三列未对齐成网格** → `.bp-settingSelect{width:auto;max-width:240px}` + 作用域仅 `max-width:132px`（ST:100，ST:83）：select 宽随当前分组名 68-132px 浮动，标题 flex:1 吸收差额 → select 左缘与标题右缘逐行参差；文件夹行无 flex 填充件（BM:78-82）→ − 钮悬在行中部；行内联 paddingLeft（BM:76）覆盖 cssText 的 10px 行 padding，与头/脚 12px 错 4-36px → 给 select 定宽（如固定 132px 或 `flex:none;width:var(--managerSelectMaxWidth)`）、文件夹行补 flex:1 填充或把 − 钉右缘、把缩进从「行内联 padding」改为行内固定槽位（网格列或统一 padding-left 不被 inline 覆盖）
2. **层级零差** → 文件夹行与书签行样式仅差 `margin-top:8px`（ST:100）+ 前导 + 钮；`managerIndentStep=20 < 24(钮)+8(gap)=32`（ST:94 vs ST:81）→ 子行文本比父文件夹名更靠左 → 文件夹行加 IconFolder（官方 IconFolderCloseRegular 或 DI 现成 IconFolder）+ 字重/颜色差；缩进步长 ≥ 32px 或文件夹名列整体右移使子行严格右于父行文本起点
3. **占位符无对比** → 插件零 `::placeholder` 规则（ST:100），全靠 Input.module.css:36-38 的 label-tertiary（亮色 rgb(129,133,140)，≈3.7:1），且每行无条件渲染全 chrome 输入框空壳（BM:86，BM:36-38）→ 16 个灰「备注」盒读作内容 → 空备注行降级为无边框幽灵文本（hover 才变输入框），或插件作用域加 `.bp-managerInput input::placeholder{color:label-quaternary}` 加大分层
4. **图标不成对** → 管理器图标全来自本地 Lucide device-icons（BM:12，DI:70-99：24 网格、round cap、字形占盒 ~50-58%），与同插件工具栏官方 16 网格 icon（BrowserPlusBody.tsx:6-15）不同源；− 当删除而官方删除语汇是 trash-outline；头部 × hover 背景被特判禁用而行内钮不禁（ST:100 `.bp-managerHead .bp-managerTool:hover`）→ 换官方 IconPlusOutlineRegular/IconCloseOutlineRegular/IconTrashOutlineRegular/IconFolderCloseRegular，统一 hover 行为；或至少把 Lucide 字形占比/linecap 与官方对齐并全插件单源
5. **行/头部呼吸感与计数杂项** → `min-height:34` 实际被 32px Input + 3px padding 架空（ST:80,ST:100,Input.module.css:5）→ 行高 ≈38-40px 且输入框贴行；计数是含文件夹的裸 `rows.length`（BM:105）无单位词；空态无 font 规则；底栏 24px 图标 vs 28px Button 不对称（BM:111-115）→ 行 padding 升至 ≥8px 垂直呼吸（或降 Input 为 28px ghost 行内编辑），计数改「N 项」并排除/分列文件夹，补 `.bp-managerEmpty` 字体，底栏两端统一为同尺寸控件

次要发现（供后续工作）：`bp-managerLabel`(170px)/`bp-managerUrl`(flex:1) 是 cssText 中的死类（无任何 tsx 消费），是 R13 改版前的残留；`.bp-managerFolder{flex:none}` 无效果；styles.spec.ts:116-133 将上述所有现值钉死，改宽度/缩进需同步改测试。
