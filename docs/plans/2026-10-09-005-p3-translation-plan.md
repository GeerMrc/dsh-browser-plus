# Plan — 2026-10-09-005 P3 翻译子系统（Session 04）

> 验收契约。命名空间：裸 R# = 本包验收；FR-R# = 定稿§7 风险；T 编号 = 定稿 §4 P3 任务；X2-D1 = 双语独立验收标记。
> 前序审核（阶段 0，独立 Agent 四维实测）：Session 03 **PASS 附条件**——🔴×0；🟡×4（①R3 六项清单两载体口径不一致且 STATUS:32 指针落空 ②session-03:64 接力指令载荷过期（D-2 已清偿未刷新、STATUS:34 时间未随动）③hotfix 三轮验证锚点未入 progress 台账、127/127 全 docs 零登记 ④L-8 登记锚点行号漂移，债务经实码确认仍活）——全部于本棒阶段 0 先债后新处置（见 R1）。
> 审核实测基线：205d3d3..HEAD 仅 docs 变更（增量采信成立）；127/127（18 文件）经逐 commit 静态清点独立佐证 + 子集冒烟 menu/nav 14/14、body 20/20 实跑绿；typecheck/lint exit 0；安装态 alpha.10 只读核对一致。
> 阶段 2 留痕（独立 Agent 两轮）：首轮 **NEEDS REVISION**（必改 3：①typert-protocol 依赖归属改 dependencies 钉 0.2.0-rc.2——dsh-websearch 安装态实为 dependencies，peer-only 在 profile 平铺布局下退化为传递依赖共存假设 ②R2 删除「host.spec 四→六字段」时序矛盾子句（归属 R6/T34）③L-8 锚点更正为消费点 :142/:179；建议 6 全吸收）→ 复审 **APPROVED**（2026-10-09；执行期提醒：装版后 0.2.0-rc.2 与 dsh-websearch 提升 0.1.7-rc.2 共存属预期，R8 往返冒烟即解析面实证点）。
> 2.5 用户批准：2026-10-09（「批准」——随批三点默认决策：①合并冒烟清单本棒收口 ②Config 增 provider/deeplKey ③dev-profile 实测默认跳过列入可选；批准即授权执行期自主推进）。

## 目标

M-P3 翻译子系统：T30 host 翻译服务+供应商（TypertRemoteService SRC 模式）/ T31 全文注入引擎 / T32 双语引擎（X2-D1 独立验收）/ T33 每 tab 状态与三触发 / T34 翻译设置行（L-8 同 PR 清偿）/ T35 UI 接线+快捷键；吸收阶段 0 审核移交（R3 正式复测剩余面清单化 + 🟡×4 文档处置 + dev-profile 隔离评估落档）。

## 关键技术依据（阶段 1 只读调研结论，官方仓 0.2.0-rc.2 实证）

- **TypertRemoteService SRC 模式**（ADR-0006 落地面）：host 侧 `class BrowserPlusTranslateService extends TypertRemoteService`，`super(ctx, 'browserPlusTranslate')`（service key = wire namespace）；`@Remote()` 标记公开方法。Gateway 自动发现 = 遍历 `ctx.reflect.props` 找 `typertRemote` 绑定（api/gateway/src/index.ts:334-349 collectSrcClaims；:769-795 resolveSrcDescriptor 按 namespace 匹配），**不限于官方包**（boot/plugin-manager 同款先例）。
- **SRC 参数名解析**：host 侧以 `Function.prototype.toString` 解析方法参数名为 wire 字段（gateway/src/index.ts:1434-1468 定义、:803 调用）——本仓 host 半 tsc 直出不压缩（scripts/build.mjs:29）、client 半 esbuild `minify:false`（:43），参数名保留，链路安全；补防御 spec 钉契约（见 T30）。
- **client 手写 descriptors**：`ctx.remote.$mount({package, descriptors})`（api/gateway/src/client/index.ts:202）；每个参数 codec 须 `mode:'strict'`（:790 requireStrictInputs）；strict codec 的 `create()` 仅 host 侧 strict 定义消费（gateway/src/index.ts:1514），client 侧手写**零依赖小校验器**即可（不用 schemastery——client bundle 纯度 ADR-0003 baseline 9 不可引入）。cancellation 声明 `{parameter:'signal'}` 对应 host 方法尾参 `signal: AbortSignal`。descriptor 必填 `id/service/namespace/method` 逐字段显式（typert/protocol/src/types.ts InvocationDescriptor）。
- **错误码类型面**：六个 RemoteError code 需 `declare module '@deepseek-ai/dsh-typert-protocol' { interface RemoteErrorDetailsMap {…} }` 声明合并才过 strict typecheck（protocol/src/types.ts:44-59 merge-extensible）。
- **官方范式参照**：api-speech-to-text（TypertRemoteService + @Remote + RemoteError + static inject/Config）；client-ui-voice-input（ctx.remote.$mount + ctx.inject(['remote'])）；test-support TestRemote（spec 侧 script namespace face 的正规替代）。
- **webview 注入面**：`<webview>.executeJavaScript(code)` / `insertCSS(css)`（Electron 44 公开 API）；翻译请求全部在 host Node fetch（ADR-0006：不在 guest 内发网络请求，绕开目标站 CSP connect-src）。
- **图标**：ui-primitives 无专属翻译图标，取 `IconGlobeOutlineRegular`（16px stroke-1，T25 尺寸表口径）。

## 阶段 0 处置（先债后新；R1 验收面；2.5 批准后与 plan 同 commit）

1. **R3 正式复测清单单一权威化（🟡1）**：evidence/smoke-03-hotfix.md 新增「alpha.10 正式复测合并清单」节——CHANGELOG:18 六项 + STATUS:29 口径对齐项（聊天内打字按导航键不动作）+ session-03:50 十项主清单未消化项（02-b ①样式对照/②_blank 转 tab/③重开恢复卡/④Cmd+R；03 ⑧设置 section+profile diff/⑨语言切换双语截图/⑩对照截图），逐条状态列标注（已口头覆盖/待正式留证/未覆盖）；STATUS:29 指针落该节。本棒用户冒烟按此单一清单执行。
2. **接力指令载荷勘正登记（🟡2）**：session-03:64 不改原文，勘误登记于 smoke-03 清单节 + session-04 记录（D-2 已于 R3-F8b 提升清偿，205d3d3 已更正 STATUS 侧）；STATUS:34 更新时间随本处置提交刷新 2026-10-09。
3. **progress-P2 已验锚点台账补行（🟡3）**：hotfix 三轮锚点入台账——「静态清点 127 例/18 文件全链 109→114→117→127 + 子集实跑 14/14、20/20」@9df4e03（本轮阶段 0 审核独立佐证）、「安装副本 alpha.10 version+lib 在位」@90bfd62（本轮只读核对）。
4. **L-8 锚点行号更新（🟡4）**：progress-P2:61 依据列更正现势 external.ts:7-9（window.open 直达）+ 消费点 BrowserPlusBody.tsx:142（菜单 select）/ :179（工具栏按钮），:62/:124 为派生点不计入；归属 P3/T34 不变。
5. **dev-profile 隔离评估落档**（smoke-03-hotfix.md:61 挂账项）：CLI 机制实证可行（`dsh <name> --from-default-profile desktop` 建制 + `dsh plugin --profile <name> add` + `dsh <name>` 启动，dsh --help 0.2.0-rc.2）；**双实例共存未验**（Electron 单实例锁风险）→ 结论：本棒装版仍走生产 desktop profile（先例已批）；「第二 profile 启动路径实测」列入用户冒烟可选项（非阻塞）。
6. 抽样冒烟采信阶段 0 审核实跑（14/14 + 20/20），不重跑；全量留阶段 4。

## 任务分解（WBS；TDD 逐一，顺序 T30→T31→T32→T33→T34→T35）

| 任务 | 内容 | 验收要点 | 前置 |
|---|---|---|---|
| T30 | host 翻译服务+供应商：`src/translate/service.ts`（`BrowserPlusTranslateService extends TypertRemoteService`，`@Remote async translate(request, signal)`：request={segments:string[], target, source?, provider:'google-free'\|'deepl', deeplKey?} → {translations:string[]}；host 侧批量上限 segments≤200/单段≤2000 字符/总量≤16000，超限 RemoteError `…/batch-invalid`）+ `src/translate/providers.ts`（TranslateProvider 抽象：google-free=Node fetch translate.googleapis.com gtx 零 key；deepl=api-free.deepl.com，key 走请求头）。错误分类 RemoteError 六码：rate-limited(429)/network/invalid-key(deepl 401·403)/language-unsupported(400 目标或源非法)/batch-invalid/provider-failed(其余含 456 配额)。重试：仅 network+429，1s/2s/4s 退避 ≤3 次，signal 感知；单请求超时 20s（AbortSignal.any 合成）。`apply(ctx, config)` 内 `new BrowserPlusTranslateService(ctx, config.translate)`（Service 构造自注册，fiber 卸载自动撤销）。client 侧 `src/client/remote-translate.ts`：手写 contribution（package='dsh-browser-plus'，descriptor id `dsh-browser-plus#translate`，parameters=[{name:'request',wire:'request',source:'json',strict codec=零依赖小校验器}]，cancellation={parameter:'signal'}，result strict codec）；client/index.ts 惰性 `ctx.inject(['remote'])` 挂载并暴露插件级 `translateTexts(request, signal)`（经 options 注入 controllers/pages，可测解耦）；六错误码经 `RemoteErrorDetailsMap` 声明合并（见技术依据）。依赖：`@deepseek-ai/dsh-typert-protocol` 钉 0.2.0-rc.2 → **dependencies + devDependencies**（host tsc 直出运行时 import；profile 平铺布局下 peer-only 会退化为传递依赖共存假设——dsh-websearch 实况为 dependencies 钉 0.1.7-rc.2、ADR-009 schemastery 同裁决；client 侧零运行时 import 保 bundle 纯度） | R2 | 阶段 0 |
| T31 | 注入引擎·全文模式：`src/client/translate/page-script.ts`（IIFE 源码串，guest 内安装 `window.__browserPlusTr` API：`extract(limit)`→{nodes:[{id,text}],done}（TreeWalker 文本节点；跳过 script/style/code/noscript/textarea/template 子树与纯空白段；页内 Map<number,Text> 注册表=稳定节点标记）、`apply(mode, entries)`（fulltext：node.data=译文，原文存页内 originals Map——定稿原文 WeakMap 保真语义由此 Map 承载，实现偏差登记 evidence）、`restore()`（还原，幂等）、`stats()`）+ `src/client/translate/engine.ts`（编排：install→分页 extract→逐批 remote.translate→apply→进度回报；tab.signal 中止；running 单飞防重入）。载体面：WebviewElement 增 `executeJavaScript(code):Promise<unknown>`/`insertCSS(css):Promise<string>`（presentation.ts 接口 + Electron 原生自带）；carrier-neutral BrowserPlusFrame 透传 | R3 | T30 |
| T32 | 注入引擎·双语模式（X2-D1 独立验收）：page-script 增 `apply('bilingual')`（原文不动，每个已译文本节点后并列插入 `<span data-bp-tr>` 译文）+ `migrate(targetMode)`（先 restore 现模式再以页内缓存的译文 registry 应用目标模式，无二次翻译往返）+ insertCSS 排版（`.bp-tr-span` inline-block 对齐/边距/可折叠样式钩子 `[data-bp-tr-collapsed]`——钩子类名即交付，折叠交互 v2）；engine 增模式参数。guest CSS 为注入串（非宿主 styles.ts，不经 token 白名单；常量自包含） | R4 | T31 |
| T33 | 每 tab 翻译状态与触发链：BrowserPlusTabState 增可选 `translate?:{enabled:boolean; mode:'fulltext'\|'bilingual'}`（persist key 不变，读侧容忍缺字段）；controller 增 `toggleTranslate(tabId)`（off→running→done；done 再触发=restore 回 off；running 再触发=取消）与 `restoreOriginal(tabId)`，翻译状态入 BrowserPlusControllerState（transient：status/mode/progress{done,total}，不持久化）；frame did-navigate(-in-page) 主帧事件经 controller 订阅 → enabled 时自动重译（新文档页内注册表自然重置）；重启恢复=persisted enabled+mode，恢复加载后经同一自动重译路径生效；三触发（工具栏图标/右键条目/快捷键）全部收敛到 `toggleTranslate` 单命令（一致性 by construction + spec 断言）。Settings 消费：translate.enabled=false 时命令 no-op | R5 | T32 |
| T34 | 翻译设置行（host Config 增 2 字段：`provider` 默认 'google-free'、`deeplKey` 默认 ''，均 .volatile()——§1 X2-D2 冻结四字段外的加法，随 2.5 批）：设置 section 增四行——模式（fulltext/bilingual）/目标语言（'auto'=随系统语言（defaultTargetLanguage 消费）+ 显式 BCP47 列表：zh-CN/en/ja/ko/fr/de/es/ru/pt/it）/供应商（google-free=免费无需 key、deepl）/DeepL key（脱敏输入 + 明文存储风险提示文案）；行变更 form.set 即时生效（下次翻译调用时读 configForms 快照）；重置 unset 覆盖六字段。**L-8 同 PR 清偿**：Body 外部打开链路对 restoreTarget.url 过 `parseBrowserAddress` 复验后再 window.open（先证红：构造被篡改 restoreTarget——非 http(s)/含凭据——外部钮禁用或打开被拒） | R6 | T33 |
| T35 | 翻译 UI 接线+快捷键：工具栏地址栏后翻译图标（IconGlobeOutlineRegular，三态：未译 plain/翻译中 busy（aria-busy+进度 title）/已译 active+模式角标（角标字形走 locale 键——zh「文」/「双」、en 等价缩写，不硬编码 CJK 过 gate-i18n；样式过 T25 token 白名单））；右键菜单两态条目——未译「翻译为〈目标语言显示名〉」（t params 动态化，消费 menu.ts:40 预留 seam）/已译「还原原文」（含 disabled 条件）；`browserPlus.translate.toggle` resolve 接线：严格焦点语义（复用 nav 范式：[data-sidebar-right-session] 守卫 + 活 tab 解析，与 createNavResolve 对称的共享 helper 提取）；键位显示：publishNavShortcuts 泛化收录 translate.toggle 键位入菜单条目/Tooltip。locales 新键 zh/en 全量（gate-i18n 三检过）；wire namespace `browserPlusTranslate` 增记为四串纪律的第五串（文档卫生，dont-do 收尾登记） | R7 | T34 |

## 验收条目（R1-R8）

- **R1** 阶段 0 处置六项落地（commit 留痕）：合并复测清单落 evidence 且 STATUS 指针闭合；🟡2/3/4 勘正与台账补行；dev-profile 评估结论落档；抽样冒烟采信登记。
- **R2** T30：providers mock HTTP 单测（vi.stubGlobal fetch）——六错误分类逐码、429/network 退避轨迹（fake timers）、批量上限三向拒、signal 中止、gtx/deepl 请求形状；service 注册 spec（假 ctx reflect.provide 断言 key=namespace）；**wire 契约防御 spec**：client descriptor wire/参数名 vs host 方法源码参数名（Function.prototype.toString 同源解析）逐字对照 + strict codec mode 断言；manifest.spec 依赖断言（dependencies 含 typert-protocol 钉 0.2.0-rc.2）。client→host 装版往返=用户冒烟（R8）。
- **R3** T31：page-script happy-dom 实测（间接 eval 安装→API 驱动）——提取（跳过七类子树/空白过滤/上限分页 done 游标）、fulltext 替换、**还原幂等**（restore×2 状态等价）；engine 编排 spec（假 frame+假 remote：分批循环/进度回报/中止/防重入）。WebviewElement 接口面 electron-frame.spec 补断言。
- **R4** T32（X2-D1 独立验收）：双语 DOM 结构 spec（span[data-bp-tr] 并列、原文零改动、insertCSS 调用形状）；**模式切换往返还原** spec（fulltext↔bilingual 迁移：原文等价、译文 registry 复用无二次翻译、往返 N 次稳定）；真实站点双语截图+切换录屏=用户冒烟（R8）。
- **R5** T33：状态机 spec（off→running→done→(restore)off 全转移 + running 取消）；三触发一致性 spec（图标/菜单/快捷键 resolve 三路均收敛 toggleTranslate）；did-navigate 自动重译 spec（enabled=true 触发引擎重跑、disabled 不动）；重启恢复 spec（persisted 状态读回→恢复加载→自动重译路径断言）；store 持久化新字段往返（旧快照无字段容忍）。
- **R6** T34：设置行 spec（四行渲染/form.set/unset 覆盖六字段/即时生效=调用点读快照断言）；Config 六字段默认值（provider='google-free'、deeplKey=''）；**L-8 红→绿**（被篡改 restoreTarget 外部打开复验）；DeepL key 明文风险文案在册（zh/en）。
- **R7** T35：body.spec 图标三态+角标+点击收敛命令；菜单两态条目（动态 params 注入+disabled 条件+快捷键标签）；shortcuts resolve 严格焦点分支（聊天内 pass/页面 tab handled/死 tab pass）；键位发布泛化 spec；styles.spec 新类名白名单。
- **R8** 汇总与实机：阶段 4 全量唯一责任点（命令原文+实测数字）；alpha.11 装版（E-1 bump，退/起应用先例已批）；用户冒烟=合并复测清单（R3 正式 6 项+对齐项+主清单未消化项）+ 翻译链新项（5 真实站点含 2 SPA：全文前后截图、双语截图、模式切换往返、三触发等价、改目标语言/供应商即时生效、重启保留 profile patch diff、DeepL key 有/无 key 行为）+ dev-profile 第二实例可选项；testing.md 增 P3 协议节。

## 验证矩阵

| 验证面 | 触发 | 责任阶段 | 采信规则 |
|---|---|---|---|
| 单测逐任务红→绿 | 任务绿证 | 3 | 各 1 次（pre-fix 失败摘要入 session 记录） |
| 阶段 0 子集冒烟 | 已由审核实跑 | 0 | 采信 14/14+20/20，不重跑（全量禁跑） |
| 全量 vitest + typecheck/lint/build/gate 四命令 | 汇总 | 4 | 唯一全量点 ≤1 次，命令原文+实测数字 |
| 安装副本 cmp + 版本核对 | 装版后 | 5 | 逐字节一致（lib/index.js、lib/client.js） |
| 用户冒烟（合并复测清单 + 翻译链 + 可选 dev-profile） | 收尾 | 5→用户 | 逐条勾选留证（R4 偏差口径） |

## 债务归属映射

L-8→**本棒 T34 同 PR 清偿**（D-1）；L-1→P5/T54、L-3→T40、L-7→P5/T54 沿用在册（🟢 显式声明）；🟡×4→R1 处置；无新增预登记债务；FR-R2（descriptors 手写复杂度）→ T30 wire 契约防御 spec + 装版往返实测收口，client 直连降级路径不实现（若装版往返失败再评估，记观察）。无新 ADR（T30-T35 由 ADR-006/007/009 承载；typert-protocol 入 dependencies 的归属裁决入 ADR-009 附注，dsh-websearch 同款先例）。

## 高危命令预告（2.5 待批）

①退/起桌面应用 + `dsh plugin --profile desktop add <tarball>`（alpha.11 装版，E-1 bump 纪律；先例已批）；②依赖新增：dependencies +`@deepseek-ai/dsh-typert-protocol`@0.2.0-rc.2、devDependencies +同包（新增非删除、非大版本）；③治理产物写入（roadmap/STATUS/progress/session 记录/evidence/testing.md）无删除；④可选用户侧：第二 profile 建制实测（`dsh <name> --from-default-profile desktop`，写 $DSH_HOME——仅用户选择时执行）。无 reset --hard/clean/force/publish/仓库外写入。

## 风险

- **google-free 端点非官方契约**（免费接口可变更/限流）：错误分类+退避兜底；mock 测试钉行为；真实站点翻译属用户冒烟面；deepl 无 key 时 google-free 兜底为默认供应商。
- **SRC 参数名解析依赖构建形态**：host tsc 直出+client 非压缩已核实安全；wire 契约 spec 防回归（构建管线改压缩即红）。
- **executeJavaScript 往返大小/SPA 动态节点**：分页上限（200 段/批）+ 每批字符上限；SPA 导航由 did-navigate(-in-page) 重译覆盖；v1 只译提取时存在节点（动态插入节点不追译，登记已知限制）。
- **双语排版跨站差异**：insertCSS 保守样式（inline-block+边距）；异常站点以折叠钩子/还原兜底；偏差按 error-log 四段式登记。
- **Electron webview executeJavaScript 返回值序列化**：仅返回纯 JSON 统计/段数据，无 DOM 引用跨界；大页分段游标控量。
