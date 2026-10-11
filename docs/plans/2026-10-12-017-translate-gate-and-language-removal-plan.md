# Plan-017 — 翻译入口随开关显隐（T59）+ 网页语言功能完整移除（T60）

> 触发：用户 R16 两项反馈（附设置页截图）。流程：审核确认 → 本计划 → 独立 Agent 二次审核 → 逐项 TDD → beta.11 装版。

## 一、审核确认（证据）

### P1 翻译图标常驻（确认属实）
- `src/client/view/BrowserPlusBody.tsx:356-373`：工具栏翻译按钮（含 Tooltip/徽标）无条件渲染。
- 翻译**执行**已有门：`src/client/browser/controller.ts:360` `if (!settings.enabled) return`（startTranslation 入口）；`toggleTranslate` 在 off 态转 startTranslation → 关闭时静默无动作。
- 页面右键菜单的「翻译为 X」入口同样无门：`BrowserPlusBody.tsx:261` `buildBrowserPlusMenuEntries` 无 enabled 参与。
- Body 无 settings 访问权——先例：T57 书签显示偏好走 apply-scope snapshot store（`src/client/bookmark-display.ts` + index.ts seed/subscribe + body useSyncExternalStore）。

### P2 网页语言无效（确认属实，且插件侧结构性不可完整实现）
- 现机制：`src/client/browser/controller.ts:439` `maybeInjectPageLanguage` 在导航 commit 后注入 `src/client/translate/language-inject.ts` 的脚本，仅覆盖 `navigator.language/languages`（JS 检测层；文件头注释已如实声明 Accept-Language 是宿主会话控制）。
- google.com/cloudflare.com 等站点语言由**服务端按 IP + Accept-Language 请求头**决定——响应到达时语言已定，commit 后 JS 注入无法改变 → 用户观察到的「无效」。
- Electron 44 API 面（`electron@44.0.0` typings 亲查）：
  - `Session.setUserAgent(userAgent, acceptLanguages?)`——acceptLanguages **仅在 Session**（主进程对象）；
  - `WebviewTag.setUserAgent(userAgent)`——无 acceptLanguages 参数；
  - `WebviewTag.getWebContents()` 已移除（仅剩 `getWebContentsId(): number`）→ 渲染进程拿不到 guest 的 Session/WebContents；
  - `loadURL(url, { extraHeaders })`——仅作用于单次主框架请求，重定向/页内导航/子资源不带 → 非完整实现。
  - 宿主 bridge（browser-guests.ts）只暴露 acquire/release/onOpenRequested → 插件侧无路径（= 已归档上游需求 R-U3）。
- 用户二选一标准：「正确完整实现」被 Electron 44 API 面阻塞 → 唯一可执行项 = **完整移除**。

## 二、任务清单

### T59 翻译入口随开关显隐
- T59-1 新建 `src/client/translate-enabled.ts`：`createSnapshotStore<boolean>`（默认 true），与 `bookmark-display.ts` 同构。
- T59-2 `src/client/index.ts` apply 作用域：seed + `form.subscribe` 同步 `form.getSnapshot().value?.translate?.enabled ?? true`（沿用 syncDisplay 的「subscribe 前先 seed」修复 F3）。
- T59-3 `BrowserPlusBody.tsx`：`useSyncExternalStore` 读 store；false → 不渲染工具栏翻译钮；`menuEntries` 仅在 true 时传 `translate`（「翻译为 X」入口消失；`restoreOriginal` 保留——还原不是新翻译，正在展示的双语/译文需要出口）。
- T59-4 specs（先红后绿）：store=false → 工具栏无翻译钮 + 菜单无翻译项；=true → 均在（现有用例改造成参数化）；apply 同步用例（enabled 开关 → store 值）。
- 边界（不改动项）：翻译引擎/Config schema/快捷键注册（⌘⌥T 关闭态仍由 controller 拒绝——现状即合理）；running 中关开关 → 钮消失、运行自然 settle；`autoTranslateOnLoad` 走 maybeAutoRetranslate→startTranslation 同门。

### T60 网页语言完整移除
- T60-1 `src/index.ts` Config schema：删 `web.language` 字段（`web.bookmarkDisplay` 保留）；持久化旧值由 schema 校验剥离，无迁移；CHANGELOG 诚实标注破坏性。
- T60-2 `src/client/index.ts`：删 `servedWebLanguage` 及注入 `createBrowserPlusControllers` 的第 8 参。
- T60-3 `src/client/browser/controller.ts`：删 `options.pageLanguage`/`maybeInjectPageLanguage`/`injectedLanguageUrl/Value` 及订阅回调内调用（:180）；工厂签名删 `pageLanguage?`（`isolated` 前移为第 7 参；grep 全部调用点同步）。
- T60-4 删除 `src/client/translate/language-inject.ts`。
- T60-5 `BrowserPlusSettings.tsx`：删「网页语言」行（:317-330 区段）+ `FeedbackField` 的 `'web-language'`。
- T60-6 `locales.ts`：删 `settings.web.language.title/auto/hint`（zh+en）；`language.*` 显示名**保留**（翻译目标语言下拉在用）。
- T60-7 specs：`settings.spec.tsx` 4 处 path 列表去 `web.language` + 网页语言行相关用例删除/改写；其余引用清理。
- T60-8 `docs/upstream-bridge-requests.md` R-U3 保留（宿主若提供 Accept-Language 控制，此功能可完整回归）。

## 三、执行序列
T59（红绿）→ T60（红绿：先删/改 spec 期红，再实现期绿）→ 全量六门 → beta.11 装版链（退应用→add→cmp 三态→特征亲验→冒烟→重启）→ session-06.2 R16 段 + CHANGELOG（含破坏性标注）+ STATUS → 按格式汇报（复验移交 + P2 结构性边界如实说明）。

## 四、不做的事
- 不动翻译子系统（引擎/供应商/目标语言/快捷键/auto-translate）。
- 不实现 loadURL extraHeaders 部分方案（非完整、误导用户）。
- 不动 UA 清洗/尺寸模式/隔离档/书签。

## 五、独立二次审核修订记录（NEEDS REVISION → 全部吸收）

必改（审核 Agent 证据行号）：
1. **T59-3 门控修正**：menu.ts:78-90 的 translateEntry 在 translate 缺省时返回空——「翻译为 X」与 restoreOriginal 一并消失。门改为：disabled 且非 done 不传 translate；disabled 且 done 仍传（保住还原出口）；并确认 done 态菜单不会同时渲染「翻译为 X」（执行期读 menu.ts 核实）。T59-4 补「disabled+done → 菜单含 restoreOriginal、无翻译项」用例。
2. **T60-5 补 BookmarkManager 外一处**：BrowserPlusSettings.tsx:398 reset ops 含 `['web','language']` unset，必须同删（悬空引用风险：宿主拒未知路径 → reset 整组 mutate 失败）。
3. **T60-1 措辞改正（选 b）**：schemastery 非 strict（resolve 默认 strict=false，object 分支 `if (!strict) merge(result, data)`）→ 旧 `web.language` 持久值**残留为惰性键**（无读方、无行为影响），不是被剥离；CHANGELOG 如此标注；若未来重引入同名字段残留值会复活（记录）。

建议（吸收）：
4. T60-3/T60-7 显式点名 viewport.spec.ts 三处：:120（lab 第 7 参 pageLanguage）、:248-287（注入 4 用例删除）、:294/:309（isolated 用例 8 位置实参，删参后 TS2554，lab 去参重构）。
5. T59-4 store 复位纪律：translateEnabledStore 模块级单例，false 用例 cleanup 复位 true（bookmarkDisplayStore 先例 body.spec.tsx:693/739/807/818/841）。
6. 措辞修正：P1 行号实为 358-375；pageLanguage 是第 7 参（isolated 第 8）；autoTranslateOnLoad 当前无运行时消费点（死旋钮，不在本计划清理）。

审核核心判断维持：Electron 44 三项 API 事实与 bridge 面全部成立；「插件侧结构性不可完整实现 → 完整移除是唯一可执行项」正确。
