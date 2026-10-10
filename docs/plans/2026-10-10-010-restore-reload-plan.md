# Plan — 2026-10-10-010 还原即自动刷新 + 稳定性修复面独立复审（Session 04.9，用户 2 项反馈）

> 验收契约。承接 Session 04.8（plan-009，alpha.20）实测后的两项反馈。
> 2.5：用户计划模式批准 2026-10-10。
> 计划审核（阶段 2，独立 Agent）：待跑。

## 反馈与根因

1. **还原不彻底**：翻译完再按 ⌘⌥T/点图标，页面内容还原不彻底——用户建议自动带一次页面刷新。根因（已核实）：in-page restore 依赖注入脚本的节点缓存，SPA 站点 DOM 重建后缓存节点脱离文档——restore 计数照常但可见译文还原不到。**计数检测不可靠；唯一可靠手段是页面刷新（用户判断正确）。**
2. **稳定性修复面盲区复审**：用户实测 plan-009 三条验收（刷新稳定重译/停止不复活/多窗口互不干扰）暂无问题，但要求独立 Agent 审核确认，避免盲区或实现不完整留下隐患。

## T54 还原 = 自动刷新一次

- `restoreOriginal()` 重写：同步收敛（flag off + persistFlag + translateUrl=undefined + setTranslation(off)，任何异步之前——T49 纪律）→ `this.command(() => this.page.frame.reload())`；**不再调用 engine.restore()**。
- T50 手动取消路径（applied>0 → restoreOriginal）升级为「取消即刷新回原文」。
- T51 restore-failed 分支不可达即删（刷新无"还原失败"态；加载失败走既有 frame.error UI）；审核实证的 wedged-done 角落随场景消亡。
- 死码清理：engine.restore / engine.migrate（controller 停用后零 src 引用；migrate 本就死码）+ page-script 的 restore/migrate/stats/reset 四个无引用成员，specs 同步删除/改写。
- 行为契约（spec 先红）：done→⌘⌥T/图标/菜单 → frame.reload 被调 + off + flag off；刷新完成后保持 off 不自动重译（flag off 第一守卫）；手动取消 applied>0 → reload；applied=0 → 不 reload；导航取消路径绝不 reload。
- 诚实预期：每次关闭翻译都整页刷新（滚动位置 Chromium 通常按历史恢复；未保存表单输入会丢）；离线刷新显示加载错误（与手动 Cmd+R 一致）。轻量"不刷新还原"路径被有意放弃——可靠性优先（用户明示）。

## T55 稳定性修复面独立对抗复审

在 T54 落地后的最终态上，独立 Agent（阶段 4 规格、亲跑全门）盲区猎杀：
- settle 形态 × 来源全矩阵（cancelled/user/nav/非导航 error/ok × 各入口）穷举卡死态；
- 标记生命周期跨 remount/rebind/dispose；dockkit 多 session/多 tab 并发边沿；
- T47 LLM 慢 settle（120s 超时/折分兜底）与 T49 补触发交互；
- in-page/SPA 导航重启链、hash-only 边沿、双连续导航；
- T54 新 reload 路径与 invalidate/maybeAutoRetranslate 的全组合；
- spec 空转扫描（SF2 教训）与「声称 vs 树」一致性。
发现 BLOCKER/SHOULD-FIX 全部闭环后装版。

## 执行序列

阶段 2 独立审核一轮（必改吸收后视为 APPROVED）→ T54 TDD → T55 独立复审 + 闭环 → alpha.21 装版 → 阶段 6 收尾（session-04.9/STATUS/roadmap/CHANGELOG）+ 汇报（复验移交：还原即刷新观感 + 三条稳定性验收复核结论）。

## 不做的事

- 不做检测式"部分还原才刷新"（SPA 盲区使检测不可靠，且与用户明示相悖）。
- 不动 extract/apply 页面脚本成员、T47 管线、R7 反馈。
- 不做译文缓存/滚动恢复增强（backlog）。
