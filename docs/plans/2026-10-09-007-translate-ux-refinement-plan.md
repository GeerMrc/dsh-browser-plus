# Plan — 2026-10-09-007 翻译 UX 完善（Session 04.6，用户 7 项反馈驱动）

> 验收契约。T39-T45 对应用户反馈 ①-⑦ 逐项。
> 前序：Session 04.5 收官（alpha.15，阶段 4/5 各两轮 COMPLETE）。
> 2.5：用户反馈消息本身即本轮工单（含完整执行规范与汇报格式）——计划模式批准（2026-10-09）。
> 计划审核（阶段 2，独立 Agent）：首轮 **NEEDS REVISION**（必改 1：T39 需抑制条款——navigate() 在 loading=true 边沿**保留 address='observed'**〔electron/frame.ts:141-148 spread current〕，失效钩子与 maybeAutoRetranslate 同回调触发会在**旧文档**上过早重译，run 完成写回 translateUrl 后缺陷①经此路径复活，且 fake 通道 observe() 恒落 loading:false 使 R2 spec 无法拦截；修法：maybeAutoRetranslate 增 `frame.loading===true` 早退 + R2 增「extract 不在 loading=true 回调触发」断言）；建议 2 项吸收（settings.spec 破坏面清点入 T42/T43/T44 各行；T45 明确模型行 option 也带 title 全文）。→ 复审 **APPROVED**（2026-10-09，独立 Agent 第二轮：必改 1 与建议 2 逐点核验吸收到位、无失真；两条非阻塞备注——running 跨 reload 窄窗口自愈路径与 R1 措辞陈旧——后者即 M-1 于阶段 4 处置）。

## 根因结论（三路摸底，证据已核）

1. **缺陷①机制**：controller.maybeAutoRetranslate 的 `frame.target.url === this.translateUrl` 早退（controller.ts:263）——刷新同 URL 时新文档使页内注册表失效但状态残留 'done'。修法：订阅回调检测 loading false→true（导航开始）即失效翻译新鲜度（translateUrl=undefined；'done'→'off'）；observed 到达时 auto 路径按 URL≠undefined 重译。in-page 导航同触发——与 T33「did-navigate(-in-page) 自动重译」语义一致化（spec 钉住非回归）。
2. **缺陷③根因**：`remote.session` 是独立 Cordis 服务键（官方 ui-settings-models inject 列表明示，官方仓 index.ts:67-70）；我方只 `ctx.inject(['remote'])` 后读 `scope.remote.session`——属性不可达，modelCatalog 从未被调用（C-1 修了信封没修通道）。修法：`ctx.inject(['remote','remote.session'], scope => ... scope.remote.session.modelCatalog())`（我方 remote.browserPlusTranslate 注入先例同构）。
3. **UI 参照**（websearch + 官方，file:line 已核）：条件配置区=dns-card.tsx:175；ⓘ 提示三件套=IconQuestionOutlineRegular + Tooltip(side=bottom,delayMs=400,maxWidth=320) + infoButtonStyle（websearch section-styles.ts:85-94）；select 官方形态=appearance:none+12px data-URI chevron(#81858C,stroke1.5,right 12px)+0.5px border-l4+radius-md+max-width:240px+focus 态（官方 ModelsSection.module.css:575-622）；「双语/全文」→官方 SegmentedControl（2px-gap 轨道自解紧挨；官方二选一同形用例 ModelsSection.tsx:528-551）；宽度收缩=短 label+title 悬停全文+内容宽（dns-card.tsx:142-143）。

## 任务分解（WBS；TDD 逐一，顺序 T39→…→T45）

| 任务 | 内容 | 验收要点 |
|---|---|---|
| T39 | 刷新状态同步：订阅回调增导航开始失效钩子（loading false→true → translateUrl=undefined、'done'→'off'）；**maybeAutoRetranslate 增 `frame.loading===true` 早退**（审核必改：navigate() 边沿保留 address='observed'，失效与触发同回调会在旧文档过早重译、run 完成写回 translateUrl 使缺陷复活——loading 早退把触发推迟到 did-navigate 后的 observed 回调） | R2 |
| T40 | 翻译中图标：bp-toolBusy 橙色环 spinner；running Tooltip 只显 running 文案不带快捷键 | R3 |
| T41 | 模型选择修复：注入 ['remote','remote.session']；apply spec 钉注入列表 | R4 |
| T42 | 条件配置区：key 行仅 provider==='deepl'；模型行仅 'dsh-llm' | R5 |
| T43 | ⓘ 悬停提示：标题后 ⓘ+Tooltip（desc 文案移入）；About/Reset 保留常驻描述 | R6 |
| T44 | select 官方样式（.selectInput 形态）+「双语/全文」→ SegmentedControl | R7 |
| T45 | 下拉宽度：短 label+title 全文+内容宽（供应商五项 Short 变体；**模型行 option 亦带 title=完整 label**，select max-width:240px 兜底） | R8 |

## 验收条目（R1-R9）

- R1 计划独立审核两轮：NEEDS REVISION（必改 1）→ 修订 → 复审 APPROVED（2026-10-09，结论已补记 header）。
- R2 T39 spec：done→同 URL 导航（loading→observed）→自动重译二次发生（extract 二次调用），状态经历 done→off→running→done；未启用 flag 的 done 状态归 off 不自动重译；**extract 不在 loading=true 的回调里触发**（审核必改断言：失效边沿回调只失效不触发，触发仅在 observed 且 loading=false 的回调）。
- R3 T40 spec：running 按钮带 bp-toolBusy/aria-busy；Tooltip label=running 文案且无 shortcutKeys；styles.spec 新类名入白名单。
- R4 T41 spec：apply 惰性注入含 ['remote','remote.session']。
- R5 T42 spec：provider=deepl→key 在/model 不在；=dsh-llm→反之；=auto/google/bing→均不在。
- R6 T43 spec：标题行后存在 ⓘ（aria-label=标题）；独立 desc 行不再渲染（About 除外）。
- R7 T44 spec：SegmentedControl 渲染+onChange 写 mode；cssText 守卫（appearance:none/chevron data-URI/border-l4/radius-md/max-width:240px）。
- R8 T45 spec：option title=全文、文本=短文案；select 无 width:100%。
- R9 阶段 4 独立回顾（全量唯一责任点）+ 阶段 5 交叉验证 + alpha.16 装版 + 用户复验 7 项。

## settings.spec 破坏面清点（审核建议 2，随 T42/T43/T44 红绿处理）

- mock 工厂（settings.spec.tsx:9-18）需扩 Tooltip/IconQuestionOutlineRegular/SegmentedControl 三导出（否则 T43/T44 import 即全挂）；
- T42：:205-214（默认 provider 下 key 行+warning 断言）、:234-243/:282（FakeConfigForm.mutate 不回发快照，切 provider 后行不出现）、模型行 :372/:382/:397（默认非 dsh-llm 行不渲染；:390 显式 dsh-llm 存活）；
- T44：:216-222/:279 的 getByRole('button') 需随 SegmentedControl 的 role 改写。

## 验证矩阵

单测逐任务红→绿（各 1 次）/ 全量+四命令（阶段 4 唯一 ≤1）/ 安装副本 cmp（阶段 5）/ 用户复验 7 项（收尾）。

## 债务归属映射

沿用 L-1/L-3/L-7/D-6；无新预登记；spinner 色值若无 warning 系 token 则以 state-business-primary 记档（T25 evidence 附注）。

## 高危命令预告

①退/起桌面应用 + dsh plugin --profile desktop add（alpha.16，先例已批）；②治理产物写入无删除。无新依赖。

## 风险

- in-page 导航同触发失效——T33 语义一致化（非回归），spec 钉住。
- SegmentedControl value 须命中 option——controller 枚举钳制（D-5）+resolve 收敛双保险。
- 官方 chevron data-URI 字面灰色（官方注释：data-URI 不能引 CSS 变量）——照抄不 token 化。
