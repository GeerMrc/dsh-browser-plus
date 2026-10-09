# Plan — 2026-10-09-008 翻译 UX 完善第二轮（Session 04.7，用户 3 项反馈）

> 验收契约。T46-T48 对应用户反馈 ①橙色 ②LLM 分批 ③保存反馈。
> 前序：Session 04.6 + hotfix R6（alpha.17）。
> 2.5：用户反馈消息即工单（含执行规范）；计划模式批准 2026-10-09。
> 计划审核（阶段 2，独立 Agent）：首轮 **NEEDS REVISION**（必改 4：①编号剥离须「序号匹配制」——仅当行首序号==该行期望序号（第 i 行匹配 i+1）才剥并列举分隔符字符集（半角 . 、全角１．、)、markdown **粗体**），防无差别剥离吃掉以数字开头的合法译文；②超时分类须钉死路径——120s 批超时归 network（入既有 RETRY_DELAYS_MS 梯，与 classifyTransport 语义一致），不折分；若梯接进 consume，RATE_LIMIT spec 须假定时器；③deeplKey blur 提交须补「聚焦时切走 provider 令行卸载→React 不触发 blur→已输入未提交静默丢失」用例（effect cleanup 提交）+ 两处 spec 破坏面（settings.spec T42 key 写入例与 R5 契约例均补 blur）；④T46 evidence 同步——docs/evidence/T25-style-parity.md:9 的 state-warn-tertiary 列目随 token 替换；T48 Toast 注册对齐官方先例放 plugin apply 级而非 whileServed 内（namespace 停服即卸载 Toast）；另补观察：page-script 单段>2000 字符过 host 闸门即整 run batch-invalid，入诚实预期）→ 复审 **APPROVED**（2026-10-09，第二轮：R3 残留互斥句勘正为 network 入梯+序号匹配制措辞升级后无剩余必改）。
> 执行结果（阶段 6 回填）：T46（1ac2fdc）/T47（d46c3aa）/T48（d7b2e21，含 E-11 存量缺陷）→ 阶段 4 独立审核 **PASS-WITH-SHOULD-FIX**（SF1 真实 host 把信号中止转为 finish{kind:'aborted',code:UNKNOWN}，旧映射归 provider-failed 不上梯且触发折分——llmFinishCode kind-aware 修正 + host 真形例红绿重做〔f76ec28，stash 法证红〕；SF2 序号不匹配例单段早退空转→两行批重做；SF3 2000 字符腿补例）→ 阶段 5 交叉验证 **release-ready YES**（六门亲跑 305/305；负面约束全守；tarball 自包含）→ alpha.18 装版（cmp 三态合一）→ 复验 3 项移交用户。必改②的「归 network」在 d46c3aa 首版仅对裸抛路径成立（mock 形态缺陷），f76ec28 后在 host 转换路径同样成立——教训入 session-04.7 踩坑节。

## 根因结论（三路独立调研，证据在案）

1. **橙色未生效**：warn-tertiary 是官方背景 tint 级 token（dark=amber-900 rgb(39,36,31) 近黑棕 / light=amber-100 近白）——特异度/源序无问题，token 选错层级。正确=warn-primary（amber-500 #f59e0b，双主题同值，官方 StateDot/Tag 图标级 color 先例，主题注册表保证）。证据：官方 design-platform.css:257/:375/:259/:377、StateDot.module.css:22。
2. **LLM 无限翻译中**（算术坐实）：engine 页 60 段→一次 llm.stream 全量（30-150s/次）；行数错位→对半折分整批重生成最坏 119 次调用（10-60 分钟/页）；进度仅页级（零中间反馈）；LLM 路径无自身超时（官方 5min idle watchdog 只兜无 chunk 黑洞）。社区经验（沉浸式翻译/issue #1511）：≤10 段+≤2000 字符/批；剥离输出行首编号再校验；只重试失败段；~101s 超时。
3. **保存反馈**：官方唯一同场景先例=session-log 保存 Toast（configForms 即时行→saved/failed Toast 挂 shell.overlay；busy 禁用；官方 skill 明文不报 pending、transient 结果用全局 Toast）；mutate false/reject UI 层不区分，失败行值自动回滚（官方 recover）。

## 任务分解（WBS；TDD 逐一 T46→T47→T48）

| 任务 | 内容 | 验收 |
|---|---|---|
| T46 | token 修正：bp-toolBusy color warn-tertiary→warn-primary；INVENTORY+断言同步 | R2 |
| T47 | LLM 分批管线：engine dsh-llm 页=10 段（渐进上屏+每批进度）；provider **序号匹配制**剥离（仅第 i 行行首匹配 i+1+分隔符集〔.．、)）及 markdown 粗体〕才剥）→对半折一次→逐段兜底；maxTokens clamp(1024,×3,4096)；**批超时 120s 归 network 分类**（入既有 1s/2s/4s 梯；RATE_LIMIT 类 spec 用假定时器）；批并发 2；单段 system prompt 措辞修正 | R3 |
| T48 | 保存反馈：save-notice store（busy/notice/sequence）；commit 包装（false+catch 同归 failed）；Toast 挂 shell.overlay（成功 tone=success；**注册放 plugin apply 级**，官方 session-log index.ts:38 同款，不进 whileServed）；busy 禁用；deeplKey 改 blur 提交（**effect cleanup 兜卸载丢键**）；locale saved/failed 两键 | R4 |

## 验收条目（R1-R6）

- R1 计划独立审核 APPROVED（一轮）。
- R2 T46：cssText 断言 warn-primary；白名单绿。
- R3 T47 spec：页大小按供应商分派（dsh-llm=10/其余 60）；渐进 apply（第一批即回填）；**序号匹配制剥离**（第 i 行行首匹配 i+1+分隔符集才剥）；折一次上限+逐段兜底；**超时 120s 归 network 入既有梯**（RATE_LIMIT 例假定时器）；maxTokens 算术；并发 2 顺序保持；单段 system 措辞。
- R4 T48 spec：状态机转移；成功/失败 Toast 渲染+dismiss（key=sequence）；busy 禁用；deeplKey blur 提交 + **聚焦中行卸载（切 provider）时已输入键不丢（cleanup 提交）**；catch 归 failed；settings.spec 两处既有例随 blur 化改写（T42 key 写入例、R5 契约例）。
- R5 阶段 4 独立回顾（全量唯一责任点）+ 阶段 5 交叉验证 + alpha.18 装版。
- R6 用户复验 3 项（橙色显示/LLM 分批渐进可见+有结果/保存 Toast）。

## 诚实预期

LLM 整页仍慢于免费源（质量选项定位）：10 段×6 批≈1.5-6 分钟/页（并发 2 减半）；第一批译文 ~1 分钟内上屏、进度持续、可取消——从黑盒静默变渐进可见。单段 >2000 字符（host 闸门）仍整 run batch-invalid（page-script 不预切，既有行为，登记观察）。

## 不做的事

%% 分隔符（编号剥离已解回显）；行内已保存浮字（官方 skill 反对）；报"保存中"（官方不报 pending）；label-quaternary 官方同样未定义（镜像不动）。

## 高危命令预告

退/起桌面应用 + dsh plugin --profile desktop add（alpha.18，先例已批）；治理产物写入无删除；无新依赖。
