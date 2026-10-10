# Plan — 2026-10-10-013 尺寸配置行精简与输入框协调（Session 05.6，用户 2 项反馈）

> 验收契约。用户消息含「优先审核确认后，再制定优化方案推进」——审核已完成（官方 Input.module.css 实测：wrap 高 32px/padding 0 8px/内 input flex:1 左对齐；select 同高 32px；我们仅 width:72px，对 4 位数字偏宽且内容左对齐），方案征得的方向=用户提议。
> 前序：Session 05.5 + R8（alpha.24）。
> 2.5：用户消息即工单且含推进授权。
> 计划审核（阶段 2，独立 Agent）：首轮 **NEEDS REVISION** 必改 1（T47a flex 机制半指定——漏 `align-items:center`：默认 stretch 下 h2 文字顶置与 32px select 中心差 ~4px，恰是本轮要消灭的不协调；且 DOM 断言测不出——补 `display:flex;align-items:center` + 后代规则 `.bp-settingGroupTitle .bp-settingSelect{margin-left:auto}`〔无外溢：组标题下无其他 select〕）+ 吸收 2（字号勘正：官方内 input 14px，4 位 ≈31-34px，56px 留 5-8px 余量——结论不变）/3（类改动为两组共享，翻译组纯文本项视觉中性——走查覆盖）；4 明确**不加 maxlength**（官方 settings-form 零先例 + 超范围粘贴走既有 refuse/回滚路径）/5 aria 重复可接受（heading name-from-content 含选项文本无害）→ 吸收即 **APPROVED**。

## 反馈 → 审核结论

1. **「配置对象」行冗余**：现状=组标题 h2「网页尺寸」+ 独立行「配置对象|select」+ 条件尺寸行——三级层级。用户提议「网页尺寸」后直接接下拉——审核认同：组标题行改为「标题|控件」行（官方 setting 行同构布局），select 挂组标题右侧；「配置对象」行与其 locale 键删除；翻译组保持纯标题（无组级控件，不对称是语义性的）。
2. **输入框与内容不协调**：官方 wrap 高 32/padding 16px 横向，72px 宽对最多 4 位数字显大；内容左对齐。修：56px（4 位 13px 数字 ~32px + padding 舒适余量）+ 后代规则 `.bp-settingNumber input{text-align:center}`（wrap 自带 align-items:center 上下居中 ✓）——四向居中；「×」分隔与两框基线对齐；下拉/输入框高度官方已同 32px，走查 control 列 gap 一致。

## 任务清单（TDD）

### T47a 组标题行合并下拉
- `.bp-settingGroupTitle` 行改 flex（标题 + `margin-left:auto` 挂 select，复用 .bp-settingSelect）；删「配置对象」section 与 `settings.viewport.object` 键（zh/en，i18n 死键门禁）；select aria-label 复用 `settings.group.viewport`。
- spec（先红）：组标题行内含 select（aria=settings.group.viewport）且「配置对象」文本不存在；对象切换/条件行/卸载兜提交/11 字段 reset 契约全部保持。

### T47b 输入框尺寸与四向居中
- `.bp-settingNumber{width:56px}` + `.bp-settingNumber input{text-align:center}`；styles.spec 断言两条规则。
- spec（先红）：输入框 wrap 类 56px 规则与后代居中规则均在 sheet；既有 type/inputMode/原子提交断言保持。

## 执行流程
阶段 2 审核一轮（吸收即 APPROVED）→ T47a→T47b TDD → 全门 → alpha.25 装版 + 特征亲验 → 收尾补登（session-05.6/STATUS/CHANGELOG）+ 汇报（复验移交）。

> 执行结果（阶段 6 回填）：T47a+T47b（f02141e：组标题行 flex 挂下拉〔必改 align-items:center + 作用域后代规则〕/删配置对象行+双语键/输入 56px+四向居中/不加 maxlength）→ 335/335 六门绿 → alpha.25 装版（cmp 三态合一 + 56px/居中/标题行 flex 三特征亲验 + 重启存活）→ 复验 1 项移交用户。

## 不做的事
- 不动翻译组行形态与 StagedSizeRow 提交契约（仅行的宿主位置与样式）。
- 不引入新的尺寸/对齐 token（官方值直接用：32px 高已由原语自带）。
