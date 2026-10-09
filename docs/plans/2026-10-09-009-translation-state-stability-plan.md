# Plan — 2026-10-09-009 翻译状态稳定性（Session 04.8，用户 2 项症状：刷新/多窗口状态保持不稳定 + toggle 不稳定还原）

> 验收契约。本轮为缺陷修复轮（用户报障驱动），不做新功能。
> 前序：Session 04.7 + hotfix R7（alpha.19）。
> 2.5：用户批准 2026-10-09（AskUserQuestion「批准，开始执行」）——T49-T53 逐一 TDD。
> 执行结果（阶段 6 回填）：T49（69ca96f）/T50（fa666a2）/T51（9c02e6c）/T52+T53（13fd383）→ 阶段 4 独立审核 PASS-WITH-SHOULD-FIX 两项落地（be4fb4f：errored-done 可被导航清除〔审核探针实证的 wedged 角落〕+ nav-cancel 门钉断言）→ 阶段 5 交叉验证 release-ready YES（六门亲跑 310/310；host 半与 alpha.19 逐字节同、零 wire/persistence 面变更；并揪出 be4fb4f 一处声称未落盘的 JSDoc 合并→762d9f2 补落）→ alpha.20 装版（cmp 三态合一 + restore-failed 特征亲验）→ 复验 2 项移交用户。
> 计划审核（阶段 2，独立 Agent）：首轮 **NEEDS REVISION**（必改 5：①RC-1 机制归因错误——controller.ts:272 的 abort 是死代码：invalidate 整体被 :269 的 translateUrl!==undefined 守卫先返回，而 translateUrl 在 running 期间恒为 undefined（仅 :253 于 done 时写入，done→off 路径先清），故导航开始时在飞 run **从未被 abort**；真实机制=孤儿 run 打在被销毁文档上，以 engine-page 错误（executeJavaScript reject）或偶发对新文档完成 settle，之后无人再触发。修法=T49 必须显式补「invalidate 无条件 abort 在飞 run（拆开 translateUrl 新鲜度守卫）」+ settle 补触发覆盖 cancelled 与导航后 error 两类 settle；②T49×T50 settle 分流：手动 → 先置 flag off（任何 await 之前）且**不**补触发；导航 → 仅补触发——否则手动取消瞬间 flag 仍 true 会自行触发新 run 与 restoreOriginal 竞态；③userCancelled 必须 per-run（随 translateCancel 重建复位）且双标记（用户 abort 后导航又至）用户优先；④T39 用例描述勘正：其起点是 done、全程无 cancel——真缺口是「导航开始时存在在飞 run」零覆盖；T49 spec① 红构造需 fake 实验室模拟文档销毁（beginNavigation 时 reject 在飞 runInPage/face），且标题保持常量（page-title-updated 是不可靠的晚恢复路径，否则假绿）；⑤T50 破坏面显式化：translate-engine.spec.ts:131 精确 toEqual 因 cancelled 形状加 applied 而破——applied 仅加在 cancelled 形状（其他 error 形状不动，:91/:107/:118 不破）；done 计数从 try 内提出至 run 作用域（engine.ts:101→:129 可见）；手动门是承重墙（导航 cancel 后 restore 会打到新文档必抛）必须有 spec）→ 复审（第二轮）**NEEDS REVISION** 1 必改（settle 补触发缺判别器：非导航 error 一律补触发会经 maybeAutoRetranslate 全绿守卫变成无界重译循环——补 per-run navInterrupted 标记为判别 + 守护例⑤）→ 2004f56 吸收 → 终审 **APPROVED**（2026-10-09，三轮；另勘正一处事件名笔误：did-start-navigation 非 did-start-loading）。计划送 2.5 用户批准。

## 症状（用户原话归纳）

1. **S1 刷新/多窗口状态保持不稳定**：已翻译页面刷新后，有时保持「已翻译」有时丢失；开两个及以上浏览器窗口时同样不稳定，有时感知为「一个页面的已执行翻译状态被给到另一个窗口复用」。
2. **S2 toggle 不稳定还原**：执行翻译后再按一次 ⌘⌥T（或点翻译图标再点一次），有时不能正确回退原文；有时单击图标、再单击也无法恢复原文显示——时好时坏。

## 深度审核结论（全部 file:line 在案，代码为 alpha.19 当前态）

### RC-1【S1 主因·确定性竞态·审核后重推导】导航从不取消在飞 run；孤儿 run 以错误 settle 后无人再触发
**原稿归因错误已勘正（审核必改①）**：`invalidateTranslationOnNavigationStart` 的 abort（controller.ts:272）是**死代码**——整个函数被 `:269` 的 `translateUrl !== undefined` 守卫先返回，而 `translateUrl` 仅在 run 完成时写入（:253，同步置 done :254），一切 done→off 路径先清它（:220/:270），且 startTranslation 仅可自 off 进入 ⇒ **status=running 期间 translateUrl 恒为 undefined ⇒ 导航开始时在飞 run 从未被 abort**。真实时序：run 在飞 → 导航开始（旧文档销毁，invalidate 早退、status 仍 running、flag 仍 enabled）→ 新文档 load 完成边沿 → `maybeAutoRetranslate`（:280）因 status=running 早退 → 孤儿 run 随后 settle：**典型**为 engine-page 错误（runInPage/executeJavaScript 对已销毁文档 reject，engine.ts:133——signal 从未 abort，故非 cancelled），status→off；**偶发**为 executeJavaScript 落入新文档上下文而「幸运完成」（=「有时能保持」的另一半）。settle 后若无新 frame 事件（标题不变），**重译永不发生**（page-title-updated 是仅标题变化才有的不可靠晚恢复路径，electron/frame.ts:191-194）。在飞与否 × 文档销毁时机 × 页面速度 = 时序彩票，与症状吻合。
**spec 盲区（勘正后）**：T39 用例（controller.spec.ts:360）起点为 done、全程无 cancel——「**导航开始时存在在飞 run**」的用例在全套件中零覆盖。

### RC-2【S2 主因】running 中手动取消：已应用的渐进译文留在页面，且下一次 toggle 变成「重新翻译」而非「还原」
`toggleTranslate`（controller.ts:200-211）：running → 仅 `translateCancel.abort()`；engine.run 不回滚已 apply 的译文（engine.ts:120 每页 apply 后无 undo）→ settle cancelled → status off。页面停留在半译状态；用户再点图标 → off → `startTranslation`（重新翻译）。用户预期「再按一次=还原原文」落空。T47 渐进上屏（LLM 10 段/批即时上屏；google-free 60 段/页多页）显著放大 running 窗口与半译可见性。

### RC-6【S1/S2 交叉·「关不掉的翻译」】手动取消不清 flag → 之后任意导航完成又自动重译
`startTranslation` 进入 running 即 `translateFlag={enabled:true}` 并 `persistFlag()`（controller.ts:241-244）；手动 cancel settle 只置 status off（:256-257），**flag.enabled 残留 true**。`maybeAutoRetranslate` 只看 flag → 用户取消后，下一次导航/刷新/body 重挂完成即自动重译——「我明明取消了它又自己翻了」。多 tab 下每 tab flag 独立持久化，与 RC-1 叠加后形成「状态乱跳、疑似串窗口」的感知。
**对照**：`restoreOriginal` 显式置 flag.enabled=false（:219）语义正确——缺的是 cancel 路径的同等收敛。

### RC-3【S2 次因】restore 静默失败：UI 显示已还原、页面仍是译文
`restoreOriginal`（controller.ts:214-223）`try { await engine.restore() } catch { /* 吞 */ }`——页面脚本丢失（SPA 路由/DOM 重建后 `__browserPlusTr` 节点缓存脱离文档）、webview 未就绪、CSP 拒绝等一切失败均被吞；`restored` 计数丢弃。状态无条件置 off → UI 与页面真相不一致，用户「怎么点都回不去」。

### RC-5【S1 后半·审计结论】跨 tab 无真实数据通路；感知混乱来自 RC-1/RC-6 与既有重挂语义的叠加
审计坐实隔离链完好：keyed slot 为 session 级 entry（navRegistry key=sessionId，同 session 多 tab 共享一个 BrowserPlusInjected、内部 controllers Map 按 tabId 分立，controller.ts:390-415）；viewportId 用 React `useId()` 每 body 唯一（BrowserPlusBody.tsx:63）；persistFlag/actions.replace 按 controller 的 options.tabId 写入。**未发现跨 tab 串数据通路**。「另一窗口复用已翻译状态」的可复现解释：B tab 曾翻译（flag.enabled=true 持久化）→ 切走再切回 body 重挂 → attach 后按 checkpoint 自动重译（T33 restart semantics，controller.spec.ts:310 已钉）——叠加 RC-6 的「取消后 flag 残留」后，用户以为没翻译/已取消的 tab 会「突然自己翻译」。修复 RC-1/RC-6 后该感知应消失；另补多 tab 隔离契约 spec 防回归（T52）。

### 复核项（证据驱动，暂不入码）
RC-7 address 门：`maybeAutoRetranslate` 要求 `frame.address === 'observed'`（:284）。地址栏输入同 URL 时 `loadUrl` 特判转 reload（frame.ts:95-98）路径下 address 全程 observed；正常刷新亦然。两步模拟器复验若无「loading=false 且 address≠observed 的稳定态」则降级为观察项。

## 任务清单（逐一 TDD，T49→T50→T51→T52→T53）

### T49 导航取消在飞 run + settle 补触发 + 手动取消收敛 flag（RC-1 + RC-6 核心，审核必改①②③吸收）
- **显式补缺失的 abort**（审核必改①）：`invalidateTranslationOnNavigationStart` 拆分两个关注点——translateUrl 新鲜度失效（原 :269 守卫内）与**在飞 run 的无条件取消**（status=running 即 `translateCancel.abort()`，不依赖 translateUrl）。此后导航取消真实存在并以 gateway/cancelled settle。
- settle 分流（审核必改②）：`startTranslation` settle 时按来源分流——**手动**（userCancelled 标记）→ 先置 flag.enabled=false + persistFlag（任何 await 之前），**不**补触发，再走 T50 还原；**导航/其他**（cancelled 或导航后到达的 engine-page 错误）→ 状态收敛为 off 后**同步补调一次 `maybeAutoRetranslate()`**（此刻 flag 仍 enabled；load 已完成则立即重译，未完成则后续边沿自然触发）。
- userCancelled **per-run**（随 translateCancel 实例重建复位）；双标记（用户 abort 后导航又至、settle 前）**用户优先**（审核必改③）。
- **导航标记判别器（复审必改）**：invalidate 置 abort 时同时置 per-run `navInterrupted` 标记（与 userCancelled 对称）；settle 补触发**仅限** cancelled（signal 已 abort）或带 navInterrupted 标记的 error settle——**非导航来源的 error（rate-limited/invalid-key/engine-busy 等）绝不补触发**，否则持续性供应商故障会经 maybeAutoRetranslate 的全绿守卫变成无界重译循环（本轮不可引入的新回归）。
- 验收 spec（先红）：①两步模拟器 + **文档销毁模拟**（beginNavigation 时 reject 在飞 runInPage/face；标题保持常量防 page-title-updated 假绿）——导航开始→load 完成→孤儿 run 以错误 settle→**最终重译成功**（现行为红：永不重译）；②手动取消后触发导航完成→不再自动重译（现行为红）；③（补 abort 后可构造）导航取消 settle 时 load 已完成→settle 补触发立即重译；④双标记用户优先；⑤**非导航 error settle（如 rate-limited）不补触发、不重译**（改动前不可能红——green-pinning 回归守护例，防实现者用「一切 error 都补触发」通过①-④）。

### T50 running 中取消 → 还原已应用译文（RC-2，审核必改⑤吸收）
- `engine.run` 的 done 计数从 try 内提升至 run 作用域（engine.ts:101）；**仅 cancelled 形状**附带 `applied`（其他 error 形状 :91/:107/:118 不动）——translate-engine.spec.ts:131 的精确 toEqual 同步更新（显式破坏面）。
- `toggleTranslate` running 分支置 userCancelled + abort；settle cancelled 且 `applied > 0` 且**来源为手动** → 调 `restoreOriginal()`（还原已应用部分）；`applied === 0` → 仅收敛 flag/status。**手动门是承重墙**：导航 cancel 后对新文档 restore 必抛（无 __browserPlusTr）且经 T51 会把全新页面置成 done+error——必须有 spec 钉死导航取消绝不走 restore。
- 语义衔接（审核认可）：手动取消后若 restore 失败（T51 路径）→ done+error——页面确实仍是译文，诚实态；重试入口保留（done 态按钮/菜单可用）。
- 验收 spec（先红）：running 中（≥1 页已应用）toggle → 页面收到 restore() 且 off/flag off；running 早期（applied=0）toggle → 无 restore、off；导航取消 settle → **无** restore 调用且补触发重译；bilingual 模式取消还原同路径。

### T51 restore 失败显性化（RC-3）
- `restoreOriginal`：不再吞错——`engine.restore()` 抛错时 console.warn + 状态**保持 done** 并置 `translation.error`；成功（含 restored=0）→ off。**诚实边界（审核补充）**：`translation.error` 当前无 UI 渲染面（仅 frame.error/addressFailure 有）——用户可见信号=角标保持已译态；UI 呈现不在本轮。
- 验收 spec（先红）：restore reject → 状态仍 done + error 置位；成功 → off。

### T52 多 tab 隔离契约 spec 组（RC-5 防回归）
- 同一 `createBrowserPlusControllers` 实例下双 tab fake：A 翻译后 B 的 translation/flag/checkpoint 不受影响；B 无 flag 导航完成不自动翻；A 手动取消后 B 导航完成不触发任何翻译。
- 「body 重挂（signal 更换）自动重译 enabled tab」既有行为补一条显式用例（T33 restart semantics，作为向用户解释的锚点）。

### T53 address 门复核（RC-7，证据驱动）
- 两步模拟器覆盖：地址栏同 URL 输入（loadUrl 特判 → reload）与普通刷新两条路径的 address/loading/重译断言。
- 若发现 address≠observed 稳定态挡住重译 → 修（放宽为 target 存在即比较 translateUrl）；若证据显示无影响 → 记录观察项、零码改动。

## 执行流程
阶段 2 独立审核（一轮）→ 2.5 用户批准 → 阶段 3 逐一 TDD（每任务红→绿→commit）→ 阶段 4 独立审核（全量唯一责任点）→ 阶段 5 交叉验证 + alpha.20 装版 → 阶段 6 收尾六件套 + 按用户格式汇报（复验清单含：刷新保持、多窗口互不干扰、running 中取消即还原、还原失败可见）。

## 诚实预期
- 修复后刷新语义仍是「重新翻译」（T39 设计）：页面会先回原文再逐批上译文——不是无缝保持；免重译的译文缓存列为 backlog（不在本轮）。
- SPA 站点导航中 restore 可能仍拿不回全部节点（DOM 重建的物理边界）——T51 保证的是「失败不再假装成功」，终极手段是刷新。
- 无条件 abort 对主框架 in-page 导航边沿同样触发（did-start-navigation 对主框架导航置 loading，electron/frame.ts:186-190；终审勘正事件名）：SPA 软导航会取消一个文档实际存活的 run，settle 补触发按新 URL 重启——终态正确、代价一次部分空跑（复审认可，可接受）。
- restoreOriginal 的 await 后 setTranslation(off) 与「用户在 restore 期间再 toggle 开新 run」存在窄竞态（既有模式，controller.ts:214-222）：新 run 会经 engine-busy/error settle 自收敛——本轮不扩修，如实登记。
- 多窗口「突然自己翻译」在 RC-6 修复后仅剩合法场景：该 tab flag 本就 enabled（翻译过且未还原）时的重挂重译。

## 不做的事
- 不做译文缓存/免重译（backlog）。
- 不改 keyed slot / navRegistry / viewportId 隔离结构（审计无缺陷）。
- 不动 T47 分批管线与 R7 行内反馈。
- 不引入「翻译中禁用 toggle」——取消即时响应优先（T50 让取消本身完成还原）。
