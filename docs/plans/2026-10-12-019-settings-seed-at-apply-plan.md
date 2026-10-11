# Plan-019 — 设置偏好 apply 期播种（书签栏「很久才显示」根因修复，T63）

> 触发：用户 R18 现象——书签显示=「地址栏下方」正确，但浏览器窗口打开、URL 加载后书签栏要很久才出现；问 DSH 机制还是实现缺陷。流程：审核定位 → 本计划 → 独立二次审核 → TDD → beta.13 装版。

## 一、审核确认（证据链）

**结论：是我方实现缺陷（非 DSH 机制），且影响面不止书签栏。**

- 显示门：body 的书签栏渲染于 `bookmarkDisplayStore`（uSES 读取）；**唯一写入者** `syncDisplay`（`src/client/index.ts:90-95`）。
- `syncDisplay` 的 seed+subscribe 全部位于 `registerBrowserPlusSettings` 的 **onForm 回调**内。
- onForm 仅在 settings.section 注册的 `inject()` 内触发（`src/client/settings.ts:45-46`）。
- 宿主侧：`SettingsRoot.tsx:99` `{active !== undefined && renderSlot('settings.section', ..., { only: active })}` —— **section 只在设置面板打开且选中我们页面时才实例化**。
- 推论：应用每次启动后，`bookmarkDisplayStore` 停在模块默认 `'menu'`，**直到用户本会话第一次打开「设置→浏览器增强」页面**那一刻才翻成 `'bar'` —— 与用户「URL 加载好了、书签栏很久（=到下次访问设置页）才显示」完全吻合。

**同回调链上的同病（一并修）**：
- `translateEnabledStore`（R16 T59 翻译图标门控）——启动后未访问设置前读默认 true（用户若关闭翻译，图标照样显示）；
- `servedConfig`（翻译 provider/model/DeepL key）——未访问设置前 translate 读**默认值**（用户配了 DeepL key/LLM 模型则被忽略直到开设置页）；
- `servedViewport` 自定义尺寸 + viewport watcher——同病；
- **隐性泄漏**：section 的 inject() 每次设置页挂载都会再跑一次 onForm → 每次访问新增一组 form.subscribe 订阅（从不退订）。

**宿主能力佐证**（`ui-settings/src/client/config-form.ts:293-302`）：`configForms.get(entryId)` 任意时刻可安全调用——不存在则创建 ConfigFormController 并缓存、幂等 `mirror.ensure()`；表单是快照存储，早订阅会收到 pending→ready 迁移与后续全部变更。

## 二、任务清单

### T63 设置偏好 apply 期播种（结构性一处，全类修复）
- T63-1 `src/client/settings.ts`：`ctx.inject(['configForms'])` 回调内**直接** `const form = scope.configForms.get<BrowserPlusHostConfig>(SETTINGS_ENTRY_ID)` 并立即 `onForm?.(form)`（保持 registerBrowserPlusSettings 签名不变）；section 的 `inject()` 改为 `const form = scope.configForms.get<...>(SETTINGS_ENTRY_ID)`（同一缓存实例）**不再调 onForm**，仅返回 `{ form, loadModels }`。JSDoc 同步（onForm 语义：apply 期即收 namespace 表单）。
- T63-2 效果：插件 apply 即 seed+订阅——书签栏/翻译图标门控/翻译配置/自定义尺寸在启动配置回合（毫秒-秒级）就位；设置页反复打开不再叠加订阅。
- T63-3 specs（先红后绿，apply.client.spec）：
  - 新用例 A：仅执行到 configForms 惰性注入 `fn(ctx)`（**不跑** whileServed/section 链）→ `bookmarkDisplayStore`/`translateEnabledStore` 已按表单值 seed；
  - 新用例 B（订阅唯一性）：完整链 + 重复执行 section inject → form.subscribe 恰好一次；
  - 既有 T59 接线用例与 settings.spec「handed form」用例（:380 区域）兼容性核对与必要修正。
- T63-4 不做：不动 body 渲染/store 形状/设置组件；不新增退订语义（与现行为一致——apply 作用域生命周期）；宿主侧零改动。

## 三、执行序列
T63 红绿 → 全量六门 → beta.13 装版链 → session-06.2 R18 段 + CHANGELOG + STATUS → 按格式汇报（根因如实：实现缺陷非 DSH 机制；复验项移交）。

## 四、不做的事
- 不动书签数据链（localStorage 同步 hydration，与延迟无关——延迟纯在显示标志）。
- 不预取/缓存翻译供应商结果（超出本轮）。

## 五、独立二次审核修订记录（NEEDS REVISION → 全部吸收；结构修法核准）

必改（文档/用例口径）：
1. **勘正泄漏机制**：section inject() 结果按 StoredEntry 缓存（ui-renderer scoped-slots.tsx rootInjectCache），重开设置页**不会**重跑 onForm；真实（罕见且有界）叠加窗口仅为 whileServed 翻转/声明 epoch 变化导致的注册重建。T63 的改善表述改为「onForm 生命周期收敛到 configForms 注入回调（apply 期一次）」。
2. **用例 B 口径**：一次 onForm 产生 3 个 form 订阅（syncDisplay/syncTranslateEnabled/viewport watcher）；断言=「重复执行 section inject 前后订阅数不变（恰 3）」。
3. **附记 pending 期差异**：T63 后 viewport watcher 于 pending 创建（last=''），首次 ready 迁移多触发一次幂等 refreshAllViewportSizes（无害，如实记录）。

审核维持：根因=实现缺陷（非 DSH 机制）；影响面四项（bookmarkDisplay/translateEnabled/servedConfig/servedViewport）；apply 期 get+onForm 安全（get 缓存+幂等 ensure；pending→ready 同步通知；未 served 退化不劣于今天）；测试机械兼容仅需注释/叙述更新。
