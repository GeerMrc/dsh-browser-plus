# Plan — 2026-10-09-006 P3.5 翻译功能增强（Session 04.5）

> 验收契约。命名空间：裸 R# = 本包验收；T 编号 = 本 plan 新增任务（T36-T38）；E-# = error-log。
> 前序审核（阶段 0，独立 Agent，2026-10-09）：**PASS 附条件**——四维实测：f72a442 后零产品代码变更（增量采信成立）+ 抽样冒烟 3 文件 60/60 绿（settings 14/body 27/translate-service 19，与 commit 声明吻合）+ typecheck/lint exit 0 + git 链完整 + R4/R5 交付逐项 file:line 核验（代码/契约 spec/error-log/CHANGELOG/session 补登/安装态 alpha.13 装运 bundle 实含修复形状）。🟡×3 于本棒阶段 0 处置：①STATUS 位置块 R5 记载闭合（f72a442 漏带）②绿证链口径更正——**有据链 = 218/218（cf8e103，progress-P3 在册）→ R4 settings 12/12 → R5 settings 14/14（均 commit 在册）；216/220 两数字无落盘出处不采信**（执行者宽子集未落盘，弃用）③settings.spec:102 残留闭包假件类化。dont-do 沉淀：E-8/E-9 合并条目（假件镜像真实依赖形态/语义元类，同类二发）。
> 计划审核（阶段 2）：**计划起草期已完成一轮独立审核**（NEEDS REVISION 三必改：①llm 注入接线——static inject 对手动 new 的服务无效，须 ctx.inject(['llm'], scope => new ...)；②批切分预算须按编码后 URL 长度（CJK 膨胀 ~9 倍防 413/414 误分类）；③max-tokens finish 终态视为批失败进折分——**三项已全部吸收进本 plan**；建议四项全吸收：Edge 证据降级为实现期探针验证、auto 探测惰性触发、测试面文件级清单、五值白名单+单段回退去编号）→ 修订版经用户计划批准（2026-10-09，ExitPlanMode 批准=阶段 2.5 人工终审；三点决策随批：三项全推进/LLM 仅显式模型选择/auto 可达性感知默认）。

## 目标

P3.5 翻译增强：T36 google 批量化提速（「加载慢」的直接答案）/ T37 Edge 免费供应商 + auto 可达性感知默认 + 轮换兜底 / T38 DSH 模型 LLM 翻译（opt-in 质量选项，显式模型选择）。

## 调研结论（三路独立调研 + 计划独立审核，证据已核）

1. **慢的根因在自身**：google-free 逐段一发（providers.ts:157-174），60 段=60 请求×并发5=12 波。Google 免费批量端点 `translate_a/t`（多 q → 扁平数组按索引返回；client=gtx 可用）经调研 Agent 实测；沉浸式翻译/TWP/translators 均此形态。
2. **Edge authless 端点**（POST edge.microsoft.com/translate/translatetext，JSON 数组，免 token）：调研实测可用，TWP/JetBrains TranslationPlugin 2026-08 起迁移至此；有历史关停先例（#6451/#6456）→ 证据等级定为「实现期探针验证 + 真实网络冒烟纳入验收」。
3. **DSH 模型 LLM 缝干净但定位是质量选项**：host 半 `ctx.llm.stream()`（先例：session-title/compaction/auto-review）；模型目录 `remote.session.modelCatalog()`（无 Session）；「Model-visible⟺logged」不变式明文豁免一次性直调（reconstructable-requests note :17/:31）。诚实预期：慢于批量 google、消耗账号/Key 额度、用量不进 token 统计。
4. Agent-Skills 不采用（skills 是 Agent 会话层机制；翻译是宿主服务工具调用，host 直调为正确层）。
5. 不推荐：Lingva 公共实例（死）/MyMemory（额度小无批量）/LibreTranslate 公共（付费 key）/DeepL web 私有端点（CF 风控）/Edge 旧 auth 流（404 已死）。

## 任务分解（WBS；TDD 逐一，顺序 T36→T37→T38）

| 任务 | 内容 | 验收要点 | 前置 |
|---|---|---|---|
| T36 | google 批量化：google-free 由 `translate_a/single` 逐段改 `translate_a/t` 多 q；批切分 ≤25 段/批且**编码后 URL 长度预算 ~7000 字符**（CJK 膨胀防御）；对齐防御：返回数组长度≠q 数→该批对半折分→单段回退；批间并发 5/重试梯/20s 超时复用；google 400 分类细化（语言对错误 vs 超长，超长进折分） | R2 | 阶段 0 |
| T37 | Edge 供应商+auto：providers.ts 增 createEdgeProvider（authless 端点、JSON 数组、Edge UA、≤50 段/批；**实现期先跑端点探针**）；provider 枚举 +`bing-free`+`auto`，**默认值 'google-free'→'auto'**（旧显式值保留，CHANGELOG 如实记）；auto=惰性探测（首次 translate 触发，google→edge 顺序，每源 2.5s 超时 mini 请求，内存缓存 5 分钟）+运行时轮换（rate-limited/network→切下一可达源重试该批）；resolve 五值白名单透传 | R3 | T36 |
| T38 | DSH 模型 LLM：`apply` 改 `ctx.inject(['llm'], (scope) => new BrowserPlusTranslateService(scope))` + devDeps 增 @deepseek-ai/dsh-llm（type-only）；createDshLlmProvider（编号行批 prompt、temperature 0、maxTokens 按批估算；裸累积 text-delta 忽略 reasoning；finish 含 **max-tokens→批失败进折分**；LlmFailure 码映射六码：AUTH/NO_ADAPTER→invalid-key、RATE_LIMIT→rate-limited、QUOTA/其余→provider-failed，spec 钉住；行数不符→对半折分→**单段回退用无编号纯译文 prompt**）；Config +`llmModel`（'provider/model' 串默认 ''）；设置「模型」下拉行（选项=remote.session.modelCatalog()，空目录禁用+提示）；供应商 option「DSH 模型（消耗额度）」+诚实文案（消耗额度/不进统计/耗时可能明显偏高）；evidence 登记「静默 one-shot 偏离」 | R4 | T37 |

## 全链同步面（每任务内完成）

wire 校验两处枚举 + parseRequest llmModel；host Config 七字段默认值断言；RESET_FIELDS（+llmModel）；engine 条件附带（llmModel 仅 dsh-llm，对称 deeplKey engine.ts:110）；controller 类型；locales zh/en（gate-i18n）；测试面：translate-service（google 批量组改写+edge/auto/llm 新组）/translate（resolve 五值）/translate-engine/remote-descriptors/host/settings spec。

## 验收条目（R1-R6）

- **R1** 阶段 0 处置落地（独立审核结论 + 🟡 处置留痕 + dont-do 沉淀判定）。
- **R2** T36：mock 断言请求数（60 段→≤3 请求）与批切分边界（含 CJK 重膨胀用例）；折分路径 spec（对齐数不符→折分→单段）；400 细化分类 spec；真实提速=用户冒烟计时。
- **R3** T37：Edge 请求形状/解析/错误分类 spec；实现期端点探针实测留证；auto 探测顺序/缓存/轮换触发 spec；设置五值下拉 + 默认值变更断言；大陆网络行为=用户冒烟。
- **R4** T38：llm provider spec（chunks 序列/max-tokens 截断/码映射/行数折分/单段无编号回退）；模型下拉（目录空/非空）spec；wire 契约；one-shot 偏离 evidence 登记；诚实文案 zh/en 在册。
- **R5** 阶段 4 全量唯一责任点亲跑（命令原文+数字）；装版 alpha.14（E-1 bump）。
- **R6** 阶段 5 交叉验证 + 用户冒烟：同页前后计时/大陆 auto/Edge 可用性/LLM 质量耗时/设置持久化重启保留。

## 验证矩阵

| 验证面 | 触发 | 责任阶段 | 采信规则 |
|---|---|---|---|
| 单测逐任务红→绿 | 任务绿证 | 3 | 各 1 次（pre-fix 摘要入记录） |
| Edge 端点探针（真实网络只读） | T37 开工前 | 3 | 1 次实测留证（curl 形态，不入 spec） |
| 全量 vitest + 四命令 | 汇总 | 4 | 唯一全量点 ≤1 次 |
| 安装副本 cmp | 装版后 | 5 | 逐字节 |
| 用户冒烟（计时对比/auto/LLM） | 收尾 | 5→用户 | 逐条留证 |

## 债务归属映射

沿用 L-1（P5/T54）/L-3（T40）/L-7（P5/T54）；无新预登记债务；backlog 候选登记：视口优先渐进翻译、翻译缓存去重（TWP/沉浸式另一板斧，P5 窗口评估）。

## 高危命令预告（2.5 已批=计划批准）

①退/起桌面应用 + dsh plugin --profile desktop add（alpha.14，先例已批）；②devDeps 新增 @deepseek-ai/dsh-llm（type-only）；③对 google/edge 端点的只读探测请求；④治理产物写入无删除。无 reset/force/publish。

## 风险

- `translate_a/t` 对齐失败现实概率低（按索引返回）但存在（语向合并）→ 三层折分兜底。
- Edge 端点风控变化（历史关停先例）→ auto 轮换缓解 + 真实冒烟验收。
- LLM 编号行漂移 → 行数校验+折分+单段无编号回退三层；max-tokens 截断 → 显式批失败。
- 编码后 URL 超长（CJK）→ 预算口径切批（审核必改②）。
