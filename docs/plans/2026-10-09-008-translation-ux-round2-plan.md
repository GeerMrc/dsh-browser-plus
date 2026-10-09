# Plan — 2026-10-09-008 翻译 UX 完善第二轮（Session 04.7，用户 3 项反馈）

> 验收契约。T46-T48 对应用户反馈 ①橙色 ②LLM 分批 ③保存反馈。
> 前序：Session 04.6 + hotfix R6（alpha.17）。
> 2.5：用户反馈消息即工单（含执行规范）；计划模式批准 2026-10-09。
> 计划审核（阶段 2）：（结论随审核补记）

## 根因结论（三路独立调研，证据在案）

1. **橙色未生效**：warn-tertiary 是官方背景 tint 级 token（dark=amber-900 rgb(39,36,31) 近黑棕 / light=amber-100 近白）——特异度/源序无问题，token 选错层级。正确=warn-primary（amber-500 #f59e0b，双主题同值，官方 StateDot/Tag 图标级 color 先例，主题注册表保证）。证据：官方 design-platform.css:257/:375/:259/:377、StateDot.module.css:22。
2. **LLM 无限翻译中**（算术坐实）：engine 页 60 段→一次 llm.stream 全量（30-150s/次）；行数错位→对半折分整批重生成最坏 119 次调用（10-60 分钟/页）；进度仅页级（零中间反馈）；LLM 路径无自身超时（官方 5min idle watchdog 只兜无 chunk 黑洞）。社区经验（沉浸式翻译/issue #1511）：≤10 段+≤2000 字符/批；剥离输出行首编号再校验；只重试失败段；~101s 超时。
3. **保存反馈**：官方唯一同场景先例=session-log 保存 Toast（configForms 即时行→saved/failed Toast 挂 shell.overlay；busy 禁用；官方 skill 明文不报 pending、transient 结果用全局 Toast）；mutate false/reject UI 层不区分，失败行值自动回滚（官方 recover）。

## 任务分解（WBS；TDD 逐一 T46→T47→T48）

| 任务 | 内容 | 验收 |
|---|---|---|
| T46 | token 修正：bp-toolBusy color warn-tertiary→warn-primary；INVENTORY+断言同步 | R2 |
| T47 | LLM 分批管线：engine dsh-llm 页=10 段（渐进上屏+每批进度）；provider 剥离行首编号后校验→对半折一次→逐段兜底；maxTokens clamp(1024,×3,4096)；批超时 120s（可重试走既有梯）；批并发 2；单段 system prompt 措辞修正 | R3 |
| T48 | 保存反馈：save-notice store（busy/notice/sequence）；commit 包装（false+catch 同归 failed）；Toast 挂 shell.overlay（成功 tone=success）；busy 禁用；deeplKey 改 blur 提交；locale saved/failed 两键 | R4 |

## 验收条目（R1-R6）

- R1 计划独立审核 APPROVED（一轮）。
- R2 T46：cssText 断言 warn-primary；白名单绿。
- R3 T47 spec：页大小按供应商分派（dsh-llm=10/其余 60）；渐进 apply（第一批即回填）；编号剥离（回显"1. xx"场景）；折一次上限+逐段兜底；超时 120s 分类 provider-failed+重试梯；maxTokens 算术；并发 2 顺序保持；单段 system 措辞。
- R4 T48 spec：状态机转移；成功/失败 Toast 渲染+dismiss（key=sequence）；busy 禁用；deeplKey blur 提交；catch 归 failed。
- R5 阶段 4 独立回顾（全量唯一责任点）+ 阶段 5 交叉验证 + alpha.18 装版。
- R6 用户复验 3 项（橙色显示/LLM 分批渐进可见+有结果/保存 Toast）。

## 诚实预期

LLM 整页仍慢于免费源（质量选项定位）：10 段×6 批≈1.5-6 分钟/页（并发 2 减半）；第一批译文 ~1 分钟内上屏、进度持续、可取消——从黑盒静默变渐进可见。

## 不做的事

%% 分隔符（编号剥离已解回显）；行内已保存浮字（官方 skill 反对）；报"保存中"（官方不报 pending）；label-quaternary 官方同样未定义（镜像不动）。

## 高危命令预告

退/起桌面应用 + dsh plugin --profile desktop add（alpha.18，先例已批）；治理产物写入无删除；无新依赖。
