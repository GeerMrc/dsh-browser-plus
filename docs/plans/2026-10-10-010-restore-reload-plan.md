# Plan — 2026-10-10-010 还原即自动刷新 + 稳定性修复面独立复审（Session 04.9，用户 2 项反馈）

> 验收契约。承接 Session 04.8（plan-009，alpha.20）实测后的两项反馈。
> 2.5：用户计划模式批准 2026-10-10。
> 计划审核（阶段 2，独立 Agent）：首轮 **NEEDS REVISION** 必改 4（①restore-reload 须加 `!frame.loading` 门——导航在飞时 element.reload() 会取消挂起导航劫持用户点击（T50 取消后导航先至 settle 的可达路径；pending 新文档本身就是还原，仅收敛即可）；②页面脚本删除面扩展——四成员删除后 originals/translations/applied maps 变 write-only（读者全在已删成员里），一并删，含 :113-123 空转例（"死码伪装成已实现"同型）；③restore-reload 进行中立即 toggle-ON 是模式切换一等路径——startTranslation 手动路径加 frame.loading 门（flag 先置 enabled，load 完成边沿的 maybeAutoRetranslate 起干净 run）；④不用 command() 包裹——addressRevision bump 会静默丢地址栏半输草稿，untranslate 非地址命令，直接 frame.reload()（保 disposed 检查））+ T55 猎杀面增补 2（controller lab 的 reload stub 不建模真实 reload 错误/ready/loading 分支——E-8/9/11 假件保真元类复查；maybeAutoRetranslate 无 frame.error 守卫的既有边沿）→ 全部吸收，按计划规则视为 **APPROVED**。

## 反馈与根因

1. **还原不彻底**：翻译完再按 ⌘⌥T/点图标，页面内容还原不彻底——用户建议自动带一次页面刷新。根因（已核实）：in-page restore 依赖注入脚本的节点缓存，SPA 站点 DOM 重建后缓存节点脱离文档——restore 计数照常但可见译文还原不到。**计数检测不可靠；唯一可靠手段是页面刷新（用户判断正确）。**
2. **稳定性修复面盲区复审**：用户实测 plan-009 三条验收（刷新稳定重译/停止不复活/多窗口互不干扰）暂无问题，但要求独立 Agent 审核确认，避免盲区或实现不完整留下隐患。

## T54 还原 = 自动刷新一次

- `restoreOriginal()` 重写：同步收敛（flag off + persistFlag + translateUrl=undefined + setTranslation(off)，任何异步之前——T49 纪律）→ **仅当 `!frame.loading`** 时 `this.page.frame.reload()`（审核必改①：导航在飞时挂起的新文档本身就是还原，刷新反而劫持用户点击；该门同时覆盖 done 路径与 T50 取消路径）——直接调用不经 command()（审核必改④：地址栏半输草稿不丢）；**不再调用 engine.restore()**。
- `startTranslation` 手动路径加 `frame.loading` 早退（审核必改③：restore-reload 进行中立即 toggle-ON 是「切模式」工作流的一等路径——flag 先置 enabled 收敛，load 完成边沿的 maybeAutoRetranslate 起干净 run，避免脚本打进将死文档后无声失败）。
- T50 手动取消路径（applied>0 → restoreOriginal）升级为「取消即刷新回原文」。
- T51 restore-failed 分支不可达即删（刷新无"还原失败"态；加载失败走既有 frame.error UI）；审核实证的 wedged-done 角落随场景消亡。
- 死码清理：engine.restore / engine.migrate（controller 停用后零 src 引用；migrate 本就死码）+ page-script 的 restore/migrate/stats/reset 四个无引用成员 + originals/translations/applied 三个 write-only registries（审核必改②），specs 同步删除/改写。
- 行为契约（spec 先红）：done→⌘⌥T/图标/菜单 → frame.reload 被调 + off + flag off；刷新完成后保持 off 不自动重译（flag off 第一守卫）；手动取消 applied>0 → reload；applied=0 → 不 reload；导航取消路径绝不 reload。
- 诚实预期：每次关闭翻译都整页刷新（滚动位置 Chromium 通常按历史恢复；未保存表单输入会丢）；离线刷新显示加载错误（与手动 Cmd+R 一致）。轻量"不刷新还原"路径被有意放弃——可靠性优先（用户明示）。

## T55 稳定性修复面独立对抗复审

在 T54 落地后的最终态上，独立 Agent（阶段 4 规格、亲跑全门）盲区猎杀：
- settle 形态 × 来源全矩阵（cancelled/user/nav/非导航 error/ok × 各入口）穷举卡死态；
- 标记生命周期跨 remount/rebind/dispose；dockkit 多 session/多 tab 并发边沿；
- T47 LLM 慢 settle（120s 超时/折分兜底）与 T49 补触发交互；
- in-page/SPA 导航重启链、hash-only 边沿、双连续导航；
- T54 新 reload 路径与 invalidate/maybeAutoRetranslate 的全组合；
- spec 空转扫描（SF2 教训）与「声称 vs 树」一致性；
- 假件保真复查（E-8/9/11 元类）：controller lab 的 reload stub 只 push 调用不建模错误/ready=false/loading 分支——T54 门与错误路径须由 electron-frame 侧或改造后的 lab 覆盖；
- maybeAutoRetranslate 无 frame.error 守卫的既有边沿（失败导航后 target 仍旧值 × translateUrl 已清的自动重译面）。
发现 BLOCKER/SHOULD-FIX 全部闭环后装版。

## 执行序列

阶段 2 独立审核一轮（必改吸收后视为 APPROVED）→ T54 TDD → T55 独立复审 + 闭环 → alpha.21 装版 → 阶段 6 收尾（session-04.9/STATUS/roadmap/CHANGELOG）+ 汇报（复验移交：还原即刷新观感 + 三条稳定性验收复核结论）。

> 执行结果（阶段 6 回填）：T54（ff49a0b：还原=自动刷新 + loading 门 + 直调不劫持地址草稿 + 死码三层清理，净 −171 行）→ T55 独立对抗审核（用户点名）：验收 A/B/C 三线 **CERTIFIED** + 抓出 **BLOCKER**（真实网关把 abort 折叠为 cancelled outcome 非 rejection——engine 仅在 catch 附 applied，生产中 T50「取消即还原」从未生效；probe 实证半译页面）+ SHOULD-FIX 2（hash-only 边沿整页重译+双语重复 span）+ 3（frame.error 无守卫对错误文档自动跑）→ 三发现全落地（10938b9，含真实 abort 契约 spec 与 E-8/9/11 元类第四发登记）→ alpha.21 装版（cmp 三态合一 + sameDocumentUrl 特征亲验）→ 复验 2 项移交用户。

## 不做的事

- 不做检测式"部分还原才刷新"（SPA 盲区使检测不可靠，且与用户明示相悖）。
- 不动 extract/apply 页面脚本成员、T47 管线、R7 反馈。
- 不做译文缓存/滚动恢复增强（backlog）。
