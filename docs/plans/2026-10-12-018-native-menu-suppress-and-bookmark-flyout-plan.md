# Plan-018 — 抑制 guest 原生右键菜单（变暗根因）+ 书签子菜单改自绘 clamped 浮层（T61/T62）

> 触发：用户 R17 两项（附录屏 /Users/aibot/Documents/iShot_2026-10-11_18.48.07.mp4，已逐帧取证）。流程：取证+审核确认 → 本计划 → 独立 Agent 二次审核 → 逐项 TDD → beta.12 装版。

## 一、审核确认（录屏逐帧 + 代码证据）

### P1 右键弹菜单整页变灰/变暗（新暴露 bug）
- **录屏取证**：51 帧 @2fps 抽帧 + 像素级亮度测量——菜单打开时**整个窗口（含工具栏）×~0.31 乘法变暗**（如页面采样点 RGB [13,19,30]→[4,6,9]，工具栏 [17,23,33]→[4,6,9]），菜单面板本身不暗。视觉确认暗帧（f_003/f_018）打开的是 **guest 页面的 Chromium 原生右键菜单**（撤销/重做/剪切/复制/粘贴/另存为/打印/投射/检查…页面=huggingface.co），不是我们的自定义菜单。
- **代码根因**：`src/client/electron/frame.ts:202-205` 监听 webview `context-menu` 事件转发坐标（E-7），**从未 `event.preventDefault()`** → guest 原生菜单照常弹出。macOS Tahoe（darwin 25）对原生菜单带系统级「菜单后方调暗」效果，把长期存在的双弹问题暴露成显性变暗 bug。我方 scrim（`BrowserPlusBody.tsx:487-492` 内联 `position:fixed;inset:0` 无背景）与官方 Menu 原语（Menu.module.css 仅 disabled 项 opacity .4，无遮罩）均已排除。
- **宿主面**：DSH 桌面 host 只为**主窗口** webContents 定制原生菜单（deepseek-harness apps/desktop/src/main.ts:276），对浏览器 guest 的原生菜单不做抑制（browser-guests.ts 仅 prevent 嵌套 webview 与非法 attach）——抑制责任在插件侧。

### P2 书签子菜单边沿裁切 + 单行超长 URL
- 现状：右键菜单书签项用官方 Menu 原语 `submenu`（menu.ts:91-99），行标签 = `flattenBookmarks` 的 `路径 / 标题 — 完整URL` 单行（bookmarks.ts:231-243）——浏览器窗格窄时超长；官方 submenu 定位不做边沿翻转（顶层菜单才有 align/viewport fitting），页面四周边沿右键时二级弹窗易被裁切。
- 用户建议：借鉴「地址栏下方-书签」的自绘下拉（R10-R15 已定型）：短标签（备注/标题 ≤10 字+…）+ 悬停多行（备注/标题/URL 各一行）+ 自控定位。

## 二、任务清单

### T61 抑制 guest 原生右键菜单（变暗根因修复）
- T61-1 `frame.ts` context-menu 监听器：转发坐标前 `event.preventDefault()`（DOM Event 自带方法；`ContextMenuEvent` 接口无需改形）——原生菜单不再弹出，我们的自定义菜单成为唯一菜单，系统调暗随之消失。
- T61-2 spec（先红后绿）：electron-frame.spec 的 E-7 用例（:57-61 区域）扩展——emit context-menu 时断言监听器调用了 `preventDefault` 且 params 坐标仍原样转发。
- **诚实标注（移交说明）**：guest 页内右键的原生「复制/粘贴/检查」项消失；键盘等价物 ⌘C/⌘V/⌘A 不受影响（不经菜单）。后续轮可为自定义菜单补「复制/粘贴」项（webview 标签有 copy/paste/selectAll 方法）——列 🟢 观察项，不在本轮扩 scope。

### T62 书签子菜单改自绘 clamped 浮层（借鉴书签栏下拉）
- T62-1 `menu.ts`：书签项去 `submenu`，改普通项（id 'bookmarks' 不变）；`BrowserPlusMenuState` 的 `bookmarks` 字段与相关类型随之清理（buildBrowserPlusMenuEntries 不再消费书签行）。
- T62-2 `BrowserPlusBody.tsx`：`selectMenuEntry('bookmarks')` → 关菜单 + 置 `bookmarkFlyoutPoint`（= menuPoint 经 clamp）。新状态 `bookmarkFlyoutPoint: {x,y} | undefined`；渲染提取共享浮层（与书签栏下拉同构：`barFolderItems(bookmarkTree.root, t('bookmark.manager.empty'))` 行集 + shortLabel + `bookmarkHoverLabel` 多行 Tooltip + 点击 `bm_` 行 loadUrl 并关浮层）；scrim 条件并入 `bookmarkFlyoutPoint`；现有 `bm_` 路由改由浮层点击承担。
- T62-3 **边沿 clamp（共享 helper）**：`clampFlyoutRect(point|rect, panelSize, viewport)`——left/top 限制在视口内减 margin（E-7 先例 clampPointIntoRect 思路）；书签栏下拉（barFolderRect 定位）同步接入（对称性：同一 helper 服务两个浮层）。
- T62-4 specs（先红后绿）：menu.spec（书签项无 submenu、普通项渲染）；body.spec（右键→点书签→浮层出现，条目 shortLabel、悬停 `data-tooltip-label` 多行、点击导航并关闭；**右下角/底部点位 clamp 断言**（style left/top 不越视口）；书签栏下拉 clamp 同断言）。既有「submenu 列出书签」用例（body.spec :612-624 区域）改写为浮层语义。
- 样式：复用 `.bp-barDrop/.bp-barDropItem`（同一面板外观）；如需标题行/宽度调整走既有 token。

## 三、执行序列
T61（红绿）→ T62（红绿）→ 全量六门 → beta.12 装版链 → session-06.2 R17 段 + CHANGELOG + STATUS → 按格式汇报（复验 2 项移交 + 原生菜单功能取舍如实说明）。

## 四、不做的事
- 不为自定义菜单新增复制/粘贴项（观察项，等用户决策）。
- 不动星标选择器/翻译入口/管理器；不动 Menu 顶层定位逻辑（R9 align 机制保留）。
- 不改宿主侧（上游抑制非必需——插件侧 preventDefault 即完整）。

## 五、独立二次审核修订记录（NEEDS REVISION → 全部吸收）

必改：
1. T62-2 补：scrim 的 onPointerDown 与 onWheel 都要 `setBookmarkFlyoutPoint(undefined)`（否则浮层开时点页面关不掉——guest 指针事件不达 host DOM，scrim 是唯一关闭面）。
2. T62-2 补：onContextMenu 置 menuPoint 的同时清 bookmarkFlyoutPoint（浮层开时再右键避免两浮层并存）。
3. T62-2 明确：删除 selectMenuEntry 的 `bm_` 死分支（T62-1 后不可达）。
4. T62-2/T62-4 补：`barFolderItems` 的 folder 展平行（原 `${folder.title} / ${title} — ${完整URL}` 无 shortLabel）补短标签（findNodeById → bookmarkShortLabel）——否则超长 URL 在 folder 内书签行原样保留；spec 加 folder 行短标签断言。

建议（吸收）：5) frame.ts 行号实为 :231-234；6) T62-1 点名删 body:272 `bookmarks: bookmarkRows` 传参；7) `.bp-barDrop` 补 max-height+overflow-y（官方 .list 先例 calc(100vh-…)）；8) 移交说明补被抑制原生能力四项：图片另存（⌘S 不等价）/链接新窗口（Cmd+click 可达）/拼写检查建议/Chromium 内置翻译此页。

审核维持的核心判断：P1 根因链（frame.ts:231-234 无 preventDefault；Electron 44 WebviewTag context-menu 为 DOM Event 可 preventDefault；双方 scrim/Menu 无变暗层；宿主不抑制 guest 菜单）全部成立；clamp helper 放 menu.ts 与 clampPointIntoRect 并排、viewport clamp 足够（fixed 包含块=视口）。
