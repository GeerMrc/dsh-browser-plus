# Plan — 2026-10-10-015 扩展轮（Session 06 前置）：修复 → 归档锚点 → 五项新功能

> 验收契约。三路调研（插件可控面/DSH 宿主边界/社区经验）已完成；三项形态决策经用户确认（五项全做/星标地址栏内末尾常驻/入口式新开隔离 tab）；执行顺序经用户修订（先修 bug→归档→新功能）。
> 前序：Session 05.7（alpha.26）。
> 2.5：用户计划模式批准 2026-10-10（修订版）。
> 计划审核（阶段 2，独立 Agent）：首轮 **NEEDS REVISION** 必改 5（①T49 blur 定位：**仅 submit 路径**（确定性；无守卫的 loading 边沿 blur 会在页面发起的导航中偷走草稿光标）+ 必须中和 T20 恢复的 pending 计时器（released 标志进 attempt 检查——否则键入 submit 在重试窗内被重新聚焦，红例确定失败）；②T50 root-scope store 机制钉死：**store 座不可用**（单注册单 store 且 scope 随 slot 声明固定为 session）——正确路径=apply 作用域 `defineStore({persist:'dsh.browser.plus.bookmarks.v1'}).create()`（navShortcutStore 插件级先例）+ inject face 传**活实例**（uSES 兼容；BL-1 值捕获教训——传快照则 B tab 星标看不到 A tab 新增）；③T51 UA 剥除落点：**不可在 createElement 预设净化 free UA**（会让懒捕获永不触发、默认永 undefined）——正解=捕获保持原始 + dom-ready 捕获后 loadPending 前 setUserAgent(净化值) + defaultViewportUserAgentOr 读时剥除（覆盖 setMode('free') 路径）；剥除定为**无条件**（免设置联动扇出）；④T53 flag 传播：params 仅新鲜创建可达，**重启恢复必须走 BrowserPlusTabState.isolated**（translate/viewport flag 模式：不可信校验读 + withTabFlags 合并）；spec 重启断言只对已导航 tab（无 checkpoint 不持久化任何 flag）；⑤T50 星标几何三事实：input 右 padding 34px 须加宽容纳星标（否则输入文本钻到星下）/addressChanged 覆盖层 right:8px 可能视觉叠星（星标后渲染+背景色）/星标在 form 内必须 type="button"（否则点击提交地址））+ minor 吸收（T51 注入缺口如实改为「首屏早期脚本竞态+子框架不继承」而非 SPA 软导航〔上下文保留 defineProperty 持续〕；T53 入口定为**右键菜单**「新建隔离标签页」〔插件拥有 guide 与自身右键菜单，不碰宿主 tab 条〕；各任务清单内联 i18n/CSS 门检查项）。→ 全部吸收，视为 **APPROVED**。

## 调研结论（证据在案）

- **宿主硬边界**：bridge 仅 acquire/release/onOpenRequested；分区无 `persist:` 前缀=进程内存态（重启即清）；无 session 级控制暴露给插件（Accept-Language 头/HTTP 缓存/httpOnly cookie 清除/guest 焦点）。「cookies 指定目录持久保存」「完整缓存清除」需 DSH 上游扩展——本轮整理为上游需求单。
- **插件侧可行杠杆**：UA 全权控制、页面 JS 通道（localStorage/IDB/caches/SW/非 httpOnly cookie 清除、navigator.languages 覆盖）、workspace 字符串（独立分区=隔离档）、root-scope 全局 store（收藏夹）、HTMLElement.blur/focus。

## 阶段 0：T49 地址栏焦点释放（bug 修复，先行单独交付）

- submit 与导航开始（loading 边沿）→ `addressRef.current.blur()`；尽力 `webview element.focus()`（HTMLElement 基类能力，Electron 下通常移交 guest；不达亦无害——桌面键盘路由 `data-sidebar-browser-frame` 通道兜底）。
- spec（先红）：输入→提交→input 仍聚焦为红→实现后释放；T20 空白 tab 初聚焦不回归（仅用户主动提交后释放）。

## 阶段 0.5：归档锚点（可回滚存档）

- 版本化 **0.1.0-beta.1**（semver beta>alpha.26 覆盖装版 ✓；「扩展前稳定候选」语义）→ build/pack → 装版 + cmp 三态合一 + 冒烟 + 重启存活。
- **git tag `v0.1.0-beta.1`**（注释：六门绿、T49 后、扩展前锚点）。
- 回滚物三重：① tag（源码级）；② beta.1 tgz（仓库根，历轮同置）；③ 治理文档记录锚点与回滚步骤（`dsh plugin --profile desktop add <beta.1 tgz>` 即恢复；E-1 版本纪律满足）。
- 收尾补登（CHANGELOG beta.1 条目 + STATUS 锚点标注）。

## 阶段 0/0.5 执行结果（回填）

- **T49（d790bf1）**：submit 路径释放光标与全选高亮（T20 pending 重试经 ref 停靠的 neutralizer 一并中和；空白 tab 初聚焦行为不变钉住）；338/338 六门绿。
- **归档锚点（2026-10-10）**：`0.1.0-beta.1` 装版（cmp 三态合一+冒烟+重启存活）+ **git tag `v0.1.0-beta.1`**（本仓首个 tag）+ tgz 同置仓库根。**回滚操作**：`/Applications/DeepSeek\ Harness.app/Contents/Resources/runtime/cli/bin/dsh plugin --profile desktop add /Volumes/IPFSJK/Zcode/dsh-browser-plus/dsh-browser-plus-0.1.0-beta.1.tgz`（semver beta>alpha.26 满足 E-1 版本纪律，pnpm file: 判定更新）；源码级回滚 `git reset --hard v0.1.0-beta.1`。

## 阶段 1+：五项新功能（逐一 TDD）

### T50 收藏夹 MVP（Min 浏览器扁平模型先例）
- root-scope store（`dsh.browser.plus.bookmarks.v1`，localStorage 跨会话全局）：`{items: {url,title,addedAt}[]}` + add/remove/clear。
- 地址栏内末尾**常驻星标**（go 按钮之前）：Lucide star 描边/填充双态，14px/1px 同视觉契约（device-icons 同款缩放补偿）；点击按当前 URL 切换（title 取 frame 快照）。
- 右键菜单「书签」子菜单（MenuEntry submenu 现成）：列表（title+url）点击经 loadUrl 导航；尾部「清除全部书签」（danger）。
- spec：store 往返/星标两态切换/子菜单渲染与导航派发/清除全部/scrim 复用。

### T51 网页语言偏好 + UA 净化
- 设置「网页语言」行（configForms `web.language`：auto/zh-CN/en/ja…；auto 跟随 DSH locale）。
- 生效：①free 默认 UA **剥 Electron token**（Google 登录兼容社区路径，兼顾客述③）；②导航完成后页面注入 `navigator.languages/language` 覆盖（JS 检测层；**不影响** http 头协商——上游项，诚实标注）。
- spec：默认 UA 无 Electron token/注入按设置派发/auto 跟随既有通道。

### T52 页内站点数据清除
- 右键菜单「清除站点数据」：当前 origin 的 localStorage/sessionStorage/IndexedDB/CacheStorage/SW 注销/非 httpOnly cookies（page channel 一次脚本）→ 完成后自动 reload（可见反馈）。
- 诚实：HTTP 缓存/httpOnly cookie 不在能力内（上游项）；内存分区下重启本即全清。
- spec：脚本序列/菜单派发/无 channel 降级禁用。

### T53 Agent 隔离档
- 入口「新建隔离标签页」：TabState `isolated?: true` → workspace key `agent:` 前缀 → 宿主独立内存分区（天然不碰日常数据）；Title 角标「隔」。
- browser-use/MCP 远景入需求单不实施。
- spec：isolated→workspace key 派发/角标/双 lab key 隔离断言。

### 附：上游需求单（文档）
`docs/upstream-bridge-requests.md`：persist: 分区、session.acceptLanguages、clearCache/clearStorageData、guest focus 桥方法——各附调研证据与用例。

## 执行序列
落盘本计划 → 阶段 2 审核一轮（吸收即 APPROVED）→ T49 → 归档锚点 → T50→T51→T52→T53 逐一 TDD → 阶段 4 独立审核 → 阶段 5 交叉验证 + alpha.27 装版 → 收尾六件套 + 按用户格式汇报（含回滚锚点位置用法、复验清单）。

> 执行结果（阶段 6 回填）：T49（d790bf1）/归档锚点 beta.1（c5bf186+tag）/T50（c626565）/T51（f4c378d）/T52（4bee928）/T53+上游单（12f9bbd）→ 阶段 4 独立审核 **NEEDS REVISION**：E1 阻断（T53 隔离档**仅类型存在**——四处接线断裂〔8 参未传/params.isolated 无读者/createPage 未收/withTabFlags 未并〕，菜单入口建的是普通 tab；单测各自手动注入标志故全绿——**组合无spec 的经典盲区**）+ E2（同 URL reload 丢语言注入〔dedup 无导航重置〕）+ E3（UA 净化 spec 空转〔假 UA 无 Electron token，删实现仍绿〕）+ E4（带 URL 建 tab 无释放 seam）+ E5（cookie path 措辞）→ 全落地（2d0e291；端到端 spec 补齐组合面）→ 356/356 六门绿 → **beta.2** 装版（semver beta.2>beta.1 满足 E-1；cmp 三态合一 + 六特征亲验 + 重启存活）→ 复验 5 项移交用户。

## 诚实预期
语言偏好影响 JS 检测层非 http 头（Google 地区仍随 IP）；Gmail 登录「大概率可用」非保证且不跨重启；数据清除不含 HTTP 缓存/httpOnly；隔离档同 workspace 内共享。

## 不做的事
不改 DSH 宿主代码；不做收藏嵌套文件夹；不做 browser-use/MCP 实施部分；不动翻译/尺寸子系统契约。
