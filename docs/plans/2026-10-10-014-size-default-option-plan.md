# Plan — 2026-10-10-014 尺寸下拉引入「默认」收起项（Session 05.7，用户反馈）

> 验收契约。用户消息含「优先分析当前实现与需要调整的需求，再制定计划推进执行→交付」。
> 前序：Session 05.6（alpha.25）。
> 2.5：用户消息即工单+推进授权。
> 计划审核（阶段 2，独立 Agent）：**APPROVED**（一轮；should-fix 已吸收：onChange 二元解析器显式点名重写——类型加宽后仍类型检查通过、编译器不拦，选中默认会被静默映射回 mobile 并回弹，TDD 例③会逼红但提前写明防首红困惑；行号勘正；术语裁定 默认 正确而非 自动——后者是翻译供应商的持久化数据值，恰与本项「纯 UI 收起态」的分界相反；collapse 后 saved hint 无宿主行为与今日 mobile→pad 同、alpha 亲验时不追）

## 当前实现分析（已核）

- `sizeObject: 'mobile' | 'pad'` 本地 UI 态，**初值 mobile**（BrowserPlusSettings.tsx:194）——打开设置页即展开 Mobile 宽高行（用户嫌冗）。
- 参照系（翻译服务 T42 条件区）：`translate?.provider === 'deepl'/'dsh-llm'` 才渲染条件行，auto/免费源零渲染——用户点名同构。
- 条件行已是分支渲染（:302/:313）——第三态天然零渲染。
- 卸载兜提交已有（切走对象自动落盘草稿）——切回「默认」免费获得。

## 需求 → 任务（T48，单任务）

- `sizeObject` 类型扩为 `'default' | 'mobile' | 'pad'`，**初值 default**；select 加「默认」选项（置顶）。
- default 态：两分支皆 false → 不渲染任何宽高行（同翻译服务 auto 的零渲染形态）。
- locale 新键 `settings.viewport.default`（默认/Default）。
- **诚实边界（沿用 T45 裁定并明示）**：「默认」是纯 UI 收起态（非持久化数据值——与翻译服务 auto 是持久化 provider 值不同）；重开设置页回默认收起；数据面四字段与 schema 默认零变化。
- spec（先红）：①三选项与初值 default、默认态零宽高行（无 textbox/spinbutton、无尺寸标题）；②选 Mobile 展开 mobile 行、选 Pad 换 pad 行；③编辑中切回默认 → 卸载兜提交草稿落对应字段 + 行收起；④既有原子提交/11 字段 reset 不变。

## 执行流程
阶段 2 审核一轮（吸收即 APPROVED）→ T48 TDD → 全门 → alpha.26 装版 + 特征亲验 → 收尾（session-05.7/STATUS/CHANGELOG）+ 汇报（复验移交）。

> 执行结果（阶段 6 回填）：T48（63f1ed8：三选项 default 初值收起/解析器加宽/双语键/五例预选 mobile+两新例）→ 336/336 六门绿（CJK 门再抓注释中文，改英文）→ alpha.26 装版（cmp 三态合一 + default 选项/解析器分支特征亲验 + 重启存活）→ 复验 1 项移交用户。

## 不做的事
- 不把「默认」持久化为数据字段（UI 态裁定不变；数据模型零变化）。
- 不动 StagedSizeRow 提交契约与四字段 schema。
