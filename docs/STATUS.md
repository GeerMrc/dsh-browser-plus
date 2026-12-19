# STATUS — 项目进度单点看板

> **用途**：回答三个问题的**唯一权威**文件——「现在做到哪了」「下一个 session 做什么」「活跃债务有哪些」。
> **单源规则**：本文件是「现在到哪」的唯一权威；roadmap 是任务源，progress 是台账细节。状态唯一写入点：session 启动时台账行 🚧 + 当前位置块刷新；阶段 6 原子收尾台账行 ✅ + roadmap 同行 ✅。
> **受控词表**：阶段/里程碑名称只能使用下方登记的名称。

## 里程碑总览（受控词表 + 状态）

| 里程碑 | 可验证定义 | 状态 |
|---|---|---|
| M-P0 立项骨架 | 插件可在真实 desktop profile 加载并接管官方内置浏览器（R1-R6 全 PASS，证据 docs/evidence/） | ✅ 2026-10-08（UI 终证 6 项移交用户冒烟，偏差归 Session 02 阶段 0） |
| M-P1 核心浏览 parity | 对标官方 13 spec 行为面的浏览器 tab 完整可用 | ✅ 2026-10-08（用户冒烟 4 项待确认） |
| M-P2 UX 基础 | 地址栏聚焦/右键菜单/快捷键/设置 section/i18n/样式 parity 基线 | ✅ 2026-10-08（用户冒烟 10 项待确认） |
| M-P3 翻译可用 | 全文+双语翻译三触发路径 + 目标语言随系统 | ✅ 2026-10-09（用户冒烟 C1-C16+翻译链 9 项移交用户侧） |
| M-P3.5 翻译增强 | google 批量化提速 + Edge/auto 可达性 + DSH 模型 LLM | ✅ 2026-10-09（Session 04.5；用户冒烟移交） |
| M-P4 尺寸模式 | free/mobile/pad 三模式 + 可配尺寸 + UA 证据 | ✅ 2026-10-10（Session 05；表行 2026-12-20 补刷——收官事实此前仅在位置块） |
| M-P5 收口 v0.1.0 | 打包分发双向恢复证据链 + 终验交叉验证 + 沉淀产物 | ✅ 2026-12-20（npm `@maricgeer/dsh-browser-plus@0.1.0` 在架 + shasum 三态一致 + TP 配置 + 闭环验收 ALL GREEN；v0.1.1 workflow 激活版同日推进） |

## Session 台账（一行一棒）

| Session | 日期 | 一句话目标 | 状态 | 关键交付（指针） | 债务增减 |
|---|---|---|---|---|---|
| 01 | 2026-10-08 | P0 立项与骨架：治理套件 + 工程基建 + client 工厂契约 + 接管补丁双向验证 + 依赖兼容矩阵 | ✅ | docs/sessions/2026-10-08-session-01.md（6 commits；R1-R6 全 PASS；UI 冒烟 6/6 用户确认） | 🟢+3（L-1/L-3/L-4）🟢−1（L-2 清偿） |
| 02-a | 2026-10-08 | P1 逻辑与载体层：地址校验/TabState+store/控制器+lease/Electron 载体/占位 body 接线 | ✅ | docs/sessions/2026-10-08-session-02a.md（12 commits；R1-R5 过，R4 交互面待用户冒烟+偏差确认） | 🟢+2（L-5/L-6） |
| 02-b | 2026-10-08 | P1 UI 与联动：styles ADR-011/官方 parity 工具栏+Title/T15 联动取证/T16 13 面对标 | ✅ | docs/sessions/2026-10-08-session-02b.md（真收官 6d0954c；R1-R5 全 PASS；冒烟 4 项并入 03） | 🟢+1（L-7）🟢−2（L-5 收口/L-6 清偿） |
| 03 | 2026-10-08 | P2 UX 基础：T20 地址栏聚焦/T21 右键菜单/T22 快捷键框架+冲突矩阵/T23 设置 section/T24 i18n 验收+死键清理/T25 样式 parity 规程 | ✅ | docs/sessions/2026-10-08-session-03.md（10 commits；plan-004 R1-R7 全 PASS；109/109；冒烟 10 项待用户） | 🟢+1（L-8）🟢−1（L-4 T22 清偿） |
| 04 | 2026-10-09 | P3 翻译子系统：T30 host 服务+供应商/T31 全文引擎/T32 双语引擎（独立验收）/T33 状态三触发/T34 设置行+L-8 清偿/T35 UI 接线+快捷键；吸收 R3 复测剩余面与 🟡×4 | ✅ | docs/sessions/2026-10-09-session-04.md（10 commits；plan-005 R1-R8 全 PASS；210/210；D-5 当场清偿；冒烟移交用户；hotfix R4〔E-8 设置页空白〕+R5〔E-9 写入不落盘〕S 级审核 APPROVED→alpha.13） | 🟢−1（L-8 T34 清偿） |
| 04.5 | 2026-10-09 | P3.5 翻译增强：T36 google 批量化提速/T37 Edge 免费源+auto 可达性感知+轮换/T38 DSH 模型 LLM（显式模型，opt-in）；用户需求驱动（加载慢+大陆可达性+DSH 模型复用） | ✅ | docs/sessions/2026-10-09-session-04.5.md（7 commits；plan-006 R1-R6 全 PASS；阶段4 基线 251/251+必改×2；阶段5 C-1 修复→264/264；alpha.15；冒烟移交用户） | 🟢+1（D-6） |
| 04.6 | 2026-10-09 | P3.5 增量完善：用户 7 项反馈——T39 刷新状态同步/T40 翻译中 spinner/T41 模型通道修复/T42 条件配置区/T43 ⓘ 提示/T44 官方 select+SegmentedControl/T45 短标签 | ✅ | docs/sessions/2026-10-09-session-04.6.md（9 commits；plan-007 R1-R9 全 PASS；阶段4 基线 276/276+M-1；阶段5 COMPLETE cmp 三态合一；alpha.16；复验 7 项移交用户） | 无增减 |
| 06.2 | 2026-10-11 | hotfix R9+R10 + 计划轮 R16-R19/R21 + R20 hotfix：R9-R15 书签全链精修 + R16 翻译入口门控/网页语言移除 + R17 原生菜单抑制/clamped 浮层 + R18 apply 期播种 + R19 两入口一致化 + R20 漂移修复 + R21 内容自适应宽/变暗定性/备注上限（plan-017..021 独立审核）（含 cookies 根因分析） | ✅ | docs/sessions/2026-10-11-session-06.2.md（24 commits；beta.4→16；复验移交累计） | 无增减 |
| 06.2 | 2026-10-11 | hotfix R9：星标点击/管理器 in-pane+图标化/书签栏文件夹/菜单避让/保存提示/更名 + cookies 根因分析 | ✅ | docs/sessions/2026-10-11-session-06.2.md（2 commits；beta.4；复验 4 项+决策 1 项移交） | 无增减 |
| 07-08 | 2026-12-09→16 | S07：接管轮 R22（宿主 0.2.2-rc.5 断代修复/合规补装）+hotfix R23 管理器比例/R24 面板天花板；S08：适配轮 R25（宿主 0.3.0-rc.1：准入 engines.dsh 双声明/React19/models-remote 双改，host-upgrade 四步闭环+二次审核 2 必改吸收） | ✅（**R23/R24/R25 三轮合并 beta.20 已生产装版**：六门 395/395+沙箱准入放行+接管补丁生效实证+cmp 三态+重启存活；冒烟七场景移交用户） | docs/sessions/2026-12-09-session-07.md + 2026-12-16-session-08.md + docs/takeover/2026-12-09/ + docs/upgrade/2026-12-16-breakage.md | 新增债：F-1 root 拼写期、0.4 线上界收紧；旧挂账 D-2/D-3→M-P5 |
| 10 | 2026-12-20 | 接管收口轮：全链审核（裁定 0–9）→ B0–B10 整改（六门 422/422 + 沙箱 + 生产装版 + 用户七场景冒烟）→ 建仓 GeerMrc/dsh-browser-plus（CI 双矩阵绿）→ 版本门 → **npm 首发成功** → TP 配置 → v0.1.0 闭环验收 ALL GREEN → v0.1.1 激活批（门6 三小票全清 + smoke.mjs 入库，424/424） | ✅（M-P5 收官；E-15 发布教训归档） | docs/sessions/2026-12-20-session-10.md + docs/takeover/2026-12-20/ + docs/evidence/2026-12-20-takeover/write-off-ledger.md | 🟢−2 大额（D-2 发布链核销、门6 三小票清空）；D-3 转 v0.1.1 起 tag 纪律；新增 v0.2.0 评估项（6 语种 locale） |
| 09 | 2026-12-16 | 精修轮 R26 书签管理器官方对齐（图标单源 trash 危险语汇/列网格定宽/缩进 12+32 层级修复/InlineEditor 处理 28-R8-13/计数胶囊/footer 平衡/死类清理；双路取证+门0 审核 4 必改吸收） | ✅（**beta.21 当日生产装版**：七项红→绿 410/410+六门+冒烟 18/18+沙箱零警告+cmp 三态+重启稳定；冒烟十项移交用户） | docs/sessions/2026-12-16-session-09.md + docs/evidence/2026-12-16-manager-polish/ | 无新增债 |
| 06.1 | 2026-10-11 | UX 第三轮：T54 图标交替/T55 语言时机+如实边界/T56 书签树 v2/T57 管理器+显示偏好/T58 设置折叠双卡 | ✅ | docs/sessions/2026-10-11-session-06.1.md（8 commits；阶段 4 F1-F6 闭环；beta.3；复验 5 项移交） | 🟢 观察 3 条 |
| 06-pre | 2026-10-10 | 扩展轮：T49 焦点释放+beta.1 归档锚点+T50 收藏夹+T51 语言/UA 净化+T52 站点清除+T53 隔离 Agent 档+上游需求单 | ✅ | docs/sessions/2026-10-10-session-06pre.md（10 commits；阶段 4 E1-E5 闭环；beta.1→beta.2；复验 5 项移交） | 🟢 观察 4 条+上游依赖 4 项 |
| 05.7 | 2026-10-10 | P4 增量第四轮：T48 尺寸下拉「默认」收起项（翻译服务条件区同构） | ✅ | docs/sessions/2026-10-10-session-05.7.md（3 commits；plan-014 一轮 APPROVED；alpha.26；复验 1 项移交） | 无增减（🟢 观察 1 条） |
| 05.6 | 2026-10-10 | P4 增量第三轮：T47 尺寸行精简（下拉挂组标题行）+ 输入 56px 四向居中 | ✅ | docs/sessions/2026-10-10-session-05.6.md（4 commits；plan-013 审核必改 1 吸收；alpha.25；复验 1 项移交） | 无增减 |
| 05.5 | 2026-10-10 | P4 增量第二轮：T44 单击循环+三态图标（去下拉）/T45+T46 设置分组+对象下拉条件行+数字输入协调；+hotfix R8（图标设备语义族重选） | ✅ | docs/sessions/2026-10-10-session-05.5.md（8 commits；plan-012 审核必改 5+阶段 4 四项闭环+R8 取证重选；alpha.23→24；复验移交） | 无增减（🟢 观察 3 条） |
| 05 | 2026-10-10 | P4 尺寸模式：T40a 尺寸调研/T40 模式引擎+UA（懒捕获/三注入点）/T41 指定位置下拉+设备框/T42 自定义尺寸即时生效/T43 ⌘⌥M 循环+持久化 | ✅ | docs/sessions/2026-10-10-session-05.md（9 commits；plan-011 审核必改 6+阶段 4 BL-1/SF-2/3/4 闭环；alpha.22；复验 5 项+三件装版期证据移交） | 🟢−1 条件达成（L-3：代码就绪，证据随复验采集）+🟢观察 3 条 |
| 04.9 | 2026-10-10 | 还原即自动刷新 + 稳定性盲区独立审核：T54 restore=reload（loading 门/死码三层清理）；T55 对抗审计（A/B/C CERTIFIED + BLOCKER 网关 abort 契约致 T50 生产失效 + hash/error 守卫） | ✅ | docs/sessions/2026-10-10-session-04.9.md（5 commits；plan-010 审核必改 4 吸收；alpha.21；复验 2 项移交用户） | 无增减（🟢 观察 5 条入台账） |
| 04.8 | 2026-10-09 | 翻译状态稳定性（用户报障 2 项）：T49 导航取消在飞 run+settle 分流/T50 手动取消还原已应用页/T51 restore 失败显性化/T52 多 tab 隔离契约/T53 address 门审计 | ✅ | docs/sessions/2026-10-09-session-04.8.md（6 commits；plan-009 三轮审核 APPROVED；阶段4 两项闭环 be4fb4f；阶段5 release-ready YES 310/310；alpha.20；复验 2 项移交用户） | 无增减（🟢 观察 8 条入台账） |
| 04.7 | 2026-10-09 | 翻译 UX 第二轮：用户 3 项反馈——T46 橙色 token 层级修正（warn-tertiary→warn-primary）/T47 LLM 分批管线（10 段渐进+序号剥离+折一次+120s 上梯）/T48 设置保存反馈+E-11；+hotfix R7（保存反馈 Toast→行内，websearch 范式） | ✅ | docs/sessions/2026-10-09-session-04.7.md（6 commits；plan-008 R1-R6；阶段4 三项落地 f76ec28；阶段5 release-ready YES；R7 S 级四项落地 67d8e62；alpha.18→19；复验 3 项移交用户） | 🟢−1（D-6 清偿：T47 120s 批超时） |

## 当前位置块

- **当前 session**: 10（接管收口轮收官：M-P5 ✅——v0.1.0 npm 在架 + 闭环验收 ALL GREEN + TP 就绪；v0.1.1 激活批已落码（F-4'/F-8'/F-1' 三小票 + 424/424 + 治理收口），待版本门→用户终审→tag/push→workflow 三验）
- **所处里程碑**: M-P5 ✅（2026-12-20）；后续为版本迭代维护期（v0.1.1 workflow 激活为当前发布动作）
- **上一棒**: Session 09（beta.22）— 记录：docs/sessions/2026-12-16-session-09.md；取证：docs/evidence/2026-12-16-manager-polish/（00-05）
- **下一棒**: v0.1.1 发布三验（npm view 0.1.1 / shasum / GitHub Release）→ v0.2.0 规划（候选：6 语种 locale 扩展、翻译缓存去重、双语折叠交互 v2）
- **上游审计结论（2026-12-20 A4）**: 0.3.0-rc.1→rc.4 全消费面（11 宿主包 + Electron 桥 + Menu anchorPoint）**零漂移**（唯一 src diff 为 ui-settings 一处注释）；按「同线审计+按需升级」裁定零命中 → devDeps/dependencies 锚维持 rc.1，engines 区间不动；0.4 线出现时按 E-13 收紧上界。
- **活跃债务**: 🔴×0 🟡×0 🟢×2+1 条件清偿（L-1/L-7 活跃；L-3 代码清偿、证据随 05 复验采集销账）+ 挂账 3 项（F-1 root 拼写期、0.4 线上界收紧、D-3→v0.1.1 起 tag 纪律）+ v0.2.0 评估项（6 语种 locale）—— 正本：docs/progress/progress-P3.5.md + docs/takeover/2026-12-09/ruling-record.md + docs/takeover/2026-12-20/ruling-record.md；**D-2 已核销**（CI+release workflow+TP+npm 全通）
- **更新时间**: 2026-12-20（Session 10 收官：v0.1.0 首发闭环 + v0.1.1 激活批；E-15 归档；M-P4 表行补刷）
