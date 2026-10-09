# Session 03 用户冒烟 hotfix 证据（alpha.7 → alpha.8 → alpha.9 → alpha.10）

## 第三轮（alpha.9 复测反馈 → alpha.10，计划独立审核两轮 APPROVED）

| # | 用户反馈 | 根因 | 处置 |
|---|---|---|---|
| R3-P1 | 窗口化菜单位置不准（全屏正常） | **坐标语义最终定版（E-7/H1）**：params 已是宿主窗口 client 坐标——四否证判别算术（guest-local 被 alpha.8 溢出否证 / screen-DIP 被 alpha.9 位移≈窗口原点否证 / 物理像素被全屏正确否证 / 混合 DPR 被单屏否证）；E-6 同 PR 回填更正 | F7（5a47b3c）：params 直用 + clampPointIntoRect 兜底 + bp-debug-menu 诊断开关；运行时第二证=alpha.10 复测（证伪路径：仍偏则开 debug flag 回报 warn 值） |
| R3-P2a | 前进/后退悬停提示仍未显示 | Chromium 不在 disabled 表单控件上派发鼠标事件——F3 的 Tooltip 直接挂按钮，禁用态永不触发（reload 可用时正常同因吻合）；jsdom 不模拟此抑制 | F8a（523c3c3）：四钮统一包 hoverable wrapper（bp-toolWrap）；键盘聚焦禁用钮仍无提示（官方同款限制，登记） |
| R3-P2b | 要求补前进/后退快捷键（多端安全+入 Cmd+/） | 官方无 back/forward 命令（R2 查证）；平台惯例+三查安全位可选 | F8b（9df4e03）：browserPlus.nav.back/.forward（mac ⌘[/⌘]、win Alt+←/→、linux Ctrl+[/]）register 即入 Cmd+/ 面板；严格焦点语义 resolve（聊天内打字绝不静默导航，N4 决策入 T22 evidence）；键位入按钮 Tooltip 与菜单条目；D-2 注册表提升（生命周期不变） |

## 第二轮（alpha.8 复测反馈 → alpha.9）

| # | 用户反馈 | 根因 | 处置 |
|---|---|---|---|
| R2-P1 | 菜单位置固定右侧不随鼠标（F1 关闭已生效✓） | ~~params 实为屏幕坐标 DIP~~ **已被 R3/E-7 更正：params 实为宿主窗口 client 坐标**（alpha.9 复测否定 screen-DIP 假设；E-6 已回填） | F6（942cddc，screenToClient 减法——已被 F7 更正为 params 直用） |
| R2-P2 | Tooltip 对齐重载样式 ✓（补充记忆：官方"都带快捷键提示"） | 核对官方源：back/forward **无快捷键命令**（官方仅注册 browser.new；page.refresh 归工具栏刷新钮）——官方桌面端 back/forward 从未有键位提示，仅原生 title；重载显示 ⌘R 因 page.refresh 是注册命令。Alt+←/→ 在 desktop:linux 保留表被禁（不可注册） | F3（alpha.8 已交付样式化提示）维持；back/forward 增加快捷键=新增强（有 linux 保留键约束），登记 P3/P4 计划期候选待用户决策 |

流程注记：F6 走 S 级轻量通道（≤2 任务/无 ADR/无契约变更——三问独立审核，2 文案必改吸收）；红证据以"实现 stash 后跑 spec"复原（menu 4+electron-frame 1 红 → 恢复绿）。

## 第一轮（alpha.7 → alpha.8）

> 触发：用户实机冒烟 4 问题（录屏 /Users/aibot/Documents/iShot_2026-10-08_22.32.35.mp4，抽帧取证）。
> 计划：hotfix F1-F5 独立审核两轮（NEEDS REVISION 2 必改 → 修订 → APPROVED）。修复 commit c328b3b。
> 独立验证：PASS（全量 17 文件 114 例+四命令/gate exit 0；三修复与官方源级根因链 9/9 吻合；安装副本三方逐字节一致）。计数勘正：新增 spec 实为 **5 例**（c328b3b 提交信息写 4，此处为准）。

## hotfix 计划归档（补录）

F1 scrim 捕获层（P4）/F2 有界焦点重试（P1）/F3 Tooltip 升级（P3，有意偏离 parity）/F4 答疑与 evidence（P2）/F5 治理留痕（error-log×3+session 补登+STATUS+CHANGELOG）+ alpha.8 装版。审核必改项：①landed 闭锁语义（sync 不闭锁、异步只 focus 不重复 select）②z 序证据勘正（portal 菜单 z1100/浮层 60/scrim 须 z-auto 且为 .bp-root 最后子节点）。

## 四问题根因与处置

| # | 现象 | 根因（官方源码级） | 处置 |
|---|---|---|---|
| P1 | 空白 tab 打开地址栏未聚焦 | `openWithPaneFocus`（ui-sidebar-right shell/close-focus.ts:13-17）：`flushSync(open())` 内执行我方 mount focus → 返回后 `visibleSidebarPane().focus()` 抢焦到 pane 容器（TabLayout.tsx:82 tabIndex=-1） | F2 有界重试：sync attempt 不闭锁；setTimeout(0)（必晚于该同步栈）/rAF×2/150ms 仅 focus；async 才闭锁 landed；用户 pointerdown 取消。error-log E-3 |
| P2 | URL 框末尾"锁"图标疑问 | **官方同款 Go 按钮**：IconLinkOutlineRegular（链条图标，官方 BrowserBody.tsx:97），`.addressBox:focus-within` 才显示（与我方 styles 一致），点击=提交地址（等价回车）。官方 parity 元件，非新增 | F4 答疑（本文件），无代码 |
| P3 | 前进/后退悬停提示"丢失" | 官方 back/forward 仅原生 `title`（BrowserBody.tsx:82-83；需悬停 1-2s）；仅 reload 有样式化 Tooltip。我方移植一致——感知落差非丢失 | F3 升级 back/forward/external 为样式化 Tooltip（有意偏离 parity，用户可见性优先；error-log E-5） |
| P4 | 右键菜单点击页面不消失 | guest WebContents pointerdown 宿主 DOM 零事件：Menu 外点关闭（Menu.tsx:326-332）与 blur 关闭（:409-411，守卫要求 HTMLIFrameElement，webview 不命中）双路径不可达；官方无 webview 页面区域/portaled Menu 右键先例（官方 context-menu 消费仅 TabPanel/JsonTree 等宿主 DOM 面） | F1 scrim 捕获层：menuPoint 非空时 fixed inset:0 z-auto 层（.bp-root 最后子节点），pointerDown/wheel 关闭。error-log E-4 |

## z 序事实（审核轮勘正后）

portal 菜单 `z-index:1100`（ui-primitives Menu.module.css `.portal`，position:fixed）；dockkit float 层=60 / dock 层=10（SidebarRight.module.css:33）；MenuSurface.module.css 仅内部 material `z-index:-1`。scrim 用 z-auto 纯内联样式（零 token，不触 styles.ts/spec），树序晚于 position:relative 的 .bp-content → 后绘在上；1100/60 全在 scrim 之上。

## 已知限制（v1 接受，登记）

1. scrim 吞掉外点首击（不透传页面；对齐多数网页菜单行为；原无 scrim 时宿主 DOM 外点是"关闭+穿透"）。
2. 菜单开着时再右键：首击先关，菜单不移动到新位置（guest context-menu 事件被 scrim 拦截）。
3. keepMounted 隐藏 tab 时 portal 菜单本体可能残留悬浮（T21 既有缺口，非 F1 引入——键盘切 tab 场景；点击切 tab 经宿主外点正常关闭）。留 T21 后续（tab.signal abort 时清 menuPoint）。
4. 后台窗口 rAF/timer 节流：重试链在窗口隐藏时延迟（前台用户触发场景无碍）。
5. pane 祖先存在 transform（dockkit 拖拽）时 fixed scrim 包含块改为该祖先、覆盖域收窄——该场景 webview 仍在 pane 内被覆盖，pane 外宿主点击走 Menu 自身外点关闭，行为不劣化。

## F2 焦点重试设计要点

sync attempt（flushSync 内，瞬时成功必被抢）不闭锁 landed；仅异步 attempt 在 `activeElement===input` 时闭锁。异步只 focus 不重复 select（select 恰一次，spec 锁定）。卸载清理 timers/frames/listener（capture 标志一致）。

## 用户复测清单（alpha.8）

①Cmd+T 空白 tab → 地址栏聚焦+全选（若首次未聚焦，~150ms 内自动恢复）②悬停前进/后退/外部打开 → 0.5s 样式化提示 ③页面右键菜单 → 点击页面任意处/滚动 → 菜单关闭 ④Go 按钮（"锁"形链条图标）：聚焦地址框出现、点击=打开输入的网址（答疑确认即可）。

## 流程改进登记（用户关切）

生产 profile 直装直测的替代方案：独立 dev profile 装版冒烟（dsh CLI 支持 `--profile <name>`；需验证第二 profile 的桌面应用启动路径）——登记为 Session 04 计划期评估项。

**dev-profile 隔离评估结论（Session 04 阶段 0 落档，2026-10-09）**：CLI 机制实证可行——`dsh <name> --from-default-profile desktop` 建制（dsh --help 0.2.0-rc.2：--from-default-profile 从 shipped 模板初始化新 profile）、`dsh plugin --profile <name> add <tarball>` 装版（写入 $DSH_HOME/profiles/<name>/package.json + bundles 列表，与生产 desktop 同机制）、`dsh <name>` 启动。**双实例共存未验**（Electron 单实例锁风险——两 DeepSeek Harness 实例同机并行的数据目录/实例锁行为需实机验证）。处置：Session 04 装版仍走生产 desktop profile（先例已批）；「第二 profile 启动路径实测」列入 Session 04 用户冒烟可选项（非阻塞）。

## alpha.10 正式复测合并清单（Session 04 阶段 0 建立——用户冒烟单一权威载体）

> 口径对齐（Session 04 阶段 0 审核 🟡1 处置）：本节合并 CHANGELOG R3 条目 6 项 + STATUS 位置块口径项（聊天内不动作）+ session-03 记录「未完成/遗留」节 10 项主清单中未被三轮复测消化项，逐条标注覆盖状态；此前 STATUS:29「R3 后清单见本文件」指针落空，本节即为该指针目标。Session 04 收尾冒烟按本清单执行。

| # | 项目 | 来源 | 状态 |
|---|---|---|---|
| C1 | 窗口化右键菜单位置随鼠标 | R3 六项① | 口头覆盖（2026-10-09「基本符合预期」，非正式）——待正式留证（截图/勾选）；证伪路径 bp-debug-menu=1 |
| C2 | 全屏菜单位置 | R3 六项② | 部分（alpha.9 已观察正确）——待正式留证 |
| C3 | 禁用态四钮悬停 Tooltip（back/forward/空白 reload/禁用 external） | R3 六项③ | 口头覆盖仅 back/forward 面——四钮全态待补 |
| C4 | Cmd+/ 面板五命令可见、label 本地化、可编辑 | R3 六项④ | 未覆盖（五命令=browserPlus.new/.translate.toggle/.viewport.mode/.nav.back/.nav.forward） |
| C5 | 页面内/地址栏焦点实按 ⌘[/⌘]（win Alt+←/→、linux Ctrl+[/]）导航生效 | R3 六项⑤ | 未覆盖（端到端实按） |
| C6 | 改键后新键生效（keybindings 持久化，含重启复验） | R3 六项⑥ | 未覆盖 |
| C7 | 聊天输入框内打字按导航键不动作（严格焦点负面用例） | STATUS:29 口径（CHANGELOG 六项缺——本节对齐补入） | 未覆盖 |
| C8 | 02-b 主清单①：工具栏样式视觉对照（官方侧截图并排） | session-03:50 | 未覆盖 |
| C9 | 02-b 主清单②：页内 _blank 链接转新 tab | session-03:50 | 未覆盖 |
| C10 | 02-b 主清单③：重开应用恢复卡（上次页面标题+恢复按钮） | session-03:50 | 未覆盖 |
| C11 | 02-b 主清单④：Cmd+R 重载 + Tooltip | session-03:50 | 未覆盖 |
| C12 | 03 主清单⑧：设置 section 展示 + enabled 改动 profile cordis.patch.yml diff | session-03:50 | 未覆盖 |
| C13 | 03 主清单⑨：zh↔en 语言切换全 UI 即时生效 + 双语截图 | session-03:50 | 未覆盖 |
| C14 | 03 主清单⑩：T21 菜单/T23 设置对照截图（T25 规程） | session-03:50 | 未覆盖 |
| C15 | E-7 坐标语义第二证正式留证（用户口头已记，2026-10-09） | session-03:84 挂账 | 口头覆盖——正式留证随 C1 勾选 |
| C16 | dev-profile 第二 profile 启动路径实测（可选，非阻塞） | 本文件流程改进登记 | 未覆盖（可选） |

勘误登记（Session 04 阶段 0，🟡2 处置）：session-03 记录「下一 Session 启动指令」节（:64）载荷为旧口径（「用户冒烟 10 项结果 + D-1/L-8 复验债 + D-2 P4 前置注记」）——其中 D-2 已于 R3-F8b 提升清偿（同记录 :52 删除线；STATUS 侧 205d3d3 已更正）、冒烟口径已演进为本节合并清单；历史记录不改原文，实际启动指令以用户粘贴的当期版本（含「R3 正式复测 6 项剩余面 + L-8 复验债 + dev-profile 隔离评估」）为准。
