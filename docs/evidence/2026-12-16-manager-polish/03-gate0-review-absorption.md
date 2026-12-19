# 门0 独立二次审核结论与必改吸收（2026-12-16）

审核员：独立 Explore Agent（28 次取证）。材料：00-plan + 01/02 取证报告。
总结论：**NEEDS REVISION** —— 覆盖面 9/9 合格、官方值引用无曲解，但 4 项阻塞缺陷；吸收后放行执行。

## 必改项与吸收决策

### 必改 1：导入 specifier 用主入口，禁 /client
依据：`scripts/build.mjs:18-27` BASELINE external 为整串 `@deepseek-ai/dsh-client-ui-primitives`（exact whole-string）；`scripts/gate-bundle.mjs:26` 同表；包根 lib/index.js 仅导出 apply，/client 子路径不在 baseline → esbuild 会内联官方源码、破坏 ModuleLoader factory 契约；且 body.spec.tsx 的 vi.mock 只 mock 主入口。
**吸收**：R26-1/R26-3 的新导入全部走主入口（与 BM:9 现有 Button/Input/Tooltip 同模式）。

### 必改 2：InlineEditor 换内核适配清单 → 改判不采用，走作用域覆写路径
亲证 `InlineEditor.tsx:20-27`：精确解构无 rest——placeholder/maxLength/aria-label/onBlur 均不透传；`autoFocus` 硬编码（多行互抢焦点）；`<textarea rows={1}>` 可 Shift+Enter 多行撑破 34px 行；Enter 存/ESC 弃 vs 现行 blur 提交（BM 头注释契约）；`.editor` 自带 `flex:1 1 auto` 破坏 96px 备注列；jsdom 需 ResizeObserver stub。
**吸收**：StagedText 保持官方 `Input` 内核（placeholder/maxLength/blur 提交/测试钉子全保），以作用域覆写复刻 InlineEditor 完整处理（建议 7 一并采纳——不只抄尺寸）：
- `.bp-managerRow .bp-managerInput{height:28px;border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-base)}`
- `.bp-managerInput input{font:var(--dsw-font-xs-13)}`
- focus 边框 state-business-primary 由官方 Input 原语自带（:focus-within）继承。

### 必改 3：R26-4 选择器条件化
**吸收**：因必改 2 定案 Input 路径，`.bp-managerInput input::placeholder{color:var(--dsw-alias-label-tertiary)}` 成立（input 是 wrap 后代）。防回归钉子语义（官方现值相同，防原语漂移）。

### 必改 4：R26-2 文件夹行 + 钮位置与算术写入
若 + 钮（24px）保留在 IconFolder 与名字之间（前导 56 > step 32）→ 子行文本仍左于父名 24px，层级修复失效。
**吸收**：文件夹行改为 `[IconFolder 16 tertiary][名 flex:1][+钮][trash 钮]`——名字前导 = 16+8 = 24px；+ 钮与 trash 组成行尾动作簇。验收算术（左缘表）：
- 文件夹名文本起点 = 12+24+32d = 36/68/100（d=0/1/2）
- 子行首元素起点 = 12+32(d+1) = 44/76/108 → 各级严格右移 8px ✓

## 建议项处置

| # | 建议 | 处置 |
|---|---|---|
| 1 | 声明根因 3 结构修法取舍 | 采纳（本文件声明）：幽灵文本降级不采纳（非官方发明）；label-quaternary/dimmed 不采纳（官方表单 placeholder 答案 = label-tertiary，dimmed 是搜索场景先例）；「16 灰盒」观感由 28px 化 + hover 反衬缓解 |
| 2 | 「不发明非官方值」措辞 vs step 32 | 采纳：口径改为「官方先例或取证报告推导值」（step 32 = 前导 24+8 严格右移，02 根因 2 背书） |
| 3 | footer sm vs 官方 md | 采纳留痕：官方 DirectoryBrowser 左钮为默认 md(36px)；插件选 sm（两端同高 28px、460px 面板比例考量）——记录为有意偏离 |
| 4 | badge 补 corner-shape/line-height | 采纳：按审核员 C4 完整抄录复刻 |
| 5 | device-icons「整体退役」不成立 | 采纳：仅删 IconPlus/IconMinus/IconClose/IconFolder 四枚；Monitor/Smartphone/Tablet/StarOutline/StarFilled 保留（BrowserPlusBody:28 仍消费） |
| 6 | 行右缘 10→12 对齐头脚 | 采纳：`.bp-managerRow` padding 改 `3px 12px`（左分量仍被 inline paddingLeft 覆盖） |
| 7 | fallback 连 focus/背景一并复刻 | 采纳（见必改 2） |
| 8 | 计数 title/aria 提示 | 不采纳：需新增 locale 键，收益边际；语义不变（节点总数），本轮纯呈现 |

## 审核员 C 项抄录（执行原材料）

- C3 危险钮（PluginManagerPage.module.css:708-757）：`.danger{color:var(--dsw-alias-state-error-primary);--dsh-button-outline-color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 30%, transparent);--dsw-alias-interactive-bg-hover:color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent)}`；`.deleteButton` 28×28 R8、error-primary 色、`:active`/`hover:hover` 内 `var(--dsw-alias-interactive-bg-hover-danger, var(--dsw-alias-interactive-bg-hover))`
- C4 badge（SessionPanel.module.css:290-317）：min-width:16px;height:16px;padding:0 5px;999px;corner-shape:round;11px/500/tabular-nums;line-height:16px；总数款 interactive-bg-hover 底 + label-secondary 色
- C5 DirectoryBrowser footer：左 `Button variant="outline" icon={<IconPlusOutlineRegular size={14}/>}`（默认 md）；spacer `flex:1 1 0`；右 outline+primary 均 min-width:72px
- C1：`InlineEditor` 是值导出但签名不兼容（见必改 2）；四枚目标图标在 icons/index.tsx:82/142/262/400；全包 minus 0 命中

## 测试面（审核员 E 项 + 执行同步清单）

- styles.spec:113-134 metrics toEqual（indent 16/20→12/32、删 managerLabelWidth/managerUrlMinWidth）
- styles.spec:142 managerLabelWidth 派生断言删除；:154 select max-width → `width:132px;flex:none`
- body.spec:10-39 vi.mock 主入口需补四枚官方图标导出
- body.spec:1113-1114 标题断言 `slice(0,10)+'…'` → 全文（CSS ellipsis 接管）
- 新钉子：placeholder 规则、badge 规则、空态 font、死类负断言、head × hover 特判负断言、hover interactive-bg-hover
