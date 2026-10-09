# T38 DSH 模型 LLM 供应商证据（Session 04.5）

## 「静默 one-shot」偏离登记（治理留痕，plan-006 R4 承诺）

**事实**：dsh-llm 供应商在 host 半经 `ctx.llm.stream()` 直调用户配置的模型，**不产生任何 Session 事件、不进 session log、不进用户 token 统计展示**。

**合规依据**（官方仓只读证据）：
- 「Model-visible ⟺ logged」运行时不变式**只覆盖 loop 标记请求**：`.agents/notes/implemented/architecture/2026-07-05-reconstructable-requests.md:17`「Direct one-shots … outside the invariant because only the loop marks request ownership」、`:31`「direct one-shots remain excluded regardless of their frozen shape or session id」。
- 官方先例：experimental auto-review（`packages/experimental/auto-review/src/index.ts:625`）注释原文「This review prompt is sent only through ctx.llm.stream and never enters a Session log.」——静默 one-shot 的现存先例（experimental 性质，自认偏离）。
- 服务面许可：`packages/llm/llm/README.md:30`「Any composition that calls a model provider — an agent loop, a session-title generator, a compaction summarizer — streams its requests through this service.」

**接线**（计划审核必改①的落地）：`BrowserPlusTranslateService` 由 apply 内手动 `new`，`static inject` 对此类装载无效（loader 才解析 static inject）——apply 改 `ctx.inject(['llm'], (scope) => new BrowserPlusTranslateService(scope, scope.llm))`（providers 经构造器注入，编译期类型来自 devDeps `@deepseek-ai/dsh-llm`，type-only，不入 dependencies/装运产物——manifest.spec 断言钉住）。

**诚实声明**（已写入设置页文案 zh/en）：
1. LLM 调用消耗用户 DSH 账号/密钥额度（服务商侧计费），DSH 界面内无逐调用可见性；
2. 用量不计入 DSH token 统计（token-meter 只投影 session log 事件，usage-projection.ts:82-85）；
3. 整页耗时可能明显高于免费引擎（生成 token 速率所限）——LLM 是质量选项而非提速手段。

## 已知限制（阶段 5 D-6 登记）

- dsh-llm 腿不经 mergeRequestSignal 20s 接线：官方适配器自带 5 分钟 stream idle watchdog（官方 llm-deepseek defaults.ts `DEFAULT_STREAM_IDLE_TIMEOUT_MS=300_000`），行为有界但与免费源 87s worst-case 不对称——用户取消（tab signal）全链可终止，正常完成依赖模型自身收敛。

## 行为契约（spec 钉住）

- 批 prompt：指令全部在 system prompt；user 消息为纯编号行体（`1. …\n2. …`）；单段回退无编号纯文本（消灭最后一层编号漂移面）。
- 流消费：裸累积 `text-delta`（忽略 `reasoning-delta`）；终态必须为 `finish` 且 `reason.kind === 'stop'`——`max-tokens` 视为该批失败进折分（截断输出不得解析，计划审核必改③）；`error/aborted` 按 LlmFailure 码映射六码（RATE_LIMIT→rate-limited；AUTH/NO_ADAPTER→invalid-key；QUOTA/其余→provider-failed）。
- 行数校验：输出行数≠段数→对半折分→单段。
- service 分派：`provider='dsh-llm'` 且 `llmModel` 非 `'provider/model'` 形态或 llm 服务缺失→invalid-key 快速失败。
- 模型清单：client 经 `remote.session.modelCatalog()`（官方 @Remote('modelCatalog')，无需 Session）拉平为 `provider/model` 复合选项；空目录时模型行禁用+提示文案。
