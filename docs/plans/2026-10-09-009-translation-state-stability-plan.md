# Plan — 2026-10-09-009 翻译状态稳定性（Session 04.8，用户 2 项症状：刷新/多窗口状态保持不稳定 + toggle 不稳定还原）

> 验收契约。本轮为缺陷修复轮（用户报障驱动），不做新功能。
> 前序：Session 04.7 + hotfix R7（alpha.19）。
> 2.5：用户报障消息即工单（含治理规范）；计划模式批准待记。
> 计划审核（阶段 2，独立 Agent）：待跑。

## 症状（用户原话归纳）

1. **S1 刷新/多窗口状态保持不稳定**：已翻译页面刷新后，有时保持「已翻译」有时丢失；开两个及以上浏览器窗口时同样不稳定，有时感知为「一个页面的已执行翻译状态被给到另一个窗口复用」。
2. **S2 toggle 不稳定还原**：执行翻译后再按一次 ⌘⌥T（或点翻译图标再点一次），有时不能正确回退原文；有时单击图标、再单击也无法恢复原文显示——时好时坏。

## 深度审核结论（全部 file:line 在案，代码为 alpha.19 当前态）

### RC-1【S1 主因·确定性竞态】刷新取消在飞 run 后，自动重译错过唯一触发窗
`maybeAutoRetranslate`（controller.ts:278-287）在 `translation.status === 'running'` 时直接 return。刷新链路：导航开始 → `invalidateTranslationOnNavigationStart` abort 在飞 run（:272）→ **cancel 的 settle 是异步的**（provider 内部多层 await 后才 resolve 为 gateway/cancelled）→ 若新文档 load 完成边沿（did-navigate/did-stop-loading → subscribe 回调）**先于** cancel settle 到达，maybeAutoRetranslate 因 status 仍 'running' 早退；cancel 随后 settle → status off。**此后若无新的 frame 快照变化（标题不变、无进一步事件），重译永不发生** → 用户看到「已翻译状态丢失」。反之旧 run 已 done（无在飞）或 cancel 先 settle → 正常重译 → 「有时能保持」。在飞与否 × 页面加载速度 = 时序彩票，与症状精确吻合。
**spec 盲区**：T39 用例（controller.spec.ts:360「same-URL reload … auto-retranslates」）的 fake 时序里 cancel settle 先于 load 完成——竞态顺序未被覆盖。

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

### T49 settle 补触发 + 手动取消收敛 flag（RC-1 + RC-6 核心）
- `startTranslation` settle 为 cancelled 时区分取消来源：导航 invalidate（环境变化，flag 保持 enabled）vs 用户手动 toggle（意图停止）。
- cancelled settle 后**同步补调一次 `maybeAutoRetranslate()`**（此刻 status 已 off；load 已完成则立即重译，未完成则后续边沿自然触发）——单点修复 RC-1 的错过窗。
- 手动取消：`toggleTranslate` running 分支置 `userCancelled` 标记；settle 时该标记 → flag.enabled=false + persistFlag（与 restoreOriginal 同语义）——修「关不掉的翻译」。
- 验收 spec（先红）：①两步模拟器——导航开始→load 完成**早于** cancel settle→最终重译成功（现行为红：永不重译）；②手动取消后触发导航完成→不再自动重译（现行为红：自动重译）；③导航取消（非手动）→ settle 后 load 已完成→立即重译。

### T50 running 中取消 → 还原已应用译文（RC-2）
- `engine.run` 返回 cancelled 时附带已应用段数（`applied`，done 计数随每页 apply 累积）。
- `toggleTranslate` running 分支改为：置标记 + abort；settle cancelled 且 `applied > 0` 且来源为手动 → 调 `restoreOriginal()`（还原已应用部分，flag/状态一并收敛）；`applied === 0` → 仅收敛 flag/status。
- 验收 spec（先红）：running 中（已有 ≥1 页应用）toggle → 页面收到 restore() 且状态 off/flag off；running 早期（未应用）toggle → 无 restore 调用、状态 off。

### T51 restore 失败显性化（RC-3）
- `restoreOriginal`：不再吞错——`engine.restore()` 抛错时 console.warn + 状态**保持 done** 并置 `translation.error`（页面仍是译文的真相，用户可重试或刷新）；成功（含 restored=0）→ off。
- 验收 spec（先红）：restore reject → 状态仍 done + error 可见；成功 → off；restored 计数进 error 之外的行为断言（不做 UI 面）。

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
- 多窗口「突然自己翻译」在 RC-6 修复后仅剩合法场景：该 tab flag 本就 enabled（翻译过且未还原）时的重挂重译。

## 不做的事
- 不做译文缓存/免重译（backlog）。
- 不改 keyed slot / navRegistry / viewportId 隔离结构（审计无缺陷）。
- 不动 T47 分批管线与 R7 行内反馈。
- 不引入「翻译中禁用 toggle」——取消即时响应优先（T50 让取消本身完成还原）。
