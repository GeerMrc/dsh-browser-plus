# Plan — 2026-10-08-003 P1-b UI 与联动（Session 02-b）

> 验收契约。命名空间：裸 R# = 本包验收；FR-R# = 定稿§7 风险。
> 前序审核（阶段 0）：PASS（🟡×2 已于启动时处置：dont-do E-2 镜像条目、STATUS 位置块刷新）；用户冒烟 6/6 确认 + R4 偏差接受（2026-10-08，plan-002 附条件闭合）。
> 输入：Session 02-a 移交三清单（session-02a 记录「下一步」节）+ 官方 bundle CSS 产物形态取证（本文件 §事实）。

## 决策事实（T14 前置取证，2026-10-08）

官方 npm tarball `lib/client.js` 中 CSS Modules 的产物形态 = **内联 CSS 字符串字面量 + 编译期固化哈希类名**（`const css = ".SB_kFW_root{...}"`；31 规则块 / 23 类名 / 247 行 / 42 处 `--dsw-*` token / 1 条 :global），**且带运行时注入块**：创建 style 元素设 `data-plugin`/`data-plugin-css="<包名>/Browser.module.css"` 幂等 append head，宿主 `claimStyles()`（modules/src/client/system.ts L71-81）在物化期按此属性认领。**决策 = 方案 C'**（ADR-011）：自建 `bp-` 前缀确定性类名 + cssText 模块 + 一次性注入 helper，**注入对齐官方契约**（data-plugin/data-plugin-css 属性 + DOM 查询幂等，claimStyles 可认领）；`:global(...)` 以编译期展开形态（裸 `html:has([data-dockkit-pointer]) .bp-webview`）写入。tsdown 迁移与 postcss 插件排除（ADR-011 Alternatives）。详见 docs/decisions/adr-011-css-carrier-injection.md。

## 目标

P1 收口：工具栏样式 parity（官方 token 体系）+ 弹窗/聊天联动取证 + 回归基线（13 面对标定稿）。M-P1 里程碑达成。

## 任务分解（WBS）

| 任务 | 内容 | 验收要点 | 前置 |
|---|---|---|---|
| T14a | styles 模块（ADR-011）：`src/client/view/styles.ts` —— `bp-` 前缀确定性类名映射（23 类名对位官方）+ 全量规则 cssText（31 规则块移植；剔除 iframe 专属 sandbox 面〔sandboxOff/sandboxWarning〕，webview 规则与裸指针规则保留）+ 注入 helper（document 守卫；style 元素设 data-plugin="dsh-browser-plus" + data-plugin-css="dsh-browser-plus/Browser.module.css"，DOM 查询幂等——对齐官方与 claimStyles 契约）；TDD 证红→绿 | R1 | 无 |
| T14b | BrowserPlusBody 官方 parity 重写：toolbar（后退/前进/重载+Tooltip/地址栏+Go(:focus-within)/外部打开——官方 7 控件减沙箱 toggle〔随 L-5 有意去除〕）+ 失败卡/恢复卡（官方条件：restoreTarget !== undefined 即渲染覆盖层，含标题+URL+按钮）/unknown 态标记/aria-busy；`props.actions` 依赖对齐；内联样式全部迁 styles。**组件 spec 同任务证红→绿**（控件/禁用态/unknown/alert/恢复卡/submit/依赖数组） | R2 | T14a |
| T14c | BrowserPlusTitle 升级（对照官方 BrowserTitle：PropsRuntime+PropsStore、无 locale）：IconGlobe 图标 + `currentBrowserPlusTarget` 标题同步 + tab.title 兜底；title seat 去掉 locale（L-6 清偿）。**组件 spec 同任务证红→绿** | R3 | T14a |
| T14d | 装版（alpha.5）+ 样式 parity 用户对照（token 清单核对自动 + 视觉确认用户）；Carry-forward 清偿（依赖数组） | R3 | T14b/c |
| T15 | 联动取证与断言：弹窗转 tab 控制器链已有 spec——补 ui-chat 联动断言（kind 'browser' 探测在我们 in-force 下成立——manifest/registration 层断言）+ 弹窗真实路径归用户冒烟；`revealIfOpened:false` 语义取证（DSH 源码） | R4 | T14b |
| T16 | spec 补齐（body/title 已随 T14b/c 同任务交付）：frame 契约面（emptyBrowserPlusFrame/状态形状）、apply client（装配断言：store 单例三 seat 共享/keepMounted 双条件/降级分支）、apply host（stub）；navigation 面豁免登记（L-5 wontfix）；对标表定稿入 testing.md（官方实为 12 spec 面 + 1 共享 harness 已镜像；补 5 后我方 ≥12 spec 文件） | R5 | T14b/c |

## 验收条目（R1-R5）

- **R1** styles 模块单测：注入恰一次（幂等守卫=DOM 查询 data-plugin-css）、style 元素双属性（data-plugin/data-plugin-css）入 head、类名映射与 cssText 类名集一致且**全部以 `bp-` 开头**（天然覆盖任意官方构建哈希）、规则含 `--dsw-alias-`/`--dsw-radius-`/`--dsw-font-` 家族与**裸指针规则** `html:has([data-dockkit-pointer]) .bp-webview`（:global 的编译期展开形态）、31 规则块移植面。
- **R2** body 组件测试（官方 parity 口径）：官方 7 控件减沙箱 toggle=6 控件在位、后退/前进随 canGoBack/Forward 禁用、重载 disabled={target===undefined || mountEpoch===0}（官方双条件）、地址栏 aria-label、失败卡 role=alert、恢复卡条件=restoreTarget !== undefined（官方覆盖层语义）、表单 submit 触发 loadUrl、`props.actions` 在 effect 依赖中。
- **R3** title 组件测试（icon+标题同步+tab.title 兜底）+ 装版 alpha.5 后样式 parity：token 核对自动断言（cssText 含官方同面 token 集）+ 用户视觉确认（冒烟清单）。
- **R4** ui-chat 联动断言（`tabs.get('browser')` 探测链：我们注册的 kind 在 force——registration 断言进 apply spec）+ `revealIfOpened:false` 语义取证记录（DSH openTab options 源码行号入 evidence）+ 弹窗真实路径用户冒烟项。
- **R5** spec 文件 ≥12（+5：frame/body/title/apply-client/apply-host）；13 面对标表定稿（navigation 豁免注明 L-5）；全量四命令+gate 绿；testing.md 更新。

## 验证矩阵

| 验证面 | 触发 | 责任阶段 | 采信规则 |
|---|---|---|---|
| 单测子集 | 任务绿证 | 3 | 红→绿各 1 |
| 装版桌面 + 用户冒烟（样式 parity 视觉/弹窗转 tab/恢复卡/外部打开） | T14d | 3+5 | 用户路径（R4 偏差口径，已接受） |
| 全量四命令+gate | 汇总 | 4 | ≤1 次命令原文+数字（clean 树复现口径） |
| Node 工厂冒烟等价式 | 冒烟 | 5 | 1 次 |

## 债务归属映射

L-1/L-3/L-4 沿用在册；**L-5 本期收口**（CSS Modules 决策落定=C'；iframe 载体决策：维持降级卡、BrowserNavigation 永久豁免→登记「closed as wontfix（desktop-only 产品线）」）；**L-6 本期清偿**（shortcuts web defaults 不补〔web 降级自洽，登记为有意差异〕/title seat locale 改不带/导出面按需补）。

## 高危命令预告

①退/起桌面应用（T14d 装版对照，先例已批）；②`dsh plugin --profile desktop add ./dsh-browser-plus-0.1.0-alpha.5.tgz`（版本 bump 后重装，先例已批）。devDeps 零新增。无删除/force/发布。

## 风险

FR-R1 沿用 gate；样式 parity 的主观面由 token 自动断言+用户双确认兜底；testing-library 与 happy-dom 组合的 act 警告噪声（验收看断言不看警告）。
