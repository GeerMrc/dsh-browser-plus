# Error Log（错误登记簿）

> 每条四段式：现象 / 根因 / 修复 / 预防。触发阈值：排查 >15 分钟或导致回滚/数据丢失。

## E-1 同版本 file: tarball 重复安装不更新内容（Session 01 / T02）

- **现象**：修改 cordis.patch.yml 后以同版本号 `pnpm pack` + `dsh plugin add <tgz>`，输出 "Already up to date"，安装副本内容未变（禁用行未落位）。
- **根因**：profile 以 `file:<path>.tgz` 依赖声明安装；pnpm 对同版本 file: spec 判定无变化即复用已装副本，不重新解包。
- **修复**：`npm version 0.1.0-alpha.2 --no-git-tag-version` 后重打包安装 → 内容更新（安装副本禁用行 grep=2 命中）。
- **预防**：开发循环中每次内容变更必须 bump 版本号再 pack（写入 docs/testing.md 协议）；发布渠道（npm/git spec）不受影响。

## E-2 多文件 git add 串联在验证链中被静默丢弃（Session 02-a / T12，阶段 4 阻断 B1）

- **现象**：阶段 4 审核发现 4 个源文件（controller/frame/page/controller.spec）存在于工作树与 tarball 但不在任何 commit——fresh clone 不可复现，且首次全量验证（工作树口径）全绿掩盖了缺口。
- **根因**：`git add <files> && pnpm typecheck && ... commit` 串联——typecheck 失败（exit 2）中断 `&&` 链，整组 add 未发生；修复 typecheck 后重跑时只 add 了改动过的单个文件，未恢复原 add 清单。
- **修复**：补提交（84e188a）+ `git archive HEAD` clean-room 复现全量四命令+gate+51 例全绿（直调二进制绕过 pnpm deps 检查）；evidence 归属同步更正。
- **预防**：①git add 不与验证命令串联（add→status 核对→验证→commit）；②每次 commit 前必查 `git status --short` 无未跟踪源文件；③阶段 4 审核固定含"clean 树复现"检查（本轮已验有效）。

## E-3 空白 tab 地址栏聚焦被框架抢走（Session 03 / T20，用户冒烟 P1）

- **现象**：alpha.7 实机 Cmd+T 新建空白 tab 后地址栏无光标无全选（录屏抽帧 f_02 证实）；jsdom/happy-dom 单测（10/10 绿）未暴露。
- **根因**：官方 ui-sidebar-right `openWithPaneFocus`（shell/close-focus.ts:13-17）= `flushSync(open())`（我方 Body mount 与 input.focus() 在其内同步执行）→ 返回后 `visibleSidebarPane(...)?.focus({preventScroll})` 立即把焦点抢到 pane 容器（TabLayout.tsx:82 pane tabIndex=-1 可聚焦）。确定性时序，100% 复现；单元层测不出框架抢焦。
- **修复**：F2 有界重试（c328b3b）——sync attempt 不闭锁；setTimeout(0)（必晚于该同步栈）/rAF×2/150ms 异步 attempt 仅 focus 不重复 select，activeElement===input 才闭锁 landed；document capture pointerdown once 即取消重试（用户意图优先）。
- **预防**：焦点/时序类验收必须用户实机冒烟（jsdom 无框架焦点管理）；涉及"mount 时动作"的实现须排查宿主框架在同一路径上的后置动作（官方源 openWithFocus 链 index.ts:128→service.ts:479/534/638）。

## E-4 右键菜单出现后点击页面不消失（Session 03 / T21，用户冒烟 P4）

- **现象**：alpha.7 实机页面右键菜单弹出后，点击页面其他区域菜单永驻。
- **根因**：webview 内 pointerdown 属 guest WebContents，宿主 DOM 零事件——ui-primitives Menu 的外点 pointerdown 关闭（Menu.tsx:326-332）与 window blur 关闭（:409-411，守卫还要求 `activeElement instanceof HTMLIFrameElement`，webview 不命中）双路径均不可达。官方仓无 webview 菜单先例（全仓零 context-menu 消费），T21 设计时仅依赖原语自带关闭，未覆盖 guest 事件边界。
- **修复**：F1 scrim 捕获层（c328b3b）——menuPoint 非空时渲染 fixed inset:0 z-auto 捕获层（.bp-root 最后子节点，晚于 position:relative 的 .bp-content 树序；portal 菜单 z-index:1100/浮层 60 均在其上），onPointerDown 阻断默认并关菜单，onWheel 同关。
- **预防**：涉及宿主 UI 与 guest 页面交互面的功能，设计期必须显式回答"guest 事件边界"（宿主收不到什么事件）；已知限制记 evidence/smoke-03（scrim 首击吞没/右键先关/隐藏 tab 残留留 T21/transform 包含块收窄）。

## E-5 前进/后退悬停提示感知"丢失"（Session 03 / T14b 移植面，用户冒烟 P3）

- **现象**：用户感知工具栏前进/后退无悬停提示，疑移植丢失。
- **根因**：官方 BrowserBody.tsx:82-83 对 back/forward 仅原生 `title` 属性（macOS Chromium 需悬停约 1-2 秒出现），仅 reload 有样式化 Tooltip（带键位）；我方 T14b 逐字移植一致——非丢失，是原生 title 延迟与 reload 样式化提示的感知落差。
- **修复**：F3（c328b3b）——back/forward/external 升级为与 reload 同款样式化 Tooltip（label/side=bottom/delayMs=500，去原生 title 防双提示）。**有意偏离官方 parity**（用户可见性要求优先，ADR-009"用户要求优先"同源原则；T25 追认节登记）。
- **预防**：parity 移植面若官方用原生 title，预期用户会以样式化提示为基准感知——后续移植清单把"原生 title 类弱反馈"列为体验偏离候选，主动向用户提出而非等待冒烟。

## E-6 右键菜单位置固定右侧不随鼠标（Session 03 / T21，用户复测 R2）

- **现象**：alpha.8 复测菜单可正常关闭（F1 生效），但菜单固定出现在页面右侧，不随鼠标位置。
- **根因**：T21 把 Electron webview 'context-menu' 的 params.x/y 误设为 guest 页面坐标并加 `getBoundingClientRect()` 偏移——params 实为**屏幕坐标（DIP）**（官方 API 文档未标注坐标系；语义由 alpha.8 实机症状算术立证〔guest 解释必溢出视口→Menu 右缘钳位，唯一自洽〕，alpha.9 复测为**待确认第二证**〔复测通过后回填〕，辅以 BrowserWindow system-context-menu 同族显式语义与 electron-context-menu 生态实践）。屏幕 x+rect.left 远超视口宽 → Menu 的 viewport 钳位固定右缘。
- **修复**：F6（942cddc）——screenToClient 纯仿射换算（减窗口 screenX/screenY 与 chrome〔outer−inner〕），钳位仍归 Menu 原语；guestToHost 删除；zoom=1 假设随坐标系更正一并删除（屏幕坐标与 zoom 无关）；frame.ts 旧"guest-page coordinates"错误契约注释同改。
- **预防**：跨坐标系假设不得仅凭社区共识落码——必须官方文档明示或实机双证；且坐标/事件契约类 JSDoc 一经证伪必须同 PR 更正（防错误契约残留误导后人）。
