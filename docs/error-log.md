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
- **根因**：T21 把 Electron webview 'context-menu' 的 params.x/y 误设为 guest 页面坐标并加 `getBoundingClientRect()` 偏移。**坐标系语义更正（E-7，2026-10-09 回填）**：alpha.9 复测否定了本条原设的"屏幕坐标（DIP）"假设——窗口化下菜单向左上偏移约一个菜单宽、全屏正确，与 screen-DIP 解释矛盾；正确语义为 **params 已是宿主窗口 client 坐标**（四否证判别算术见 E-7）。本条保留 guest 坐标误设的历史事实。
- **修复**：F6（942cddc，按当时 screen-DIP 假设的减法换算——已被 E-7 更正）→ F7（5a47b3c）：params 直用为锚点 + clampPointIntoRect 兜底。
- **预防**：跨坐标系假设不得仅凭社区共识落码——必须官方文档明示或实机双证；且坐标/事件契约类 JSDoc 一经证伪必须同 PR 更正（本条即首例执行：E-6 回填指向 E-7）。

## E-7 右键菜单窗口化偏移、全屏正常（Session 03 hotfix R3，坐标语义最终定版）

- **现象**：alpha.9 复测——窗口化下右键菜单向左上偏移约一个菜单宽（录屏 iShot_2026-10-09_00.22.40.mp4 四处右键实测：左偏 ≈ 菜单宽 0.6-0.9×〔按菜单 ≈220×190 DIP 折算 ≈130-200px〕、上偏 ≈ 菜单高 0.4-0.7×〔≈75-130px〕）；全屏（iShot_2026-10-08_23.53.35.mp4）位置正确。
- **根因（H1：params 已是宿主窗口 client 坐标）**——判别算术（四观测交叉，无一竞争假说可同时通过）：①guest-local 被 alpha.8 否证（params+rect.left ≈1930 溢出视口 → 右缘钳位，录屏实证）；②screen-DIP 被 alpha.9 否证（params−screenX/Y 的欠位移 ≈ 窗口原点〔帧测窗口原点 ≈(77-127, 79) DIP，H1 预测位移=(−77..−127, −107)，与实测左 130-200/上 75-130 方向精确、量级在缩略图测量误差带内吻合——措辞按"方向精确、量级吻合"不称精确相等〕）；③物理像素被全屏正确否证（2× Retina 下应现 2× 偏移）；④混合 DPR 被单显示器否证（两段录屏均单屏单菜单栏）。alpha.8 一条的 ≈1930 出自 R2 轮症状算术（session-03 记录 R2 节）。**运行时第二证：alpha.10 复测（待确认；证伪路径=若窗口化仍偏，设 localStorage bp-debug-menu=1 后 console.warn 回报原始/钳后值）。**
- **修复**：F7（5a47b3c）——params 直用为锚点（H1）；clampPointIntoRect 兜底（viewport 容器 rect，margin 8，null 守卫）；诊断开关（bp-debug-menu=1 → console.warn 原始/钳后）；zoom 假设随坐标系定版删除（client 坐标与 zoom 无关）。
- **预防**：坐标类语义定版须四要素齐——竞争假说穷举/逐假说否证/量级数字与误差带/运行时证伪通道；"待确认第二证"显式标注，复测通过后回填（证据时序纪律）。
- **回填注记（2026-12-09 接管轮）**：「alpha.10 复测待确认」挂账至本日仍未单独特录；beta.16 后宿主升至 0.2.2-rc.5，右键菜单贴边经查为 **Menu 原语删除 getAnchorRect 所致（E-12，R22-2 迁移 anchorPoint+contextual）**，非坐标语义漂移——H1 本身在新宿主的复证随接管轮真机冒烟执行（Electron 同留 44.x，语义无断代先验）。

## E-8 「浏览器增强」设置页空白（Session 04 hotfix R4，用户冒烟 C12 拦截）

- **现象**：alpha.7-α.11 全系，设置 → 浏览器增强：右侧内容纯空白、无报错无加载态（nav 条目正常可选）；翻译全链功能正常。
- **根因**：`useSyncExternalStore(form.subscribe, form.getSnapshot)` **裸传原型方法引用**——官方 ConfigFormController 的 getSnapshot/subscribe 是原型方法（内部读 `this.store`，config-form.ts:94-105），React 以裸函数调用时 `this` 为 undefined → TypeError → 官方 SlotErrorBoundary 捕获后只渲染空 div（错误仅进 renderer console）→ 静默空白。两层测试均漏：spec 假 form 与执行者本地复现都用**箭头闭包假件**（自有属性不读 this），把绑定缺陷测没了；生产 UI 面自 T23 起从未实开验证（C8/C12 一直未覆盖）。
- **修复**：箭头闭包包裹（dsh-websearch 生产可用先例同款）：`useSyncExternalStore((onStoreChange) => form.subscribe(onStoreChange), () => form.getSnapshot())`；spec 假件改为**类形态**（原型方法读 this，镜像真实控制器），修复前 8 例红（同款 this 丢失崩溃）→ 修复后 12/12 绿。S 级三问独立审核 APPROVED（含证红复核与全 src 裸传遗漏面扫描：无第二处）。
- **预防**：凡消费宿主服务对象的方法，**不得裸传方法引用**给 React hooks/回调（箭头包裹或 bind）；测试假件必须**镜像真实依赖的方法形态**（原型方法 vs 箭头属性是行为差异——闭包假件会系统性遮蔽 this 类缺陷）；「渲染正常」类验收在生产 UI 面未实测前不得标记为已验。

## E-9 「浏览器增强」设置切换不保存（Session 04 hotfix R5，用户冒烟复验拦截）

- **现象**：alpha.12，设置页可显示、控件可点击，但任何切换都不落盘（重启全回默认）；官方设置页与 dsh-websearch 插件均正常持久化；profile patch yml 零写入（mtime 停留在写入前）。
- **根因**：组件用 `form.set('translate.enabled', v)` 写**嵌套**字段——客户端 ConfigFormController.set 把 field 作为**单段 path** `['translate.enabled']` 发给 host（官方 config-form.ts:114-116：set→mutate([{path:[field]}])，JSDoc 明示 field 为 namespace section 内**顶层标量**）；host 侧 write() 预检 `isVolatilePath`（官方 settings/src/schema.ts:74-79）按 `schema.dict` **逐段**下钻——`dict['translate.enabled']` 不存在 → false → 抛 `Config field "translate.enabled" is not volatile` → 写入从未发生（客户端 recover 静默回滚）。官方页/websearch 正常是因其配置**顶层平铺**（单段 path 恰好合法）。spec 假件对 set 来者不拒，wire 契约缺陷再次被测试盲区掩盖。
- **修复**：嵌套字段一律 `form.mutate([{op:'set', path:['translate',X], value}])` 多段 path（setTranslateField helper）；重置改**单次原子 mutate** 六 unset op（同 revision 栅栏、无中间半重置态——严格优于原六次 unset）。spec 新增 R5 契约例（所有控件写均为多段 path 且对照**镜像版 isVolatilePath** 逐 op 验证可解析 volatile——点号单段形状永久红）；S 级三问独立审核 APPROVED（含 stash 法证红复核 9 红→复原 14 绿与官方契约 a-d 逐点核验）。
- **预防**：嵌套配置字段的客户端写入必须走 mutate 多段 path——`set/unset` 仅限顶层平铺字段（官方 JSDoc 契约）；测试假件须镜像 host 侧解析语义（本例：镜像 isVolatilePath 使 path 形状错误在单测层即红）；「写入成功」类验收在未见落盘证据（patch diff/mtime）前不得标记为已验。另登记环境级观察：dsh-settings 包未安装致 SettingsPathOpView 类型退化 any（typecheck 不能作为 op 形状证据；运行时无风险）。

## E-10 翻译中图标样式错向 + 模型目录陈旧闭包（Session 04.6 hotfix R6，用户录屏复验拦截）

- **现象**：①翻译中图标显示为旋转圆环动画——用户要求的是原翻译图标直接变橙色（状态着色）；②T41 修复后模型下拉在真实客户端仍为空（通道已注入但选项永不加载）。
- **根因**：①T40 实现选择了 spinner 形态（border+animation+隐藏原图标），且 color-only 修正稿 `.bp-toolBusy`（特异度 0,1,0）会被必然同时生效的 `.bp-tool:disabled`（0,2,0）压制——运行态按钮是 disabled，级联必然灰色胜出（S 级审核 happy-dom 实测坐实）；②`registerBrowserPlusSettings(ctx, t, onForm, loadModelOptions)` 在 `ctx.inject(['remote','remote.session'])` 回调触发之前同步调用，捕获的是初始空壳 `async () => []`；注入就绪后对变量的重新赋值不传播进已传走的函数引用（值传递陈旧闭包）——spec 只钉了注入列表，未钉委托链。
- **修复**：①`.bp-tool.bp-toolBusy{color:var(--dsw-alias-state-warn-tertiary)}` 复合选择器（0,2,0 且源序在后，压过 :disabled）——图标保留、仅着橙、无动画；spec 断言同步复合选择器并注释因果。②传委托包装 `() => loadModelOptions()`（调用时读当前变量）；新增链路 spec：apply→注入晚于 apply→configForms→whileServed→section.inject→loadModels 全链断言拉平选项（先红：空壳症状精确复现）。
- **预防**：①禁用态元素的状态着色必须做特异度算术（disabled 伪类 0,2,0 是常见压制者），cssText 字符串断言测不出级联——级联行为须实测或复合选择器钉死；②「惰性注入回调里重赋值的变量」不得在注入前以值传入下游——一律传委托包装（`() => var()`）或注入完成后才注册消费者；同型排查（servedConfig 等）均为活读箭头，无第二处。

## E-11 DeepL 密钥逐键写入把事件对象当值发往 Host（Session 04.7 / T48 实现期发现，存量缺陷）

- **现象**：T48 把 key 输入改为 blur 提交时 typecheck 立即报错——旧代码 `onChange={(value) => { setTranslateField(form, 'deeplKey', value) }}` 的 `value` 实为 DOM ChangeEvent。真实 Input 原语是原生属性透传（ui-primitives Input.tsx 把 `{...rest}` 直展到 `<input>`，类型 = 自有 props & InputHTMLAttributes），onChange 收到 ChangeEvent 而非字符串；spec 的 Input mock 却声明 `onChange?: (value: string) => void`，与真实契约相悖。
- **根因**：mock 契约偏离真实组件 props 形态——E-8/E-9 同一元类第三发（形态类）。旧代码每键把 SyntheticEvent 对象作为 `translate.deeplKey` 的值 mutate（事件对象经 RPC 序列化≈空对象），且 `setTranslateField` 形参 `value: unknown` 连类型检查也吞掉，缺陷在编译层不可见。用户侧从未报出：key 行仅在选 DeepL 时渲染且用户尚未实配 key。
- **修复**（d7b2e21）：组件改读 `event.currentTarget.value`；spec mock 的 onChange 改为 DOM 形态 `(event: { currentTarget: { value: string } }) => void` 并以 `{ currentTarget: { value } }` 调用——假件与真实契约同形；T48 的 blur 提交顺带消灭了逐键 mutate 面。
- **预防**：mock 官方原语时 props 类型必须对照安装包 d.ts（Input = InputHTMLAttributes 透传）而非想当然的受控回调签名；回调/写入辅助函数的形参保持具体类型（不用 `unknown`），让契约错配在编译期即红。

## E-12 宿主升级 0.2.2-rc.5 后右键菜单贴边、悬停/管理器样式漂移（Session 07 接管轮 R22，2026-12-09）

- **现象**：宿主 0.2.0-rc.2 → 0.2.2-rc.5 升级后三回归（用户六截图）：①页面右键菜单贴窗口左/右边缘，不在鼠标附近；②收藏 URL 悬停预览卡「大的大、小的小」；③书签管理器边框/尺寸观感不一。
- **根因**：①宿主 rc.5 Menu 原语**删除 `getAnchorRect` prop**（rc.2 存在），插件传入的鼠标坐标锚点被静默忽略，菜单回落锚定到隐形 `<span aria-hidden/>`（面板流式布局端点）——断代在 typecheck（devDeps 钉旧类型）与测试（Menu 全 mock）两层均不可见；②悬停卡=宿主 Tooltip 原语（width:max-content/上限 50vw，内容行数驱动），rc.5 气泡 CSS 重构后长 URL 气泡可达半视口宽；③插件散落 magic number × 宿主原语排版面变更（Menu.module.css 两版 diff 236 行）失配。E-8/E-9/E-11「形态类」元类的第四发，且首次由**宿主外部断代**触发。
- **修复**：R22-1 devDeps/peer 全升 0.2.2-rc.5（typecheck 红清单即断代面清单：getAnchorRect×2 + ClientRemote 命名空间〔typert-protocol 伴生升版〕）；R22-2 迁移 `anchorPoint`+`contextual`（rc.5 契约）+ Menu mock 镜像新契约；R22-3 四处悬停 Tooltip `maxWidth={320}`；R22-4 `browserPlusMetrics` 常量层单源（cssText 逐字节不变亲证）。
- **预防**：**消费宿主原语的插件，devDeps 必须跟随宿主线升级**——typecheck 锚在旧类型时原语 props 断代静默通过（本例距宿主升级近两月未显形）；测试假件只镜像「本仓期待的契约」，宿主契约变更必须同步改假件（假件钉死旧语义=永久盲区）；宿主升级后先跑 `pnpm typecheck` 再跑测试——红在类型层先于红在行为层。

## E-13 宿主升级 0.2.2-rc.5 → 0.3.0-rc.1 后插件被拒载（Session 08 适配轮 R25，2026-12-16）

- **现象**：用户升级桌面客户端至 0.3.0-rc.1 后，插件管理页显示 dsh-browser-plus「未运行」+ 红色不兼容警告（截图在案）；插件已安装但 bundle 被准入门跳过（行不挂载）。
- **根因**：①peer `@deepseek-ai/dsh-app-boot ^0.2.2-rc.5` 为 caret 上 prerelease——去糖上界 `<0.3.0-0` sentinel 排斥 0.3.0 线一切预发布，新线 rc 发布当天即拒（形态 A）；插件未声明 `engines.dsh`（宿主准入独裁字段），落回 peers 全匹配判定。②类型/运行面伴生断代：宿主供 React 19（devDeps 锚 18 则类型面失真）、`remote.session.modelCatalog()` 改名 `remote.models.catalog()`（v0.2.3-alpha.3）、cordis 4.1→4.2。
- **修复**：R25-1 双声明 `engines.dsh` + peer 同值显式区间 `>=0.3.0-rc.1 <0.4.0`（**禁 caret/tilde 上界**——sentinel 陷阱）+ cordis `~4.2.0`；R25-2 devDeps 18 项 → 0.3.0-rc.1 + react/^19.3.1 + @types ~19.3（typecheck 0 错=消费面落兼容区）；R25-3 models 迁移**双改**（inject 键 `remote.models` + `.models.catalog()`——只改调用不改键是惰性失败，沙箱激活无 warning 抓不住，冒烟点名模型下拉）；六门 395/395；沙箱装入+接管补丁生效+零警告。
- **预防**：**宿主线升级先跑 upgrade-guide 索引法**（host-upgrade §1 三步：得区间→逐版本读→对仓扫描命中落盘），不凭报错猜；**peer 上界一律显式区间写完整版本号**，prerelease 线上 caret/tilde 即雷（semver sentinel）；engines.dsh 显式声明为准入正道（有则独裁、免 peer 枚举漂移连坐）；上界 `<0.4.0` 在宿主 includePrerelease 语义下会放行 0.4.0-rc.*——**0.4 线 rc 出现时须收紧上界再装**（breakage 简表注记在案）。

## E-14 R26 去除 JS 标题截断后管理器弹窗右侧大片空白（Session 09 热修 R26-8，2026-12-17）

- **现象**：用户报障（截图）：beta.21 管理器弹窗被拉至 ~93% 窗宽，内容列钉死 460px 靠左，头/脚拉伸全宽，中段右侧 ~65% 空白占位，滚动条悬在内容区右缘。
- **根因**：`.bp-managerPanel` 无显式宽度（shrink-to-fit），行内容固有宽参与面板定宽，`max-width:94%` 只是上限不是约束。R12 的 JS `slice(0,10)` 曾把每行标题的最大内容宽隐性钳在 ~140px（最宽行 ≤460 恰不越界）；R26-3 去截断改纯 CSS ellipsis 只考虑了**渲染态**，漏了**固有尺寸链路**——长 URL 标题完整文本参与 max-content 计算，最长一条直顶 94% 上限撑开面板，body 仍 `min(460px,100%)`=460 → 大空白。jsdom 无布局引擎，红绿钉子（cssText 字符串）测不出几何。
- **修复**：面板显式 `width:min(460px,94%)`（复用 managerBodyWidth 度量，替代裸 max-width:94%），切断「行内容宽→面板宽」依赖；窄窗行为不变（94% 份额语义保留）；styles.spec R26-8 钉子。同批吸收门6 F-2（box-sizing:border-box 补齐，28px 边框精度）/F-3（基础 managerTool hover 入 hover 媒体块）/F-6（Button mock icon 透传+断言）→ beta.22。
- **预防**：改弹窗/浮层布局几何时必须同步审**固有尺寸链**（shrink-to-fit 容器吃子项 max-content——任何「参与内容宽」的子项变化都可能改容器宽），不只看渲染态；去 JS 截断/去定宽这类「让内容变长」的改动，先查容器有没有显式宽度兜底；比例类回归优先用户实机截图核对（布局引擎行为单测层不可见）。

## E-15 npm 首发手动发布 E404：死令牌静默致 PUT 404 且无通行密钥弹窗（Session 10 C3，2026-12-20）

- **现象**：v0.1.0 首发在用户交互终端执行 `npm publish --registry https://registry.npmjs.org --access public`，直接 `npm error 404 Not Found - PUT https://registry.npmjs.org/@maricgeer%2fdsh-browser-plus`——**通行密钥（WebAuthn）弹窗从未出现**；同机 npm ≥ 11.7、账号 2FA 为通行密钥形态，条件全部满足。
- **根因**：`~/.npmrc` 残留一枚**死 authToken**（历史会话遗留），npm 静默优先使用它——registry 对「携带无效/无权限令牌的 PUT」以 404 掩盖（权限掩码行为），既不提示令牌失效也不触发浏览器认证流。同型案例 2026-11-06 已归档（dsh-subagent-model-pin 仓 dont-do「npm 认证与删除」节：同样 E404、同样死令牌根因），但本轮 C3 交付给用户的发布命令**未附目标终端预检**（`npm --version` + `npm whoami`），已归档教训没有被流程强制触发——「有档不用」本身是二阶根因。
- **修复**：同终端先 `npm login`（浏览器弹 npmjs.com 认证页 → 通行密钥确认，maricgeer 身份回报）→ 立即重发 publish 成功：`+ @maricgeer/dsh-browser-plus@0.1.0`，tarball shasum 与本地 npm pack 逐字节一致（6be18cc0…）。
- **预防**：**手动发布类交接必须附目标终端预检输出**三件——`npm --version`（≥ 11.7，通行密钥协议前提）、`npm whoami`（回报预期账号或显式提示需登录）、`~/.npmrc` 无残留 authToken（`npm config list` 核对）；**新 scoped 包 PUT 404 的第一怀疑 = 死令牌/外来令牌**，不是名字占用（名字占用在 `npm view` 阶段就会显形）；会话级死令牌用完即清，不留 `~/.npmrc` 全局令牌。
