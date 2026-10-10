# Plan — 2026-10-10-012 尺寸模式 UX 第二轮（Session 05.5，用户 2 项反馈：单击循环切换 + 设置页分组/下拉式尺寸）

> 验收契约。用户录屏参考（iShot_2026-10-10_16.51.49.mp4）未能解析帧内容——按文字描述执行，图标观感列复验项。
> 前序：Session 05（alpha.22）。
> 2.5：用户消息即工单且含「制定计划与任务清单，再逐一推进执行与高可用交付」——执行授权在案。
> 计划审核（阶段 2，独立 Agent）：首轮 **NEEDS REVISION** 必改 5（①「删除 scrim」勘定为**只删 viewportMenuOpen 分支**——scrim 块同时服务右键菜单（F1 例经 context menu 驱动），删净会红；精确清单=删 state :75/aria-expanded :204/viewport Menu 块 :239-254/scrim 的 viewportMenuOpen 操作数与 setter；②循环序共享 seam：viewport.ts 导出纯函数 `nextViewportMode(mode)`，shortcuts 与按钮两消费方（防 onClick 内联第二份拷贝；nav-shortcuts spec 重构后保持绿）；③locale 键枚举（死键/双语门）：删 toolbar.viewport.badge.mobile/pad（唯一消费者随角标亡）；toolbar.viewport.free/mobile/pad **保留**（tooltip 新键引用）；新增 tooltip 键（含 {current}/{next} 参数插值先例 locales.ts:67）+ 2 组标题 + 尺寸对象行标题（选项标签复用 toolbar.viewport.mobile/pad）；④body.spec mock 工厂补两图标 stub 且**发射 data-icon 标记**（全 null mock 下三态断言不可证）；「无 role=menu」限定默认渲染（context Menu 仍挂载）；⑤spec 破坏面清单+对象初值：删 body badge 例/三选菜单例/下拉 scrim 例；settings 四输入断言改**两输入**（对象初值 **mobile** 钉死，pad 行条件不渲染）；inputs[3] 用例改写）+ should-fix 吸收（IconPanelLeft 为官方侧栏收起图标〔SidebarRight.tsx:291 等四处〕弱 pad 隐喻——pad 初选改 **IconCompareSplitOutlineRegular**（双竖分屏），PanelLeft 记为备选、复验定夺；free=Fullscreen/mobile=Compact 维持；数字输入采官方 SettingsValueField 先例 **type=text+inputMode=numeric**（无原生 spinner）+ 72px；组标题照 ModelsSection.module.css 先例 h2 16px/24px/500 label-primary，token 已在白名单**预期零新增**；对象切换卸载兜提交镜像 key 例；spec 命名用「plan-012 T44」前缀防撞号；「翻译 7 行」勘正 6 行）→ 全部吸收，视为 **APPROVED**。

## 用户反馈 → 现状差距（审核）

1. **切换方式**：现状=图标按钮+Menu 下拉三选（T41）；用户要=**单击循环**（默认→Mobile→Pad→默认），不用弹窗；图标随模式**三态差异化**（DSH 风格同类图标）。现状图标恒为 IconCompact+文字角标。⌘⌥M 循环语义已同款（free→mobile→pad→free）——单击=同一循环，语义统一。
2. **设置页**：现状=翻译 7 行平铺 + 尺寸两行平铺（W×H 直接展开）；用户要=①翻译类/尺寸类**分组归类统一**；②尺寸不平铺——按「翻译服务」下拉再展开的**条件区先例**（T42 供应商→模型/key 行）做「尺寸对象」下拉（Mobile/Pad）+ 选中才展开对应宽高行；③数字输入框宽度与内容占位**协调**（现状 Input 默认宽，四数字平铺显松散）。

## 任务清单（逐一 TDD）

### T44 单击循环按钮 + 三态图标
- 按钮 onClick = 现有循环逻辑（setViewportMode 下一档），**删除 Menu 下拉与 scrim 挂载**（无菜单即无需 E-4 scrim）。
- 三态图标映射（执行期对照 icons/index.d.ts JSDoc 选型并记录理由；初拟）：
  - free（默认原网页）→ IconFullscreenOutlineRegular（全宽原样）
  - mobile → IconCompactOutlineRegular（紧凑窄幅）
  - pad → IconPanelLeftOutlineRegular（中宽面板）——观感备选 CompareSplit；最终以 DSH 风格一致性定，列复验。
- 角标（移/板）随三态图标**移除**（图标即状态）；data-pressed 保留（受限态）。
- Tooltip：当前模式 + 「点按切至 {下一模式}」+ ⌘⌥M 键位（navShortcut 通道既有）。
- 验收 spec（先红）：单击派发循环（free→mobile→pad→free）；图标按模式切换（三态断言）；无 role=menu 渲染；tooltip 文案含当前/下一模式与键位。

### T45 设置分组 + 下拉式尺寸配置
- 分组重排：**「翻译」组**（启用/模式/目标语言/翻译服务+条件行）与**「网页尺寸」组**（尺寸对象+条件宽高行）；组标题新类 .bp-settingGroupTitle（样式对照官方 settings 分节，token 入 T25 白名单）；About/重置保持组外。
- 尺寸对象行：select（.bp-settingSelect 官方形态）「Mobile / Pad」二选；选中项**条件展开**对应宽×高行（T42 供应商条件区同构）；本地 UI 态（选中对象）不持久化——仅展开开关，数据仍四字段。
- 两行尺寸 StagedSizeRow 合并为条件渲染的单行（对象=当前选中）。
- 验收 spec（先红）：分组标题渲染与归属（翻译行在翻译组内、尺寸行在尺寸组内）；对象 select 切换展开对应行、未选对象行不渲染；宽高提交仍原子对+R7 行内反馈（沿用）；reset 11 字段不变。

### T46 输入框与占位协调
- 数字 Input 窄幅化：新类 .bp-settingNumber（width 与 4-5 位数字占位协调，如 64px；沿用官方 Input 原语+类叠加）。
- 行内「×」分隔符与两输入等宽对齐；组内行距/标签一致性走查（与 .bp-setting* 现行距一致）。
- 验收 spec：数字输入带 .bp-settingNumber 且 sheet 规则（宽度定值）入白名单断言。

## 执行流程
阶段 2 审核一轮（必改吸收后 APPROVED）→ T44→T45→T46 逐一 TDD → 全门 → alpha.23 装版 + 特征亲验 → 收尾（session-05.5 补登/STATUS/CHANGELOG）+ 汇报（复验移交：单击循环三态图标观感/分组与下拉式尺寸/输入框协调）。

## 诚实预期
- 三态图标为现有官方图标库内的语义近似（库无 phone/tablet 专属图标）——观感以复验为准，可一键换选（映射表单点）。
- 尺寸对象下拉是 UI 展开态（不新增持久化字段）；数据模型仍四字段，向后兼容不变。

> 执行结果（阶段 6 回填）：T44（9bb1a7a：单击循环+三态图标〔Fullscreen/Compact/CompareSplit，PanelLeft 因撞官方侧栏图标记备选〕+共享 seam nextViewportMode+scrim 范围化删除）/T45+T46（a9e6515：分组〔ModelsSection 先例 h2〕+对象下拉条件行〔**分支而非复用**——切对象卸载兜提交，红例抓出复用行会跨对象泄漏草稿〕+官方 SettingsValueField 先例数字输入；实现期修复 StagedSizeRow 卸载闭包陈旧 draft〔StagedKeyInput 教训未搬运〕+ mock 镜像真实 Input wrap 形态〔E-8 元类〕）→ 阶段 4 **PASS-WITH-SHOULD-FIX** 四项落地（afac719：陈旧注释/aria-label 对称〔动态 hint 作可达名〕/模块 doc〔CJK 门禁抓中文注释〕/键位与 type=text 断言补钉）→ 334/334 六门绿 → alpha.23 装版（cmp 三态合一 + T44×8/T45×6 特征亲验 + 重启存活）→ 复验 2 项移交用户 → **hotfix R8**（bcf3e5c/alpha.24）：图标观感拦截——ffmpeg 抽帧+视觉模型取证后三态重选为 Lucide monitor/smartphone/tablet 设备语义族（ISC，几何契约见 device-icons.tsx）。

## 不做的事
- 不改模式引擎/UA/持久化（T40 契约不动——仅换触发 UI）。
- 不引入自定义 SVG 图标（风格一致性优先，仅用官方图库）。
- 不动翻译组内部既有行形态（仅分组归属与组标题）。
