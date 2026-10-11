# Plan-021 — 书签浮层内容自适应宽（去大段空白）+ 备注上限 + 间歇变暗定位处置（T66/T67）

> 触发：用户 R21 两项（附三截图）。流程：取证审核 → 本计划 → 独立二次审核 → TDD → beta.16 装版。

## 一、审核确认

### P1 间歇性变暗（取证）
- 三截图像素取证：截 1（悬停多行含路径行）/截 3（浮层过宽）均无调暗层；截 2（自定义菜单开）页面亮度比 0.944 ≈ 无 ×0.3 调暗——**间歇变暗未摄入静态图**。
- 代码面：T61 抑制仍在（frame.ts:234 `event.preventDefault()`，beta.15 安装副本标记亲验）——guest 页面内右键全部经 webview `context-menu` 事件并被抑制。
- **主嫌疑（宿主路径）**：DSH 桌面宿主在主进程为**主窗口 webContents** 挂了原生菜单（deepseek-harness apps/desktop/src/main.ts:276：isEditable→撤销/剪切/复制/粘贴/全选、selectionText→复制，`Menu.popup` 原生弹）——**地址栏是可编辑 host DOM**：右键地址栏（粘贴 URL 高频操作）→ 原生菜单 → macOS Tahoe 系统调暗。这与「有时候」（只在右键地址栏/选中文本时）吻合；聊天/设置等全应用输入框同款行为（非插件缺陷，插件无法抑制主进程菜单）。
- 待独立审核挑战：guest 侧是否存在 preventDefault 覆盖不到的泄漏路径（iframe 子框架/滚动条/拼写菜单等是否都走同一事件）。

### P2 浮层过宽（截 3 坐实）
- R20 把 `.bp-barDrop` 定宽 260px 修漂移——短标签行（如 "GitHub"）后面留出≈字长的大段空白（用户截图）。
- 备注输入（BookmarkManager.tsx:86）无 maxLength（用户点名「同理备注也是一样」=10 字上限）；文件夹重命名已有 10 上限；浮层文件夹行显示已 10 字截断。

## 二、任务清单

### T66 浮层内容自适应宽 + 实测定位（修 R20 过宽而不回退漂移）
- T66-1 `.bp-barDrop` 宽度改回内容驱动：`width:max-content; min-width:120px; max-width:260px; box-sizing:border-box`（min 120 保住空态/短行不塌缩）。
- T66-2 **实测两段定位**（官方 Tooltip/Menu 的 measure-then-place 模式）：面板先按估计几何（260/行 34）钳制渲染于 `visibility:hidden`；useLayoutEffect 读 `offsetWidth/offsetHeight`，>0 则按**实测尺寸**重算钳制与级联左右翻（含翻转判定用实测宽）并置 visible；测量为 0（happy-dom）回退估计值。ResizeObserver 监行数变化（切换文件夹）重定位。
- T66-3 `clampFlyoutRect` 保持（menu.spec 钉死）；新增 `clampFlyoutRectSized(x, y, width, height, viewport)` 供实测路径复用（单测）。
- T66-4 specs：宽度 CSS 回归钉改钉 `width:max-content`；实测定位单测（mock offsetWidth/offsetHeight → 位置按实测重算+visible）；级联翻转用实测宽；happy-dom 回退路径保持既有 756/436 等断言。

### T67 间歇变暗定位处置 + 备注上限
- T67-1 备注输入补 `maxLength={10}`（manager:86；与重命名/文件夹行一致）。
- T67-2 guest 抑制面复核（独立审核确认无泄漏路径后维持现状；若有泄漏路径则补）。
- T67-3 **地址栏原生菜单调暗**：定性为宿主行为（全应用输入框一致）——**不擅自拦截**（拦截需杀原生菜单，右键粘贴随之丢失=新回归）。如实向用户报告 + 列「如需右键地址栏不变暗且保留粘贴」为宿主层需求（上游单附注）。

## 三、执行序列
独立二次审核（重点：变暗泄漏面挑战 + 实测定位的测试策略）→ 吸收 → T66/T67 红绿 → 六门 → beta.16 装版链 → 文档 → 按格式汇报（含变暗定性与复验指引：页面内 vs 地址栏分别右键验证）。

## 四、不做的事
- 不拦截地址栏原生菜单（保右键粘贴；避免以新回归换旧问题）。
- 不动 guest 抑制语义（T61 不变）。
- 不为备注引入截断之外的显示变更（悬停已多行全量）。

## 五、独立二次审核修订记录（NEEDS REVISION → 全部吸收；方向全认可）

必改：
1. **措辞勘正**：「插件无法抑制主进程菜单」不成立——渲染进程对地址栏 input 的 DOM `contextmenu` preventDefault 会阻断 Blink→浏览器进程 ShowContextMenu 通路（main.ts:276 整个不触发；仓内同款模式先例 body:354-357）。真实理由=拦截会一并失去右键原生撤销/剪切/复制/粘贴/全选（右键粘贴丢失=新回归），故不拦截。T67-3 决策不变。
2. **实测定位收敛纪律**：layout effect 依赖=几何输入（锚点/行数/文件夹 id）；setState 前值比较（left/top 不变则跳过）；ResizeObserver 首次 observe 必发回调同过 guard（happy-dom 20.14.5 亲验 RO 存在、offsetWidth 恒 0）。补「无 Maximum update depth / 位置稳定」用例。
3. **宽度钉三属性**：styles.spec 钉 `width:max-content` + `min-width:120px` + `max-width:260px`（max-width:260 是回退估计=布局上界的唯一保证——R20 根因的正面防线）。

建议（吸收）：S1 实测重算在 effect 内重读 window.innerWidth/Height；S2 session 记录写入取证锚（iframe 经 frame/frameURL 同事件、拼写经 misspelledWord、system-context-menu 仅 win/linux 非客户区且 WebviewTag 不暴露）；S3 复验指引加「host DOM 选中文本右键同款宿主原生菜单」。

审核证实：guest 抑制无泄漏路径（子 iframe/拼写/滚动条/媒体/表单控件均经同一 context-menu 事件；唯一独立事件 system-context-menu 仅 win32/linux 非客户区且 WebviewTag 不暴露）；happy-dom offsetWidth 恒 0 → 回退估计路径既有断言（756/436/412/718）原样通过；备注 maxLength 与悬停全量显示零冲突（受控 value 显示不受限，仅键入受限）。
