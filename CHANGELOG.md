# CHANGELOG

> 格式：CalVer 纯日期，反向时间序，最新在上。条目分段：新增 / 清偿 / 治理 / 诚实标注（遗留项）/ 跟踪（观察期）。
> 诚实标注原则：宁可暴露遗留也不粉饰；🟢 延后项在此显式声明。
> 发布锚点：自 v0.1.0 起每个发布版附「## vX.Y.Z — 日期」版本式头（四方一致锚点；日常条目保持 CalVer）。

---

## v0.1.0 — 2026-12-20

首个公开发布（npm `@maricgeer/dsh-browser-plus`，手动占位首发通道）。能力面 = 历次 CalVer 条目全量：接管式浏览器（地址消毒/导航/隔离 Agent 档）、网页翻译（全文/双语/LLM/auto 可达性路由 + tuning 调优节）、尺寸模式（free/mobile/pad + 自定义）、书签系统（栏/管理器/右键）、设置节（即写即存）。发布面：双语插件详情卡 + locale、CI/OIDC release 链、engines.dsh `>=0.3.0-rc.1 <0.4.0`。装版：`dsh plugin --profile desktop add @maricgeer/dsh-browser-plus`。插件版本阶梯独立导出，非宿主版本同步。

---

## 2026-12-20 — Session 10 接管审核轮（beta.22 → v0.1.0 [审核+整改+发布链标准化]；独立交叉验证 + 裁定 0–9 + 整改终态门四步全过）

**背景**：用户令接管审核（规范符合性/设置页/代码质量/上游兼容/发布标准化五面）。程序：机械初筛 + 双独立深审（仓盘点 37 取证 / 源码逐文件 119 取证）+ 断代面独立审计 + 差距报告独立交叉验证（小修回填）→ 裁定 0–9 → 整改。档案：docs/takeover/2026-12-20/（project-profile / takeover-report / ruling-record / dev-plan）+ docs/evidence/2026-12-20-takeover/write-off-ledger.md。

**P0 裁定（0 号）**：npm 裸名 `dsh-browser-plus` 已被第三方 particlelight（0.5.x CDP 线，独立撞名）占用 → 发布名迁 **@maricgeer scope**（验空可用）；ADR-004 修订「包名腿分离」：patch insert `name` 与模块工厂注册 id 随包名，行 id/设置 ns/wire 契约零迁移（manifest.spec 钉死）。

**清偿**
- B1 三缺陷（TDD 红→绿）：设置尺寸行错渲染门（translate 节误门，缺节即静默隐藏）；三处设置订阅泄漏（effect 化 + 卸载断言）；translate 远程挂载竞态 + rejection 吞错（存活守卫 + warn 落面）
- B2 死代码：死旋钮 autoTranslateOnLoad、沙箱死接缝、isolated 冗余第 8 参（真通道=request 展开）、bp-debug-menu 生产后门、BarDrop 估计几何收敛 browserPlusMetrics；devDeps 14 项「零引用」实为 12 项宿主包未声明导入的供给声明（裁定 5 修正 14→2，仅删 mdast-util-math/micromark-extension-math）——教训：删 devDeps 前必须扫 node_modules/@deepseek-ai/*/lib 转导导入
- B3 文案对账：locale 六处「后续版本」过期文案（zh3+en3）、README 兼容段（0.2.2-rc.5→engines 区间）/用例数/patch 行为描述、definition.ts priority 误导注释、lint.mjs 注释收窄
- B4 结构：provider 五元联合单源化（TranslateProviderSetting + satisfies 编译期防漂移，客户端 type-only 导入不破边界）、孤儿 JSDoc×4 归位、EDGE/LLM 并发具名、aria 语义键（死键 settings.group.viewport 删除——i18n 门先红捕获）、entry 补契约 `name` 导出

**新增**
- B5 可达性 tunables 入 Config（裁定 4-B）：`tuning` 节五键（probeTimeoutMs/probeCacheMs/google/edge/llmConcurrency，volatile + 区间守卫）；DEFAULT_TRANSLATE_TUNING 单源；apply 防御式读取（volatile get-ref 与裸数双形态）；README 配置速览
- B6 插件详情页四件套：docs/plugin-page.{zh,en}.md（19 行卡结构）+ locale/{zh,en}.json（meta 三键）；files+exports(locale) 联动；manifest.spec 三断言（白名单/exports/解析+无 BOM+指针可达）
- B7 发布链：repository/bugs/homepage（GeerMrc/dsh-browser-plus）；.github/workflows/ci.yml（node 22/24 矩阵跑本仓六门 + 密钥模式扫描 + 发布预演）与 release.yml（preflight --ci 前置 + tarball 白名单 + OIDC publish，npm@11）；release-preflight/scan-secrets 入仓；ADR-012（设置页两处有意偏离，裁定 7）；.gitignore 补 dist-artifacts/.env

**治理**
- 上游审计（A4）：0.3.0-rc.1→rc.4 全消费面**零漂移**（11 宿主包 + Electron 桥 + anchorPoint；唯一 src diff 为一处注释）→ 按裁定「命中才升」零命中不升锚，结论落档 STATUS
- 整改终态门四步：legacy-diagnose **exit 0**（原 P1×2/P2×1 全清，review 项三态核销台账在档）；补装验证全绿（release-preflight --tarball PASS）；typecheck→build→test **422/422**；工作树净 + lockfile 同步
- B10a 沙箱冒烟（隔离 DSH_HOME）：scoped tarball 绝对路径装版（相对路径=内层 pnpm CWD 假设坑，落档）；bundles 含 @maricgeer/dsh-browser-plus、**零 skippedBundles**（准入过）；dump 三腿可见；`ui-sidebar-browser not found` = headless 树语境产物（官方行在 desktop 树，B10b 定性）；泄漏三查净（家目录 profiles 零差异）
- 历史	tag v0.1.0-beta.1 保留本地**永不推送**（裁定 6）；仓根 48 个历史 tgz 清理；六门计数口径统一为 vitest 实跑（422）

**诚实标注**
- README zh-only（en 面由双语卡承载，有意）；`dsh.client.inject` 含未消费 ui-session（历史有据，挂账问询）；`remote.models` as 转型无编译保护（官方消费先例同型）

**补记（2026-12-20 同日，发布链全闭环）**
- B10b desktop 生产装版（用户闸口）：用户退出应用 → registry 通道 `plugin add @maricgeer/dsh-browser-plus`（0.1.0）→ **cmp 三态逐字节**（源码 lib == tarball == 安装副本，shasum 6be18cc0cf68459aa4ceda6d5eaf1c839663dd74）→ 插件页详情卡渲染（非 README 回退）→ 用户七场景 GUI 冒烟**全部通过**（含禁用插件→官方 browser tab 恢复的对称验证，ADR-001 裁定 2 补证闭环）
- C3 手动首发：首试 E404（死 authToken 静默，通行密钥弹窗未出）→ 同终端 `npm login` 后重发成功；教训四要素落 error-log **E-15**（交接必须附目标终端预检三件：npm --version ≥ 11.7 / npm whoami / ~/.npmrc 无残留令牌）
- C4 Trusted Publisher 配置（用户网页）：七字段核验（Publisher=GitHub Actions / GeerMrc/dsh-browser-plus / release.yml / Environment 空 / ☑ Allow npm publish / ☐ dist-tag）；2 天窗起算
- v0.1.0 闭环验收 ALL GREEN：`npm view` 元数据（repository/dist/tag latest）/ tarball URL 200 / registry 通道干净沙箱重装 / 远端 CI 双矩阵绿
- **D-2 核销**（发布链全通：CI + release workflow + TP + npm 0.1.0 在架）；**D-3 转 v0.1.1 起**（tag 纪律自首个 workflow 发布生效，v0.1.0 手动首发无 tag 为设计内）

---

## v0.1.1 — 2026-12-20

收尾打磨版（首个 workflow 自动发布，激活 Trusted Publisher 链）。门6 小票池三票全清：F-4' 书签栏标签去 JS 10 字截断改 CSS 单一截断点（`.bp-bookmarkBar` 补 `overflow-x:auto`，E-14 固有宽教训施于 bar；`bookmarkShortLabel`→`bookmarkBarLabel` 全量返回、两处内联文件夹截断改 `{child.title}`）；F-8' 管理器行级「+」钮可访问名改 `bookmark.newSubfolder`（与 footer 顶层「新建文件夹」语义区分，读屏不再双同名）；F-1' `scripts/smoke.mjs` 入库（B10a 沙箱验收流程化：pack → 隔离 DSH_HOME → 绝对路径 add → dump 组合断言 → remove → 组合/清单/node_modules 三查零残留；`pnpm smoke` 一键，本地专用不进 CI）。测试 422→**424**（过期截断断言改全文本期望 + bar 滚动钉子）。发布面：先推 main 后推 tag v0.1.1 → release.yml（preflight → tarball 白名单 → OIDC publish）→ 发布三验。附：6 语种 locale 扩展评估挂 v0.2.0（当前 zh/en 双语面完整）。

---

## 2026-12-16→17 — Session 09 精修轮 R26 + E-14 热修（beta.20 → beta.22 [书签管理器官方对齐精修：图标单源/列网格/层级/行节奏/胶囊/footer + 空白占位热修]；双路取证 + 门0 审核 4 必改 + 门6 审核 PASS-WITH-FINDINGS 当日吸收；beta.22 装版）

**背景**：用户复验反馈——管理器滚动 OK 但视觉粗糙（字体协同/边框层级/整体比例），要求全面对齐官方 DSH 规范。规划期双路独立 Explore Agent（官方度量正本 74 次取证 + 插件根因审计 88 次取证，九项截图问题全定位 file:line），报告归档 docs/evidence/2026-12-16-manager-polish/（00-04）。

**新增**
- R26-1 图标单源化：管理器与书签栏全部换官方 `@deepseek-ai/dsh-client-ui-primitives` 图标（IconPlusOutline/IconCloseOutline/IconFolderClose + **IconTrashOutline**——官方无 minus，删除语汇归位 trash）；删除钮走官方危险处理（error-primary 色 + `interactive-bg-hover-danger` 洗，PluginManagerPage deleteButton 复刻）；头部 × hover 禁用特判删除（与官方 Modal 关闭钮一致）；device-icons 裁剪至设备/星标 5 枚（官方无对应字形，plan-012 用户定向保留）
- R26-2 列网格+层级：move-to select 定宽 `132px;flex:none`（原 width:auto 随分组名 68-132px 浮动）；文件夹名改 flex:1 宽列（删除钮两类行同列右对齐，原悬行中部相距 274px）；缩进 base 16→12（对齐头/脚 12px）/ step 20→**32**（≥ 前导 24+8，**子行严格右于父名 8px**——原 20 < 前导 32 层级倒挂）；文件夹行加 IconFolder 16px tertiary 前导（官方 FileTree 区分手法，无字重差）；+ 钮移至名后行尾（前导严格=24px，算术成立前提）
- R26-3 行节奏+字号统一：输入框作用域覆写复刻官方 InlineEditor 处理（28px/R8/**13px**/bg-base——Input 原语无 sm 变体；InlineEditor 组件经审核员亲证不兼容 StagedText：无 placeholder/maxLength 透传、autoFocus、textarea，弃用有据）；行 34px=28+2×3 官方菜单行节奏（原 32px 输入+3px padding 架空至 38-40px）；行 hover → `interactive-bg-hover`（原 bg-layer-1 与输入框背景融边）；标题去 JS slice(0,10) 截断 → 纯 CSS ellipsis（CJK/ASCII 像素宽差异不再参差）；空态补 `xs-13` 字号（原继承宿主默认）
- R26-4 占位符钉子：`.bp-managerInput input::placeholder{label-tertiary}` 插件作用域显式落档（防原语漂移）
- R26-5 计数胶囊：头部计数 → 官方 SessionPanel badgeTotal 完整复刻（16px 高 999px+corner-shape:round、11/500 tabular-nums、interactive 洗底+label-secondary；原裸 12px 灰字漂离感）
- R26-6 footer 平衡：左端裸 24px 图标钮 → 官方 Button outline sm + IconPlusOutline(14) +「新建文件夹」文字（DirectoryBrowser 范式，两端同 28px 同语汇）；「清除全部书签」加 `.bp-managerDanger` 消费者覆写（C3 逐字复刻：error-primary 墨 + 30% 红框 + 8% 红 hover 洗）；sm vs 官方先例 md 为有意偏离（460px 面板比例，留痕）

**清偿**
- R26-7 死类清理：`.bp-managerLabel`/`.bp-managerUrl`（R13 改版残留）+ `.bp-managerFolder{flex:none}`（无效规则）+ 常量 managerLabelWidth/managerUrlMinWidth（grep 零消费者亲证后删除，类图/钉子同步）

**治理**
- 角色隔离六门：门0 独立二次审核 **NEEDS REVISION 4 必改**当日吸收（①导入 specifier 主入口——BASELINE external 整串匹配，/client 会内联官方源码破坏 factory 契约 ②InlineEditor 不兼容改判作用域覆写路径 ③placeholder 选择器条件化 ④+ 钮位置与 12/32 算术写入验收）；门1 七项逐项红→绿（+15 新钉子）；门2 六门 **410/410**+tsc 0+lint/build/gate:bundle；门3 打包冒烟 **18/18**（首轮 6 假阴甄别：external 导入名/`${M.*}` 运行时插值/attr 冒号空格——R22-4 已知打包特性，修正断言后全过）+ 沙箱准入放行/接管补丁实证/零警告/泄漏三查净/沙箱已删；门4 生产装版（用户手动退出亲证退净〔遗留 v8web 无头 host 不涉 desktop profile，未动〕→ beta.20→beta.21 add 413ms → **cmp 三态逐字节** → 特征+engines 亲验 → 重启稳定无崩溃循环）。计数语义/面板宽高/数据模型不动（460×min(78%,560) R23/R24 已确认）。冒烟移交用户（session-09）

**热修 R26-8 + 门6 吸收（2026-12-17，beta.21 → beta.22）**
- **E-14 用户报障**：管理器弹窗右侧大片空白（面板被拉至 94% 上限、内容钉 460 靠左）。根因=R26-3 去 JS 标题截断后，长标题完整文本参与面板 shrink-to-fit 固有宽计算直顶上限（R12 的 slice 曾隐性钳制）。修复：面板显式 `width:min(460px,94%)`（复用 managerBodyWidth），切断固有宽链路；styles.spec 钉子。预防条：改布局几何须同步审固有尺寸链，不只看渲染态。
- **门6 独立回顾审核 PASS-WITH-FINDINGS**（实质声称全交叉验证通过）：F-2 box-sizing:border-box 补齐（28px 精度）、F-3 基础 managerTool hover 入 `(hover:hover)` 媒体块、F-6 Button mock icon 透传+断言——**三项当场吸收进 beta.22**；F-1 冒烟脚本未入库 / F-4 bar 同型 JS 截断 / F-8 双新建动作同名可访问名——挂账下轮小票。六门 **413/413**+沙箱准入 628ms 零警告。

---
## 2026-12-16 — Session 08 适配轮 R25（beta.19 → beta.20 [宿主 0.3.0-rc.1 适配：准入双声明 / React 19 / models remote 迁移]；host-upgrade 四步闭环 + 独立二次审核 PASS-WITH-FINDINGS 2 必改吸收；**beta.18/19 打包未装，R23/R24/R25 三轮合并随 beta.20 一轮装版**）

**背景**：用户升级桌面客户端至 0.3.0-rc.1，插件管理页「未运行」不兼容警告（拒载实证）；npm 线已至 0.3.0-rc.3（本仓源码核验锚 rc.1，engines 上界 `<0.4.0` 放行整线）。断代识别走官方 upgrade-guide 索引法（v0.2.3-alpha.1..4 + v0.3.0-alpha.1 共 78 条全读，双 Explore Agent 报告归档 docs/evidence/2026-12-16-host-upgrade/）。

**新增**
- R25-1 准入声明：`engines.dsh: ">=0.3.0-rc.1 <0.4.0"`（宿主准入独裁字段，首次显式声明）+ peer `dsh-app-boot` 同值显式区间（**弃 caret——prerelease sentinel 陷阱，E-13**）+ cordis peer/devDep `~4.2.0`；manifest.spec 钉子同步 + engines.dsh 断言（+1 用例）；semver 双值断言亲证（rc.1/rc.3/0.3.x 放行，旧 peer 断代复现，0.2.2-rc.5/0.4.0 stable 拒）
- R25-3 models-remote 迁移（v0.2.3-alpha.3）：inject 键 `['remote','remote.session']` → `['remote','remote.models']` + `remote.models.catalog()` **双改**（二次审核 F-2：只改调用不改键=惰性失败，沙箱抓不住）；apply.client.spec 假件镜像迁移

**清偿**
- R25-2 依赖对齐：devDeps 18 项 dsh 家族 → 0.3.0-rc.1；typert 双处 → 0.3.0-rc.1（区间内纯增量，wire 契约 remote-descriptors.spec 回归绿）；react/react-dom → ^19.3.1、@types → ~19.3（react-19-client-runtime 迁移；插件 src 零 React18 残留，@testing-library/react ^16.3.3 已达标）；**typecheck 0 错**=消费面全落官方兼容区（双拼写兼容承诺下 5 处值导入保留 root 拼写——**登记债**：guide 明言 `/client` value exports will be reduced over time，root 值导出面收缩时升级为必修）

**治理**
- host-upgrade 四步闭环：①官方断代声明索引法（breakage 简表 docs/upgrade/2026-12-16-breakage.md，独立二次审核 PASS-WITH-FINDINGS——F-1 值导入漏记/F-2 inject 键+惰性路径 2 必改当日吸收；S-1/2/3 建议吸收）②手工修仓（R25-1..4）③沙箱验证（DSH_HOME 隔离：准入放行+装入+**接管补丁生效实证**〔`ui-sidebar-browser disabled:true` + `patched by dsh-browser-plus`〕+零警告零跳过+泄漏三查净；smoke profile 的 entry-not-found 为组合树语境产物，web 组合树复证无警告）④生产重装完成（用户退出应用〔首次 ⌘Q 未生效，AppleEvent 优雅退出补执行〕→ add beta.20〔beta.17→beta.20，准入放行〕→ **cmp 三态合一**〔源码==tarball==安装副本逐字节〕→ 安装副本亲验〔engines.dsh 区间/models 双改/modelCatalog 零残留〕→ 应用重启存活〔GUI+desktop-host 稳定〕）。六门 **395/395**（React19 下）。冒烟七场景移交用户（session-08）
- 上界注记：`<0.4.0` 在宿主 includePrerelease 语义下放行 0.4.0-rc.*——0.4 线 rc 出现时须收紧上界（E-13 预防条）

---
## 2026-12-16 — Session 07 hotfix R24（beta.18 → beta.19 [管理器面板像素天花板：min(78%,560px)]；用户复验反馈轮；**beta.18 打包未装，R23+R24 合并随 beta.19 一轮装版**）

**新增**
- R24 面板高度绝对上限（用户反馈：视口百分比上限在大屏下仍高瘦、滚动介入太晚；「超过 ~10-12 条收藏应封顶成滚动」）：`max-height: min(78%, 560px)`——560px ≈ 头栏 + **12 行** + 脚栏，超过 12 行即内滚动；面板恒定 460×560 对话框比例（不再随窗口拉长）；矮窗口仍由 78% 管住。度量入 `browserPlusMetrics`（+managerPanelMaxHeightPct/Px），styles.spec 钉死（R23 的 78% 字面钉点移交 R24 形态）
- 澄清记录：管理器为 overlay 悬浮（不拉伸网页布局）；既有 body overflow-y:auto 上限机制保留，本轮补的是绝对天花板

**诚实标注**
- beta.18（R23）打包后装版挂账（用户未再回复退出应用）——本轮 R24 后合并为 beta.19 一次装版；CHANGELOG/STATUS 如实记录装版节奏

**治理**
- hotfix（R20 先例）：现状实现梳理（beta.17 实装 vs R23 仓内待装的差异表，session-07）→ 红绿 → **394/394** 六门 → beta.19 装版（cmp 三态 + 特征亲验 + 重启存活）

---
## 2026-12-09 — Session 07 hotfix R23（beta.17 → beta.18 [书签管理器比例精修：结构不变，比例/边框/层级调优]；用户截图取证）

**新增**
- R23 管理器比例精修（用户复验反馈：面板偏修长/列比例失调/边框噪点/层级不清；**整体排版布局结构不变**为前提）：①body 宽 400→**460**（min(460px,100%)——列不再挤压；R11 期 460-520 的「过大」痛点在 520，460+100% 上限无双滚动回归）②面板 max-height 82%→**78%**（16 行场景不再逼近屏底）③备注输入 110→**96**（=R11 文件夹重命名同值，maxLength 10 足容）④移动到下拉作用域收窄 max-width 240→**132**（`.bp-managerRow .bp-settingSelect` 作用域覆盖——设置页共用类不受影响；短分组名不再大面积留白）⑤**去逐行分隔线**（`.bp-managerRow + .bp-managerRow` border 规则删除），分组行接 `bp-managerFolder` 类以 **8px 组间距**成块（边框噪点减半：输入框自边框 + hover 高亮承担行识别，分组块承担层级识别）⑥全部值入 `browserPlusMetrics` 单源（+managerSelectMaxWidth/managerGroupGap），styles.spec 钉死结构不变断言（无逐行 border 规则 + 组间距 + 面板 78%）

**治理**
- hotfix（R20 先例：截图取证→spec 钉死红绿→六门）：截图分析（修长 1:1.6/URL 列全截断/下拉留白/边框双网格）→ 红绿 → **393/393** 六门 → beta.18 装版

---
## 2026-12-09 — Session 07 接管轮 R22（beta.16 → beta.17 [宿主 0.2.2-rc.5 断代修复 / 悬停与管理器样式统一 / 合规补装]；takeover 2026-12-09 全套审核产物 + 独立交叉验证 PASS-WITH-FINDINGS 4 必改全吸收 + 阶段 4 回顾审核两必改吸收）

**背景**：DSH 桌面客户端升级 0.2.0-rc.2 → 0.2.2-rc.5 后三回归（用户截图报障）：右键菜单贴窗口边缘、书签悬停卡大小不一、书签管理器边框/尺寸不一。接管审核（docs/takeover/2026-12-09/）：legacy-diagnose 初筛 + clone 基线 388/388 + 密钥扫描零命中 + 独立交叉验证 PASS-WITH-FINDINGS（4 必改当日回改：maxWidth/gap 与 dense/compact 系 rc.2 已有之误记勘正、review 计数对账补 G-17、G-13 依宿主 profile.ts:59-61 双 tag 亲证关闭、R22-1 验收补 manifest.spec 断言同步）。

**新增**
- R22-2 右键菜单定位修复（Bug① 根因）：宿主 rc.5 Menu 原语**删除 `getAnchorRect` prop**，旧锚点被静默忽略致菜单回落至隐形锚 span（面板布局端点=贴边现象）。迁移 rc.5 契约：右键菜单传 `anchorPoint={{x,y}}` + `contextual`（光标定位/上下文手势，内建 WebKit 视觉视口补偿）；星标选择器传 `anchorPoint`（按钮下缘点）；**测试假件镜像 rc.5 契约**（Menu mock 回显 anchorPoint/contextual——修复「假件钉死旧语义」盲区）；+1 契约用例
- R22-4 尺寸常量层：`browserPlusMetrics`（styles.ts）单源持有 chrome/管理器/浮层全部共享像素值；cssText 模板插值消费（styles.spec 钉 metrics↔cssText 对应）；menu.ts clampFlyoutRect 估计与 BookmarkManager 缩进同源消费（menu.spec 钉「估计=sized(常量)」等价）；**模板化前后 cssText 逐字节一致**（重构视觉零变化，双侧求值亲证）；rc.5 原语重校结论入 evidence/T25
- R22-3 悬停卡统一上限：四处书签悬停 Tooltip（栏项/栏下拉行/右键浮层行/管理器标题）传 `maxWidth={320}`（仓内先例 Settings:44 同值；宿主惯例 300–360 区间）——长 URL 不再撑至半视口宽；R15 按字段分行约定不变
- R22-5 合规补装：LICENSE（MIT，GeerMrc；与 package.json license 字段一致）、README.md（对外分发面：功能/兼容/安装/开发）、packageManager 钉版 pnpm@11.23.0

**清偿**
- R22-1 依赖对齐：devDeps **17 项升版至 0.2.2-rc.5**（16×0.2.0-rc.2〔含 typert-protocol 伴生〕+ code-language 0.1.7-rc.2〔npm 与宿主 rc.5 双证其 0.2.x 线〕）+ dsh-app-boot devDep 镜像新增（合计 18 项 rc.5 线）；peer `^0.2.0-rc.2` → `^0.2.2-rc.5`（semver 预发布元组规则不收容旧值）；**typert-protocol 双处 0.2.0-rc.2→0.2.2-rc.5**（伴生改动：rc.5 api-gateway ClientRemote 消费 rc.5 协议类型，根级单版本解析使 split 不可行；协议 rc.2→rc.5 纯增量，wire 契约仍由 remote-descriptors.spec 钉死；ruling-record 伴生条目在案）；manifest.spec 钉版断言同步。**typecheck 红清单即断代面实证**：getAnchorRect ×2（R22-2 消解）+ ClientRemote 命名空间（typert 升版消解）
- 治理文档三异常修正：plan-020 文件名日期 10-20→10-12（git mv，内容为准）；STATUS 台账 06.2 双管道粘行按 33f3521 原行忠实还原为两行；error-log E-7「alpha.10 复测待确认」回填注记（挂账交代 + 贴边根因归 E-12 澄清）

**诚实标注（遗留项）**
- E-7 H1 坐标语义在 0.2.2-rc.5 的真机复证随装版冒烟执行（bp-debug-menu=1 通道在；Electron 同留 44.x 无断代先验）
- 挂账（裁定 D-2/D-3）：git remote/repository 字段/CI 发布链（发布专项）；tag v0.1.0-beta.1 漂移在 M-P5 版本门四方一致对齐
- LICENSE 版权人取 GeerMrc（用户公开身份），如需变更随 M-P5 一并处理

**治理**
- 接管轮（dsh-plugin-dev 技能）：阶段 0-7 全程——宿主事实（0.2.2-rc.5=技能基线上界）→ 3 独立探索报告 + 宿主 tags 定向取证 → 差距报告（P0×1/P1×3/P2×5/P3×1/review×7，G-01..G-17）→ 独立交叉验证 PASS-WITH-FINDINGS 4 必改全吸收 → 用户裁定（计划批准为证，D-1..D-4=A/A/A/A + 伴生改动 1 条）→ R22-1..5 逐项 TDD → 六门绿 392/392 → 阶段 4 独立回顾审核 NEEDS REVISION 两必改吸收（「装版未发生不得记已完成」改记待执行；依赖计数 17 项勘正）
- **装版状态（回填，2026-12-09 当日完成）**：用户退出宿主应用并授权装版 → beta.17 bump → build → pack → Node 冒烟（tarball 全产物 + anchorPoint/contextual/metrics/maxWidth:320 特征亲验 + getAnchorRect 零残留）→ `dsh plugin --profile desktop add`（0.1.0-beta.16→beta.17，610ms）→ **cmp 三态合一**（源码 lib == tarball == 安装副本，client.js/index.js 逐字节）→ 装运特征亲验（安装副本 anchorPoint×2/getAnchorRect×0）→ profile patch 行与用户配置完好 → 应用重启存活（GUI+desktop-host 进程稳定）。冒烟三场景移交用户（session-07 复验清单）。

---
## 2026-10-12 — Session 06.2 R21 计划轮（beta.15 → beta.16 [浮层内容自适应宽+实测定位 / 间歇变暗定性 / 备注上限]；plan-021 独立二次审核）

**新增**
- R21-T66 浮层宽度回内容自适应（`width:max-content` + `min:120` + `max:260`），两浮层迁移 **BarDropPanel 两段实测定位**（估计先渲染→useLayoutEffect 实测重钳制+级联按实测宽翻转→settle-guard 置显；happy-dom 回退估计）——R20 定宽的「行尾大段空白」与 R17/R19 的漂移问题同时收敛；`clampFlyoutRectSized` 共用拆出
- R21-T67 备注输入 maxLength 10（文件夹/行显示已有 10 上限；悬停仍全量）

**诚实标注（定性+遗留）**
- 间歇变暗定性：**非 guest 泄漏**（独立审核证实子 iframe/拼写/媒体均走同一 context-menu 事件，抑制全覆盖）；来源=宿主主进程原生菜单（右键地址栏等 host 可编辑/选中文本）——macOS Tahoe 原生菜单系统调暗，全应用输入框一致行为。插件可抑制但会失去右键粘贴，**不拦截**；如需「右键地址栏不变暗且保留粘贴」列宿主层需求
- 复验 2 项移交（浮层宽度贴合内容无大段空白；页面内右键不变暗而地址栏右键变暗=宿主一致行为）

**治理**
- 计划轮：三截图像素取证 → plan-021 → 独立二次审核（3 必改：措辞勘正/收敛纪律/三属性钉）→ 红绿 → 388/388 六门；beta.16 装版 cmp 一致 + 标记亲验

---
## 2026-10-12 — Session 06.2 R20 hotfix（beta.14 → beta.15 [右缘级联漂移：估计几何=实际几何]）

**清偿**
- R20-T65 右缘级联漂移根因修复：`.bp-barDrop` 实宽内容驱动（180-260）vs 定位数学固定 260——右缘钳制留 ~80px 空隙、左翻误判、翻转落点左偏（=漂移）；行高估计 30 vs 实际 34。改**定宽 border-box 260px** + **34px 行高**：估计即布局，钳制/翻转精确贴合（浮层 W-268、翻转级联距文件夹行 4px）；styles.spec 钉死定宽防回归

**治理**
- hotfix（R7 先例）：录屏逐帧取证 + 几何推导闭环 → spec 钉死红绿 → 385/385 六门；beta.15 装版 cmp 一致 + 标记亲验

**诚实标注（遗留项）**
- 复验 1 项移交（窗口右侧级联紧贴文件夹行、无漂移；左侧行为不变）

---
## 2026-10-12 — Session 06.2 R19 计划轮（beta.13 → beta.14 [两书签入口呈现一致化]；plan-020 独立二次审核）

**新增**
- R19-T64-1 悬停首行=目录路径：bookmarkPathOf（bookmarks.ts）祖先链 → bookmarkHoverLabel(node, path)——文件夹内书签在栏下拉与右键浮层悬停首行显示如「AI-HF」（嵌套「AI-HF / Work」）；根级书签悬停不变
- R19-T64-2 右键书签浮层镜像书签栏根级结构：书签=短标签行、文件夹=IconFolder 行（aria-haspopup/expanded）点击级联打开同一文件夹下拉——右侧不足 260px 自动左翻；选中关闭两级；再右键退役全部浮层（顺带修复既有栏下拉残留）；空根 __none

**治理**
- 计划轮：审核定位（拍平 vs 树呈现根因）→ plan-020 → 独立二次审核（2 必改：级联左翻/再右键清态；6 建议吸收）→ TDD 红绿 → 384/384 六门；beta.14 装版 cmp 三态合一 + 标记亲验 + 冒烟

**诚实标注（遗留项）**
- 复验 1 项移交（两入口一致：右键→书签=文件夹行级联+悬停首行目录路径，与地址栏下方同构）

---
## 2026-10-12 — Session 06.2 R18 计划轮（beta.12 → beta.13 [设置偏好 apply 期播种]；plan-019 独立二次审核）

**清偿**
- R18-T63 书签栏「很久才显示」根因修复（实现缺陷非 DSH 机制）：onForm 从 settings.section 的惰性 inject() 提前到 configForms 注入回调（apply 期）——bookmarkDisplay/translateEnabled/翻译 provider·model·key/自定义尺寸四项偏好不再等用户本会话首次打开「设置→浏览器增强」才生效；书签栏随启动配置回合（毫秒-秒级）就位
- 审核勘正（如实）：section inject() 结果有 StoredEntry 缓存，重开设置页本就不重跑 onForm；T63 收益=onForm 生命周期收敛至 apply 期一次（罕见 whileServed 翻转/epoch 重建窗口仍会重订，行为与旧版一致）；pending 期 watcher 首次 ready 多一次幂等 refresh

**治理**
- 计划轮：根因链证据（宿主 SettingsRoot :99 + configForms.get 语义亲查）→ plan-019 → 独立二次审核（3 项口径必改全吸收）→ stash 红绿 → 381/381 六门；beta.13 装版 cmp 三态合一 + 标记亲验 + 冒烟

**诚实标注（遗留项）**
- 复验 1 项移交（启动后直接开浏览器窗口即见书签栏/翻译图标门控即刻正确，无需先访问设置页）

---
## 2026-10-12 — Session 06.2 R17 计划轮（beta.11 → beta.12 [guest 原生右键菜单抑制 / 书签子菜单改 clamped 自绘浮层]；plan-018 独立二次审核）

**新增**
- R17-T61 右键变暗根因修复：webview `context-menu` 监听补 `preventDefault()`——guest 的 Chromium 原生菜单（macOS Tahoe 系统级菜单后方调暗的触发源，录屏像素取证整窗×0.31）不再弹出，自定义菜单成为唯一右键菜单；E-7 坐标转发不变
- R17-T62 右键→书签弃用官方 submenu（不翻边沿、无逐行悬停、URL 单行超长）：点「书签」开与书签栏同款的自绘 **clamped 浮层**——短标签行（folder 后代行同补）+ 逐行多行悬停（备注/标题/URL）+ `clampFlyoutRect` 双浮层共用（边沿不再裁切）+ max-height/overflow + scrim/再右键双向互斥关闭；删 bm_ 死分支

**诚实标注（遗留项）**
- 原生菜单能力随抑制消失：右键复制/粘贴/检查（⌘C/⌘V/⌘A 键盘等价仍在）、图片另存（⌘S 整页不等价）、拼写检查建议、Chromium 内置翻译；Cmd+click 新窗口开链接不受影响。🟢 观察项：可为自定义菜单补「复制/粘贴」项
- 复验 2 项移交（右键无变暗且仅一个菜单；书签浮层边沿完整、短标签+多行悬停、点击导航）

**治理**
- 计划轮：录屏逐帧像素取证 → plan-018 → 独立二次审核（NEEDS REVISION 4 必改+4 建议全吸收）→ T61/T62 红绿 → 379/379 六门；beta.12 装版 cmp 三态合一 + 特征亲验 + 冒烟

---
## 2026-10-12 — Session 06.2 R16 计划轮（beta.10 → beta.11 [翻译入口随开关显隐 / 网页语言完整移除]；plan-017 独立二次审核）

**新增**
- R16-T59 翻译入口门控：`启用网页翻译`关闭 → 工具栏翻译图标与右键菜单「翻译为 X」同步消失（apply-scope store translateEnabledStore，bookmarkDisplay 先例）；done 态保留「还原原文」入口（关闭中途的译文仍有出口）

**清偿 / 移除（破坏性，如实标注）**
- R16-T60 `网页语言`功能完整移除：该偏好仅 JS 层覆盖 navigator.languages，google.com/cloudflare.com 等服务端按 IP+Accept-Language 定语言的站点结构性无效；插件侧无完整实现途径（Electron 44：acceptLanguages 仅 Session.setUserAgent；webview 标签无此参、getWebContents 已移除；宿主 bridge 仅 acquire/release/onOpenRequested——上游 R-U3）。删除 Config 键、注入链、设置行与文案；**已持久化的 web.language 旧值惰性残留**（schemastery 非 strict 保留未知键；无读方、无行为影响；若未来重引入同名字段需先清理）

**治理**
- 计划轮：审核确认（Electron 44 typings 亲查）→ plan-017 → 独立 Agent 二次审核（NEEDS REVISION 3 必改+3 建议全吸收）→ T59/T60 逐项红绿 → 374/374 六门；beta.11 装版 cmp 三态合一 + 特征亲验 + 冒烟

**诚实标注（遗留项）**
- 复验 2 项移交（关闭开关后图标/菜单项消失且 done 态还原入口在；设置页无网页语言行）

---
## 2026-10-12 — Session 06.2 hotfix R15（beta.9 → beta.10 [悬停按字段分行]）

**新增**
- R15-1 悬停分行：`bookmarkHoverLabel` 与管理器标题悬停改 `[备注〔如有〕/完整标题/完整 URL].join('\n')`——官方气泡 `white-space:pre-line` 原样分行、`overflow-wrap:break-word` 折超长 URL（半视口上限内）

**清偿**
- 修正 R14 误判：单行 ` · ` 拼接致悬停一行约占视口 60-70% 宽（用户截图拦截）；官方原语本已支持按行渲染

**治理**
- hotfix 轮（TDD：spec 先改 3 分行期望→红→实现→绿）：374/374 六门；beta.10 装版 cmp 三态合一 + 2×join("\n")/3×delayMs:150 特征亲验 + 冒烟（真实 dsh-client-store 注入）

**诚实标注（遗留项）**
- 复验 1 项移交（三处悬停分行观感：备注/标题/URL 各一行，超长 URL 自动折行）

---
## 2026-10-12 — Session 06.2 hotfix R14（beta.8 → beta.9 [即时悬停 Tooltip / 栏项放宽 / 管理器精修]）

**新增**
- R14-1 悬停即时化：原生 `title`（浏览器默认 ~1s 延迟、无样式）全面换官方 **Tooltip 原语 delayMs:150**——栏书签钮（bottom）/栏文件夹下拉行（right）/管理器标题（top）三处；悬停内容改**单行**「备注〔如有〕 · 完整标题 · 完整 URL」（三行 join 对长 URL 折行）
- R14-2 栏项盒子放宽：.bp-bookmarkBarItem padding 3px 10px / min-width 32px / max-width 180px；下拉行 padding 7px 12px / min-height 30px
- R14-3 管理器精修：行分隔 .5px var(--dsh-alias-border-l3) / 24px 方形工具钮 / 34px 行高 / 8px 列距 / body 400px / 备注输入 110px

**清偿**
- 修复本轮引入的下拉渲染 bug：禁用占位行（`__empty:*`/`__none`）节点查找 undefined 命中空 `<span/>` 回退——丢 menuitem role、2 spec 红；按钮恒渲染、Tooltip 仅有节点时包裹

**治理**
- hotfix 轮：374/374 六门；beta.9 装版 cmp 三态合一 + 3×delayMs:150 特征亲验 + 冒烟（真实 dsh-client-store 注入）

**诚实标注（遗留项）**
- 复验 3 项移交（悬停灵敏度三处；栏项外观；管理器精修观感）

---
## 2026-10-12 — Session 06.2 hotfix R13（beta.7 → beta.8 [单段标签+悬停三行 / 管理器备注前置]）

**新增**
- R13-1 下拉/栏条目**单段标签**（R12 双段式「备注… · 标题…」废止）：有备注显备注 ≤10 字+省略号，否则标题；悬停**三行**=备注〔如有〕/完整标题/完整 URL
- R13-2 管理器行**备注前置**：备注输入领行，截断标题随后（悬停=标题+URL 两行）——替代标题/备注并排双框观感

**治理**
- hotfix 轮：374/374 六门；beta.8 装版 cmp 三态合一+特征亲验

**诚实标注（遗留项）**
- 复验 2 项移交（单段标签+悬停三行；管理器备注前置观感）

---
## 2026-10-12 — Session 06.2 hotfix R12（beta.6 → beta.7 [书签短标签规则 / 管理器去横向滚动+字号对齐]）

**新增**
- R12-1 统一书签短标签：**备注优先**（无备注用标题）≤10 字+省略号；悬停=备注+完整 URL——书签栏项/文件夹按钮/文件夹下拉全部同规则；栏文件夹下拉换**自绘 in-pane 面板**（原「标题 — 完整 URL」单行超长且官方 Menu 不支持逐项悬停）
- R12-2 管理器修复横向滚动：body 改 width:min(420px,100%)+min-width 0；标题+URL 并排收成**单个 10 字截断标题（悬停完整 URL）**（用户建议）；标题 14px/行 36px——与右键菜单 13px 紧凑节奏对齐；spec 含 scrollWidth<=clientWidth 断言

**治理**
- hotfix 轮：截图分析+代码审核定位根因 → 374/374 六门；beta.7 装版 cmp 三态合一+四特征逐项亲验

**诚实标注（遗留项）**
- 复验 2 项移交（下拉/栏短标签+悬停；管理器无横向滚动+观感统一）

---
## 2026-10-11 — Session 06.2 hotfix R11（beta.5 → beta.6 [管理器收窄+输入上限 / 栏短标签+悬停 / 星标弹窗 scrim]）

**新增**
- R11-1 管理器精简：面板 460–520px（原 560–640）；文件夹重命名输入 96px 且 maxLength 10（5 字默认名不再浮在大框里）
- R11-2 书签栏收藏项 ≤5 字短标签（Chrome 书签栏节奏）；悬停提示=备注在前+完整 URL
- R11-3 星标右键弹窗修复（bugg）：选择器未挂 scrim——页面点击（guest 指针事件永不到 host DOM）永不关闭；scrim 覆盖后点页面任意处即关

**治理**
- hotfix 轮：根因（③=选择器缺 scrim，E-4 边界）→ 373/373 六门；beta.6 装版 cmp 三态合一+四特征逐项亲验

**诚实标注（遗留项）**
- 复验 3 项移交（管理器尺寸/栏短标签悬停/星标弹窗关闭）

---
## 2026-10-11 — Session 06.2 hotfix R10（beta.4 → beta.5 [星标右键选夹 / 书签栏文件夹子树修复 / 管理器精修]）

**新增**
- R10-2 星标**右键**收藏到指定文件夹：未收藏=收藏到顶层+全路径文件夹列表（收藏到 Work / AI-HF）；已收藏=移除收藏+移到顶层+移到文件夹；左键仍快捷存顶层
- R10-3 书签栏文件夹下拉修复（bugg）：旧实现按标题前缀过滤——空文件夹弹空白窗、二级目录不显；改**真实子树遍历**：直属书签 title—url、子文件夹后代带自身路径前缀（AI-HF / Deep — url）、空子文件夹保留禁用行、全空夹显「暂无书签」
- R10-1 管理器 DSH 风格精修：40px hover 高亮行（替硬分隔线）、15px·500 标题+行数、URL/备注列加宽、28px 图标工具、底栏 ＋…清除全部 左右分布、20px 每级缩进

**治理**
- hotfix 轮：根因定位（③=标题前缀过滤）→ 370/370 六门；beta.5 装版 cmp 三态合一+五特征亲验

**诚实标注（遗留项）**
- 复验 3 项移交（右键选夹/栏文件夹二级显示/管理器观感）

---
## 2026-10-11 — Session 06.2 hotfix R9（beta.3 → beta.4 [星标点击/管理器面板化+图标化/书签栏文件夹/菜单避让/保存提示/更名]）

**新增**
- R9-1 星标点击修复（bugg）：点击星标不再切换成 Go——槽位仅在输入框聚焦时开 Go，焦点移入星标即回星标（此前点击在按压中途换槽、click 落在 Go 上变成提交地址）
- R9-3 书签管理器 in-pane 化：在**浏览器面板内居中**（非整窗）；新建文件夹/删除改 **+ / −** 图标（aria-label 承载文字）；标题行 × 关闭；右键菜单锚点在面板右半时向内展开（子菜单不再溢出）；**书签栏渲染文件夹下拉**（IconFolder 按钮→Menu 列拍平行→点击导航；此前文件夹整层不显示）
- R9-4 用户偏好两行（网页语言/书签显示）接入行内「已保存」（与翻译行一致）
- R9-5 选项更名「地址栏下方」+自适应收窄
- R9-6 cookies 根因分析（文档交付）：**DSH 桌面端自身设计选择**（browser-guests 分区无 persist: 前缀=内存会话；同应用平台账号视图用 persist: 落盘证明 Electron 支持持久分区）——非硬件/Chrome 限制；多用户管理需上游 R-U1 或 fork（分析含最小 fork 路径与数据管理风险）

**治理**
- hotfix 轮（R7/R8 先例）：根因定位→spec 钉死→367/367 六门；装版 cmp 三态合一

**诚实标注（遗留项）**
- 复验 4 项移交；右键子菜单空文件夹不可见（官方 Menu 单层限制，装书签后以路径行可见）；R9-6 等用户决策（上游 or fork）

---
## 2026-10-11 — Session 06.1 UX 第三轮（beta.2 → beta.3 [图标交替/书签树+管理器/语言时机/设置折叠]）

**新增**
- T54 地址栏图标交替：**单槽**——聚焦（编辑）显 Go、失焦（加载/已加载）显星标（含填充金态）；box 级焦点守卫保住 Win/Linux 的 Go 点击；药丸避让
- T55 语言注入提前至**导航 commit**（客户端检测脚本更早读到）；hint 如实改写——**Google 等服务端定语言站点随 IP，需宿主 Accept-Language（上游 R-U3），非保存 bug**
- T56 书签树 v2：多级目录/备注/级联删/环守卫移动；v1 平铺幂等迁移（v2 直写不依赖首次操作）；右键子菜单拍平为「目录 / 标题 — url」路径行（Menu 原语仅一层）
- T57 书签管理器：右键「书签管理」官方 Modal——新建文件夹（行内/底栏）/重命名/备注（暂存 blur 提交）/移动到文件夹/删除/清除全部；**书签显示二选一**（右键菜单树 | 地址栏下方书签栏）即时切换
- T58 设置折叠双卡（网页搜索同款）：**翻译** / **用户偏好**（语言+书签显示+尺寸+数据与隐私）——整行头部折叠+chevron、默认收起；配置对象 select 移入卡内首行；右键清除项更名「清除本页站点数据」；数据与隐私 ⓘ 如实说明（内存分区重启即清/上游 R-U1 R-U2）

**治理**
- plan-016 审核必改 8 吸收；阶段 4 NEEDS REVISION 六项闭环：F1 Go 不可见（旧 reveal 删除留 hidden 残株——spec 升级断言 computed visibility）/F2 迁移强制写失效（no-op action 过 produce 同引用被跳过——init 内直写+双格式 rehydrate）/F3 显示偏好无初播/F4 清除全部回归/F5 递归 sanitize/F6 时机钉 spec

**诚实标注（遗留项）**
- 复验 5 项移交；语言对服务端定语言站点不改变（上游边界已档）；🟢 观察 3 条见 session-06.1

---
## 2026-10-10 — Session 06-pre 扩展轮（beta.1 → beta.2 [焦点释放/收藏夹/语言与 UA/站点清除/隔离 Agent 档]）

**新增**
- T49 地址栏焦点释放（用户点名的优先 bug）：回车提交后光标与全选高亮立即释放（T20 挂起重试经 ref seam 中和；空白 tab 初聚焦不变）；带参建 tab 同享释放
- **归档锚点 v0.1.0-beta.1**：扩展前稳定候选（tag+tgz+装版三重回滚物；回滚命令见 plan-015 回填）
- T50 收藏夹（Min 扁平模型）：**全局**存储（root-scope localStorage 跨会话/重启）；地址栏内末尾**常驻星标**（Lucide star 描边/填充双态，点击收藏/取消）；右键「书签」子菜单（title — url 导航 + danger 清除全部）
- T51 网页语言 + UA 净化：默认 UA **无条件剥除 Electron token**（Google 登录兼容社区路径——Gmail 登录「大概率可用」；不跨重启属内存分区〔上游 R-U1〕）；设置「网页偏好→网页语言」→ 页面 navigator.languages 注入（JS 检测层；http 头/地区属上游 R-U3；同 URL reload 重注入）
- T52 站点数据清除：右键「清除站点数据」——当前站点 localStorage/IndexedDB/CacheStorage/SW/非 httpOnly cookie 一次清除 + 自动刷新（HTTP 缓存与 httpOnly〔Google 登录 cookie〕不可达——上游 R-U2）
- T53 隔离 Agent 档：右键「新建隔离标签页（Agent 无痕）」——`agent:` 前缀 workspace key = 宿主独立内存分区（与日常 cookies/存储/账号**结构性互不可见**；automation/验证专用）；标题 ⓐ 角标；重启保留
- 上游需求单 `docs/upstream-bridge-requests.md`：R-U1 持久分区/R-U2 clearGuestData/R-U3 Accept-Language/R-U4 guest focus（宿主 file:line 锚点）

**治理**
- plan-015 审核必改 5 吸收；阶段 4 NEEDS REVISION **E1 阻断闭环**（T53 四处接线断裂——「类型存在 ≠ 运行时接通」，组合面无端到端 spec 的经典盲区；端到端用例补齐）+ E2 同 URL reload 丢注入/E3 UA spec 空转（否定断言须先证输入含 X）/E4/E5

**诚实标注（遗留项）**
- 复验 5 项移交（焦点/星标收藏/语言与登录/清除/隔离档）；上游 4 项待 DSH 反馈；🟢 观察 4 条见 session-06pre

---
## 2026-10-10 — 归档锚点 0.1.0-beta.1（扩展轮前稳定候选 + T49 焦点修复）

**新增**
- T49 地址栏焦点释放（用户点名的体验缺陷）：输入网址回车后光标与全选高亮立即释放（此前被 T20 空白 tab 焦点恢复的挂起重试反复抢回，需点页面才解）；尽力把焦点移交网页（桌面键盘路由本就不依赖 DOM 焦点）；空白 tab 初聚焦行为不变

**治理**
- **回滚锚点**：git tag `v0.1.0-beta.1` + 仓库根 tgz + 装版桌面 profile（cmp 三态合一）；plan-015 五项新功能（收藏夹/语言偏好与 UA 净化/站点数据清除/Agent 隔离档）在此锚点之上推进，不稳时可经 tag/tgz 一键回滚（操作步骤见 plan-015 回填节）

---
## 2026-10-10 — Session 05.7 尺寸下拉「默认」收起项（alpha.25 → alpha.26）

**新增**
- T48 尺寸下拉三选项：**默认 / Mobile / Pad**——默认为初始选中且**不展开任何宽高行**（翻译服务条件区同构：auto 零渲染）；选 Mobile/Pad 才展开对应行；编辑中切回「默认」未提交草稿自动落盘并收起；「默认」为纯 UI 收起态（重开设置页回复收起；数据字段与默认值零变化——与翻译服务「自动」（持久化数据值）的分界已在文档注明）
- 解析器加宽三元（审核点名：类型加宽后旧二元解析编译期不可见——选「默认」会被静默映射回 mobile 回弹）

**治理**
- plan-014 阶段 2 一轮 APPROVED（should-fix 吸收：解析器重写入清单 + 行号勘正 + 术语裁定 默认≠自动）；CJK 门禁再抓注释中文

**诚实标注（遗留项）**
- 复验 1 项移交（默认收起/选档展开/切回落盘）；🟢 观察：collapse 后行内提示无宿主行（同现状）

---
## 2026-10-10 — Session 05.6 尺寸配置行精简（alpha.24 → alpha.25 [下拉挂组标题行 + 输入框协调]）

**新增**
- T47a 下拉直挂「网页尺寸」组标题行（用户提议、审核认同官方 标题|控件 布局同构）：删除独立「配置对象」行——三级层级降为两级；h2 行 flex 双轴居中（审核必改：漏 align-items:center 会留 ~4px 光学错位）+ 作用域规则右挂下拉；select 无障碍名复用组标题
- T47b 输入框协调：宽/高输入 72→56px（4 位官方 14px 字 ≈34px + padding 余量舒适；不加 maxlength——官方零先例、超范围走既有 refuse→失败提示→回滚）；`.bp-settingNumber input{text-align:center}` 四向居中（垂直居中原语自带）；与下拉同高 32px 对齐

**治理**
- 审核先行（用户「优先审核确认」）：官方 Input.module.css 实测定尺寸；阶段 2 必改 1（flex 对齐轴）吸收；既有四契约（对象切换/原子提交/卸载兜/11 字段 reset）经重挂全部保持

**诚实标注（遗留项）**
- 复验 1 项移交（组标题行下拉/输入框窄幅居中/整体对齐观感）

---
## 2026-10-10 — Session 05.5 hotfix R8（alpha.23 → alpha.24 [三态图标设备语义族重选，用户截图/录屏取证驱动]）

**新增**
- R8 三态图标重选：取证（截图=响应式设备图标、录屏帧=细描边显示器）后弃「凑」方案（全屏角/紧凑/分栏），改 **Lucide 设备三件套**——默认=显示器（桌面原页）、Mobile=手机、Pad=平板；同一设计体系、一模式一设备；14px 渲染对齐邻居、24 网格线宽补偿至官方 1px 视觉权重；ISC 许可注明；断言打在真实本地 SVG 上（不经 mock）

**治理**
- 录屏取证方法升级：ffmpeg 抽帧 + 视觉模型逐帧分析（上轮视频 Read 失败误判「无法解析」）；官方图库 artwork 规格（16 网格/1px/square caps）作为选型基准先钉后选

---
## 2026-10-10 — Session 05.5 尺寸 UX 第二轮（alpha.22 → alpha.23 [单击循环+三态图标 / 设置分组+下拉式尺寸]）

**新增**
- T44 单击循环切换：工具栏尺寸按钮**单击即循环**（默认→Mobile→Pad→默认，与 ⌘⌥M 同一共享 seam）；**图标即状态**三态——free=全屏角标/Mobile=紧凑/Pad=双竖分栏（CompareSplit；PanelLeft 因撞官方侧栏收起图标弃用记录在案）；角标移除；悬停提示当前+下一模式与有效键位；aria-label 同步动态
- T45 设置分组：设置页重排为**「翻译」「网页尺寸」两组**（官方 ModelsSection 分节先例，零新增 token）；尺寸改**「配置对象」下拉**（Mobile/Pad）**展开对应宽×高行**（翻译服务条件区同构）——切换对象自动落盘未提交草稿（条件分支而非复用行：复用会跨对象泄漏草稿）
- T46 输入协调：数字输入采官方 SettingsValueField 先例（text+inputMode 数字键盘语义、无原生步进器）+72px 窄幅（匹配 4 位上限）

**治理**
- plan-012 审核必改 5 吸收（scrim 范围化/nextViewportMode 共享 seam/locale 键枚举/mock 标记/spec 破坏面）；阶段 4 PASS-WITH-SHOULD-FIX 四项闭环（含 CJK 门禁抓注释中文）；实现期自抓两缺陷（StagedSizeRow 卸载陈旧闭包——StagedKeyInput 教训显式搬运；mock 缺真实 wrap 形态——E-8 元类）

**诚实标注（遗留项）**
- 复验 2 项移交（单击循环三态图标观感〔pad 图标可反馈换选〕/分组与下拉式尺寸/输入协调）；对象选择为展开态不持久化；🟢 观察 3 条见 session-05.5；05 未竟三件证据项仍待采集

---
## 2026-10-10 — Session 05 P4 尺寸模式（alpha.21 → alpha.22 [设备模式/UA/自定义尺寸/⌘⌥M]）

**新增**
- T40 模式引擎：每 tab free/mobile/pad——UA 三注入点（createElement useragent 预设〔持久模式重启不泄漏桌面 UA〕/立即 setUserAgent/仅空闲 reload——在飞导航不劫持且挂起新文档已带新 UA）；free 恢复 = override-free 懒捕获默认（仅从无预设且未被 setMode 触碰的 guest 一次性捕获；creation→dom-ready 窗口竞态已 per-guest touched 防护〔阶段 4 probe 实证修复〕）；模式直达不经地址命令（不丢地址草稿）；防篡改种子+重启挂载应用
- T41 切换 UI：地址栏与翻译图标之间（用户钉定位置）下拉三选+当前高亮；点页面空白经 scrim 关闭（E-4 机制复用）；模式角标 移/板；设备框=定宽+pane 上限+居中+border-l3/radius-md
- T42 尺寸设置：Mobile/Pad 宽×高自定义（默认 T40a 调研值 390×844/820×1180，各两独立出处；per-axis 范围校验）；行内暂存 blur 原子对提交 + R7 已保存提示；**即时生效**（watcher 真变化才刷→全 tab 扇出重读；阶段 4 修复 resolver 按值冻结——R6b 值捕获同型第三发）；reset 扩至 11 字段
- T43 ⌘⌥M 严格焦点循环三档 + 键位发布（tooltip 随改键更新）；每 tab 模式持久化（重启保留）
- T40a 证据：docs/evidence/T40a-device-sizes.md（iPhone 12-15 / iPad Pro·Air 11"，双档各两独立出处）

**治理**
- 阶段 0 gate ENTRY-APPROVED（🟢 入态）；plan-011 审核必改 6 吸收（含「T41 无需 scrim」与 E-4 记录矛盾的纠正、free 恢复源重设计）；阶段 4 NEEDS REVISION 一轮闭环（BL-1/SF-2/3/4）；声称与树核对再抓两处言过其实

**诚实标注（遗留项）**
- 用户复验 5 项移交；**三件装版期证据随复验采集**（UA 检测截图〔T40〕/同 workspace 双 tab 双模式 partition 实测〔L-3 销账〕/位置对照截图〔T41〕）——桌面 webview 不可脚本化截图的工具面限制如实记录；UA 切换=一次刷新（与还原同体验）；设备框为视觉约束（无触摸/dpr 模拟）；🟢 观察 3 条见 session-05

---
## 2026-10-10 — Session 04.9 还原即自动刷新 + 稳定性盲区审计（alpha.20 → alpha.21 [用户 2 项反馈]）

**新增**
- T54 还原=自动刷新一次（用户建议采纳）：SPA 站点 DOM 重建后注入脚本节点缓存脱离文档，in-page restore 计数照常但可见译文还原不到——还原改为同步收敛 + 页面 reload（天然还原全部原文）；导航已在飞时不刷新（挂起的新文档就是还原，防劫持用户点击）；刷新中立即再开翻译是模式切换一等路径——flag 先收敛，加载完成自动起跑；还原直调 reload 不经地址命令（地址栏半输草稿不丢）；engine.restore/migrate 与页面脚本四成员及三个 write-only registries 三层死码清理（净 −171 行）
- T55 独立对抗审核（用户点名）成果：验收三线 CERTIFIED（刷新稳定重译/停止不复活/多窗口互不干扰）；**BLOCKER 修复**——真实网关把 abort 解析为 cancelled outcome 而非 rejection，engine 仅在 catch 附 applied → 生产中「取消即还原」从未生效（审核探针实证半译页面）；现在 cancelled-outcome 形状同样附 applied，并以真实 abort 契约（resolve-on-abort）补 spec（E-8/9/11 假件元类第四发）
- 守卫增强：hash-only 站内边沿不再整页重译（防浪费+双语重复 span）；加载失败页不再自动翻译（下次成功导航自然重译）

**治理**
- plan-010 阶段 2 审核必改 4 全吸收（loading 门/死码扩展/loading 门 for toggle-ON/直调不 bump revision）；T55 四探针实证（用后即删套件复验）

**诚实标注（遗留项）**
- 用户复验 2 项移交（还原=自动刷新观感 + 三线抽查）；hash 变化后新 SPA 视图不自动翻译（有意取舍，手动可译）；🟢 观察 5 条见 session-04.9

---
## 2026-10-09 — Session 04.8 翻译状态稳定性（alpha.19 → alpha.20 [刷新/多窗口状态保持 + toggle 还原，用户报障驱动]）

**新增**
- T49 导航真正取消在飞翻译 run：原 invalidate 的 abort 是死代码（running 期间 translateUrl 恒 undefined 守卫先返回）——孤儿 run 打在被销毁文档上以错误 settle 后无人再触发，即「刷新后已翻译状态时有时无」的时序彩票；现导航边沿无条件取消 + settle 按来源分流：导航中断 → 新文档就绪后立即补一次自动重译（错过 load 边沿也能恢复）；非导航错误绝不补触发（防无限重译循环）
- T50 手动取消即还原：翻译中按 ⌘⌥T 取消时，已上屏的译文立即还原原文（引擎上报已应用段数，applied>0 走 restore）——下一次点击是干净的「翻译」而非「继续半译」；取消同时收敛持久化 flag（**被停止的 tab 不再在任何导航后自己复活翻译**——多窗口「状态乱跳/串窗口」感知的主因）
- T51 还原失败显性化：restore 异常（SPA DOM 重建/脚本丢失/CSP）不再假装成功——角标保持已译态 + 可重试；失败态在下次导航时自动解除（审核实证的 wedged 角落已修）
- T52/T53 多 tab 隔离契约 + address 门审计断言（审计结论：跨 tab 无真实数据通路，「串窗口」为上述缺陷叠加感知；现以回归用例固化）

**治理**
- plan-009 三轮独立审核 APPROVED（首轮必改 5 含**纠正 RC-1 机制归因**：死代码逐行证明）；阶段 4 PASS-WITH-SHOULD-FIX 两项闭环（含探针实证的 errored-done 卡死角落）；阶段 5 release-ready YES（六门 310/310 + host 半逐字节比对零 wire 面变更 + 揪出一处声称未落盘的合并）

**诚实标注（遗留项）**
- 用户复验 2 项移交（刷新/多窗口稳定保持 + 取消即还原/还原失败可见）；refresh 仍为整页重译（译文缓存 backlog）；SPA 重建可能还原不全（本轮只保证不假装成功）；🟢 观察 8 条见 session-04.8

---
## 2026-10-09 — Session 04.7 hotfix R7（alpha.18 → alpha.19 [保存反馈 Toast → 行内提示，用户反馈驱动]）

**新增**
- R7 设置保存反馈行内化（websearch 范式照抄，用户点名参考）：删除居中 Toast/shell.overlay 座/TranslateSaveNotice 状态机——每次写入落定在**变更行标题后**直接出现行内提示（role=status、12px、绿「已保存」/红「保存失败」），1.5s 自动消失；单一反馈槽位最新写入独占（快速连改提示跟随最新行）；保存中**不再禁用控件**（ConfigForm mutate 队列天然保序，websearch 同款无 busy 语义）；E-9 多段 path/E-11 事件读取/key blur 提交/卸载兜提交全部保留；state-success-primary 以 dsh-websearch 生产先例入 T25 白名单（evidence 诚实注明本仓官方两源 css 未引用）

**治理**
- S 级独立审核 PASS-WITH-SHOULD-FIX 四项全落地（T25 evidence 归源勘正为 websearch 先例/中途不禁用断言移入 pending 窗口/no-op blur 零提交 pin 复活/fake timers try/finally + registration 全量无 overlay）；298/298 全绿；cmp 三态合一装版 + 特征亲验

**诚实标注（遗留项）**
- 单一槽位取舍：失败提示可能被紧随的成功提示替换（websearch 每卡片单槽同类取舍）；卸载兜提交的落定提示目标行可能已不渲染（provider 已切走）——均为范式固有，非缺陷

---
## 2026-10-09 — Session 04.7 翻译 UX 完善第二轮（alpha.17 → alpha.18 [橙色图标 token 修正 + LLM 分批管线 + 设置保存反馈]）

**新增**
- T46 翻译中图标 token 层级修正：R6 的复合选择器已胜出但选错层——`warn-tertiary` 是官方背景 tint 级 token（dark=amber-900 rgb(39,36,31) 近黑棕，与用户"反而更暗灰"症状精确吻合；light=amber-100 近白）；改 `warn-primary`（amber-500 #f59e0b，明暗主题同值，官方 StateDot/Tag 图标级先例）——原图标保留、仅着橙、双主题同色
- T47 LLM 翻译分批管线（沉浸式翻译等社区规范）：engine 对 dsh-llm 页大小 60→**10 段**（每批译文即时上屏+进度每批触发，其余供应商仍 60）；provider 侧 ≤10 段/≤2000 字符双上限切批、并发 2 保序；输出按**期望序号匹配**剥离行首编号（全角数字/markdown bold 变体；仅序号==行位才剥，数字开头的合法译文不误伤）；错位批**折分一次**→再错位转逐段无编号兜底（上限 13 次调用/10 段批，替代旧对半递归最坏 119 次）；maxTokens=clamp(1024, 批字符×3, 4096)；批级 120s 墙钟超时并入 caller signal，host 转换的 abort finish（code UNKNOWN）归 **network 上 1s/2s/4s 重试梯**（阶段 4 审核修正：原实现误归 provider-failed 且会触发错位折分）；单段 system prompt 去编号措辞
- T48 设置保存反馈（官方 session-log Toast 范式）：TranslateSaveNotice 状态机（busy/notice/sequence）接管全部写入——保存中各控件禁用，落定弹官方 Toast「设置已保存/无法保存设置」（tone success/默认），挂 shell.overlay（**面板关闭后仍可见**，注册不进 whileServed）；DeepL key 改 **blur 提交**（逐键只暂存，一次 Toast 一个已提交值），供应商切换卸载行时的 effect cleanup 兜提交未落键；host 拒绝（mutate false）与传输失败（reject）同归 failed，行值回滚由 configForms recover 承担
- E-11 存量缺陷修复（T48 实现期揪出）：真实 Input 原语原生属性透传——onChange 收 DOM ChangeEvent 非字符串，旧逐键写入把事件对象当 deeplKey 值发往 Host（mock 契约偏离掩盖）；组件改读 event.currentTarget.value，mock 改 DOM 形态同形

**清偿**
- D-6（dsh-llm 腿超时不对称 87s vs 官方 5min idle watchdog）——T47 批级 120s 墙钟超时覆盖（不再依赖官方 watchdog 兜底）

**治理**
- plan-008 独立审核两轮（NEEDS REVISION 必改 4 吸收：序号匹配剥离/超时归 network 上梯/blur 卸载丢键用例/Toast 注册 apply 级不进 whileServed → 复审 APPROVED，3841bb4）；阶段 4 独立审核 PASS-WITH-SHOULD-FIX 三项全落地（f76ec28：host 转换 abort finish 归 network 红绿重做 + 序号不匹配例改两行批非空转 + 2000 字符腿补例）；阶段 5 交叉验证 release-ready YES（六门全绿 24 文件 305/305）；error-log E-11 + dont-do 元类条目三发化

**诚实标注（遗留项）**
- 用户复验 3 项移交：①翻译中图标应显橙（warn-primary #f59e0b，明暗同色）②DSH 模型整页翻译应**渐进可见**（首批 ~1 分钟内上屏、进度持续、可取消；整页仍需 1.5-6 分钟——质量选项定位不变）③设置变更应弹保存 Toast（面板关闭后仍可见；key 输入失焦才提示）
- 技术债（阶段 5 台账 10 条全录 session-04.7 记录）：单段 >2000 字符仍过不了 host batch-invalid 门；auto 路由若未来纳入 dsh-llm 会失去 10 段渐进分页（当前 auto 池仅免费源，安全）；1 段半批失败会经逐段路径重复一次同请求；10 段批折分最坏 13 次调用（有界）；Toast 注册在 configForms scope（官方为 apply 级——面板关闭存活已 spec 钉死，差异仅生命周期挂钩服务）；卸载兜提交与 busy 守卫存在理论微窗（顺序性 spec 已钉）

---
## 2026-10-09 — Session 04.6 hotfix R6（alpha.16 → alpha.17 [翻译中图标形态 + 模型目录闭包，用户录屏复验拦截]）

**新增**
- R6a 翻译中图标改为「原图标橙色着色」：去掉旋转圆环动画/边框/图标隐藏，运行态仅将翻译图标着为 warn 橙——复合选择器 `.bp-tool.bp-toolBusy`（0,2,0 + 源序在后）压过必然同时生效的 `.bp-tool:disabled`（S 级审核 happy-dom 级联实测：运行态 #ff8800、空闲/普通禁用态不受扰动）
- R6b 模型目录陈旧闭包修复：设置注册此前在 remote.session 注入触发前同步调用，捕获空壳 loader（注入后重赋值不传播）——改传委托包装 `() => loadModelOptions()`；新增全链 spec（apply→注入晚于 apply→configForms→whileServed→section.inject→loadModels 拉平选项，先红复现空壳症状）

**治理**
- S 级三问独立审核两轮：首轮 NEEDS REVISION（R6a 特异度压制——审核以真实 cssText 级联探针坐实 color-only 在 disabled 下必灰）→ 复合选择器修正 → 复审 APPROVED（含 stash 法红绿复核与级联探针复测）；error-log E-10 四段式（预防：禁用态着色须特异度算术；惰性注入变量禁值传递）

---
## 2026-10-09 — 用户 7 项反馈闭环（Session 04.6，alpha.16 [状态同步缺陷+模型通道缺陷+五项 UX 对齐]）

**新增**
- T39 刷新状态同步：导航开始（loading false→true 边沿）即失效翻译新鲜度（丢 translateUrl/中止在飞 run/角标归位），加载完成后自动重译——同 URL 刷新/重定向不再残留「已译」角标；in-page 导航同失效（T33 语义一致化）。计划审核必改吸收：maybeAutoRetranslate 增 loading 门（阻止旧文档过早触发→run 写回 translateUrl→缺陷复活的第二路径）
- T40 翻译中图标：橙色环 spinner（bp-toolBusy，border-l2 轨道+warn 弧+1s 旋转）；悬停仅「翻译中…」不再显示快捷键提示
- T41 模型选择通道修复：remote.session 是独立服务键——注入改 ['remote','remote.session']（官方 ui-settings-models 同构）；alpha.14/15 的 C-1 只修了响应信封，调用通道从未打通
- T42 供应商条件配置区：DeepL key 行仅选 DeepL 时渲染、模型行仅选 DSH 模型时渲染（websearch dns-card 先例）
- T43 行内 ⓘ 悬停提示：五标题挂 ⓘ（问号圆图标+Tooltip），独立描述行删除（About/Reset 保留常驻）
- T44 官方样式对齐：select 重写为官方形态（appearance:none+12px 细箭头 chevron+border-l4+radius-md+max-width 240+focus 态）；「双语/全文」双按钮 → 官方 SegmentedControl（2px 间隙轨道）
- T45 下拉宽度收缩：供应商短标签（自动/Google/Bing·Edge/DeepL/DSH 模型）+title 悬停全文；模型/目标语言 option 同带 title

**治理**
- plan-007 独立审核两轮（NEEDS REVISION 必改 1：T39 复活路径——单步 fake 测不出的时序缺陷，两步模拟器钉死 → 复审 APPROVED）；阶段 4 两轮（首轮 NEEDS FIX：R1 复审留痕缺失 M-1 + S-1 规则重复 → 补记/去重 → COMPLETE，基线 23 文件 276/276）；阶段 5 COMPLETE（安全/契约 4/4、cmp 三态合一、六装运特征 grep 亲验）

**诚实标注（遗留项）**
- 用户复验 7 项移交：刷新同步/翻译中图标/模型下拉真实可用（通道首验）/条件区/ⓘ 悬停/样式观感/短标签悬停
- 观察（非阻塞）：loadModels reject→空目录降级路径无 spec（兜底代码在位，择机补）

---
## 2026-10-09 — P3.5 翻译增强（Session 04.5，M-P3.5 收官[用户冒烟移交] + 阶段 4/5 各两轮独立审核闭环）

**新增**
- T36 google 批量化提速：translate_a/single 逐段（60 段=60 请求×并发5）→ translate_a/t 多 q 批量（≤25 段/批 + 编码后 URL 7000 字符预算〔CJK ~9 倍膨胀防御〕；对齐/多段 400 对半折分至单段；单段 400=语言对拒绝）——实现期实测发现 client=gtx 返回 [译文,源语言] 对数组（调研报告的扁平数组不实），双形态兼容（dd4c113）
- T37 Edge authless 免费源：POST translatetext JSON 数组批量（≤50 段/批，实测探针先行）；auto 供应商（新默认）——惰性可达性探测（'hi'→en 2.5s、5 分钟缓存、google→edge 序）+ 运行时轮换（rate-limited/network 切下一可达源）；大陆网络 google 不可达时自动落 Edge（0e593d4）
- T38 DSH 模型 LLM 供应商（opt-in 质量选项）：host 侧 ctx.llm.stream 直调（ctx.inject(['llm']) 接线——计划审核纠错：static inject 对手动 new 无效）；编号行批 prompt/单段无编号回退；max-tokens 终态=批失败折分；LlmFailure 六码映射；设置「模型」下拉（remote.session.modelCatalog 目录，目录空禁用+提示）；诚实文案（消耗额度/不进 DSH 统计/耗时可能明显偏高）（5917280）
- 阶段 4 必改：20s 请求超时真实接线（mergeRequestSignal 三处 fetch——自 T30 起为死代码常量，连接黑洞曾可无限挂起）；LLM 单段答案整体返回不切行（折叠路径串行防御）（7bd732e）
- 阶段 5 必改：modelCatalog 消费解 RemoteResult envelope（flattenModelCatalogOptions——裸 .groups 读取恒 undefined，模型下拉曾恒空；E-8/E-9 假件遮蔽元类第三发，裸形状红例钉死回归）（410f7e5）

**行为变更（诚实标注）**
- 翻译供应商默认值 'google-free' → 'auto'（可达性感知路由）：已显式设置的用户值原样保留；未设置/新装用户进入探测+轮换模式

**治理**
- 计划期：三路调研（端点实测/社区形态/DSH 模型缝）→ 独立审核一轮 NEEDS REVISION 三必改（llm 接线/编码 URL 预算/max-tokens 终态）全吸收 → 用户计划批准（2026-10-09）
- 阶段 0 PASS 附条件（🟡×3 处置：STATUS 闭合/绿证链口径更正〔216/220 无出处不采信〕/闭包假件类化）+ dont-do 合并条目（假件镜像真实依赖形态与语义——E-8/E-9 元类）
- 阶段 4 两轮：首轮 NEEDS FIX（超时死代码/单段对齐）→ 修复复审 COMPLETE（基线 22 文件 251/251 唯一责任点亲跑 + 259/259 复核）；阶段 5 两轮：首轮 NEEDS FIX（C-1 envelope）→ 修复复审 COMPLETE（安全 4/4 契约 4/4 前瞻 3/3 安装态 4/4 cmp ×4 逐字节）
- D-6 登记（LLM 腿 87s vs 官方 5min idle watchdog 不对称）；D-8 清偿（engine 条件附带断言）

**诚实标注（遗留项）**
- 用户冒烟移交：同页计时对比（提速体感）/大陆网络 auto 行为/Edge 真实限流体感/dsh-llm 端到端（质量/耗时/额度消耗）/设置持久化重启保留 + 此前 C1-C16 与翻译链 9 项未覆盖面
- LLM 整页翻译慢于批量 google（生成速率所限）——质量选项而非提速手段；用量不进 DSH token 统计但消耗账号/密钥额度
- Edge 与 google 免费端点均无 SLA（关停先例在案）——auto 轮换缓解

**跟踪（观察期）**
- 测试基线链：251/251（阶段 4 正式基线）→ 259/259（必改复核）→ 264/264（C-1 修复后，23 文件）；typecheck/lint/build/gate exit 0 全程
- backlog 候选：视口优先渐进翻译、翻译缓存去重（P5 窗口评估）

---
## 2026-10-09 — Session 04 hotfix R5（alpha.12 → alpha.13 [设置写入不落盘修复，用户复验拦截]）

**新增**
- R5 设置写入修复：嵌套字段改 form.mutate 多段 path（form.set 的 field 是顶层单段语义——点号字符串 'translate.enabled' 作为字面 key 到 host 后 isVolatilePath 逐段解析失败即抛「not volatile」，写入从未发生；官方页与 websearch 正常因其配置顶层平铺）；重置改单次原子 mutate 六 unset（同 revision 栅栏，严格优于逐字段 unset）
- spec 新增 R5 契约例：所有控件写 op 的 path 多段化 + 对照镜像版 host isVolatilePath 逐 op 验证（点号单段形状永久红）；六个旧断言随写机制演进更新

**治理**
- S 级三问独立审核 APPROVED（stash 法证红复核 9 红→复原 14 绿；官方契约 a-d 逐点核验：set 单段语义/isVolatilePath 逐段解析/applyPathOp 嵌套递归/mutate 原子栅栏）；error-log E-9 四段式（预防：嵌套字段必须 mutate 多段 + 假件须镜像 host 解析语义 + 写入验收须见落盘证据）；环境观察登记：dsh-settings 未安装致 SettingsPathOpView 类型退化 any

---
## 2026-10-09 — Session 04 hotfix（alpha.11 → alpha.12 [设置页空白修复，用户冒烟 C12 拦截]）

**新增**
- R4 设置页空白修复：useSyncExternalStore 改箭头闭包包裹 form.subscribe/getSnapshot（裸传原型方法引用丢失 this——官方 ConfigFormController 为原型方法，React 裸调用即 TypeError，SlotErrorBoundary 吞错渲染空 div 致静默空白；dsh-websearch 生产先例同款写法）；spec 假件类化镜像真实控制器方法形态，修复前 8 例红→12 绿

**治理**
- S 级三问独立审核 APPROVED（证红复核/先例逐字一致/全 src 裸传遗漏面扫描无第二处）；error-log E-8 四段式（预防：禁裸传方法引用 + 假件须镜像方法形态）；本缺陷自 T23 潜伏（设置页生产面从未实开验证——C8/C12 一直未覆盖，本棒用户冒烟首次拦截）

---
## 2026-10-09 — P3 翻译子系统（Session 04，M-P3 收官[用户冒烟移交] + 债务 L-8 清偿 + 阶段 4 拦截 P1 装版阻断 + D-5 当场清偿）

**新增**
- host 翻译 Remote 服务：BrowserPlusTranslateService extends TypertRemoteService（wire namespace `browserPlusTranslate`，SRC Gateway 自动发现），@Remote translate(request, signal)——六错误码分类（rate-limited/network/invalid-key/language-unsupported/batch-invalid/provider-failed）、1s/2s/4s 退避（仅 429/网络）、20s 超时、批量三上限（200 段/2000 字/16000 总）；供应商 google-free（gtx 零 key 逐段并发 5）/deepl（用户 key 整批 POST）（e7c2c21）
- client 手写 Typert descriptors（零依赖 strict codec + cancellation signal）经 ctx.remote.$mount 惰性挂载；wire 契约 spec 用与官方 Gateway 同源的 Function.toString 解析逐字钉住（e7c2c21）
- 全文注入引擎：guest 内 IIFE API（TreeWalker 六类子树跳过+空白过滤、Map 注册表稳定标记、分页游标、幂等还原）+ client 编排（60 段/批、进度、中止、防重入）+ webview executeJavaScript/insertCSS 载体通道（182884e）
- 双语引擎（X2-D1 独立验收）：span[data-bp-tr] 并列插入原文零改动、模式迁移零翻译往返（缓存重应用）、折叠样式钩子交付；guest CSS 自包含常量（382b188）
- 每 tab 翻译状态与触发链：持久化旗标（enabled+mode，旧快照容忍）、单命令 toggleTranslate 三面收敛（图标/菜单/快捷键）、did-navigate 自动重译（per-tab mode 复用）、重启恢复、禁用设置 no-op（373844c）
- 翻译设置四行：模式/目标语言（auto 随系统+十语种自述标签）/供应商/DeepL key（脱敏+明文风险文案）；Config 增 provider/deeplKey（volatile，2.5 随批）；即时生效（served form → 逐调用解析）（aefe525）
- 翻译 UI：工具栏三态图标+模式角标（locale 键）、右键菜单两态条目（目标语言动态注入）、translate.toggle 严格焦点接线（与 nav 共享 helper；X2-D6 清偿）、键位发布泛化（d15be19）

**清偿（2 笔）**
- L-8🟢 持久化 restoreTarget.url 直达 window.open 不复验 → T34 同 PR 清偿（消费点 parseBrowserAddress 复验；篡改 javascript:/凭据 → 外部钮禁用）（aefe525）
- D-5（阶段 5 新发现，当场清偿未入账）：持久化 translate.mode 裸插值进 executeJavaScript 串 → 三层修复（engine JSON.stringify 转义 + controller 枚举钳制丢弃 + page-script mode 白名单）（cf8e103）

**治理**
- 阶段 0：前序审核 PASS 附条件（🟡×4 文档对齐类全处置）；R3 正式复测合并清单 C1-C16 建立（evidence/smoke-03-hotfix.md 单一权威）+ dev-profile 评估落档（机制可行、双实例未验→可选冒烟）
- 阶段 2 两轮（必改 3：typert-protocol 依赖归属 dependencies 钉 0.2.0-rc.2 等 → APPROVED）；2.5 用户批准 2026-10-09（三点默认决策）
- **阶段 4 首轮 NEEDS FIX——P1 装版阻断**：tarball files 白名单缺 lib/translate/*.js（本地门禁全盲、装版即 MODULE_NOT_FOUND）→ 修复 d9e5383：白名单增补 + manifest 断言 + gate-bundle pack 自包含检查（npm pack 清单 vs 每个 packed host JS 相对 import；负向判别力经复审者亲验）→ 复审 COMPLETE
- 阶段 5 交叉验证 COMPLETE（安全 4/5+D-5、契约 4/4、前瞻 3/3、安装态 4/4 副本 cmp ×4 逐字节一致）；dont-do +3（五串纪律/tarball 白名单/执行者禁跑全量）

**诚实标注（遗留项）**
- 用户冒烟移交（单一权威清单）：evidence/smoke-03-hotfix.md 合并清单 C1-C16（R3 正式复测剩余面+10 项主清单未消化项）+ testing.md「P3 翻译链用户冒烟协议」9 项（三触发等价/还原/双语迁移/自动重译/目标语言/供应商含 DeepL 有无 key/重启保留 profile diff/5 真实站点含 2 SPA 截图录屏/可选 dev-profile）
- v1 已知限制：SPA 动态插入节点不追译（导航自动重译覆盖）；双语折叠交互 v2（钩子已交付）；navShortcut 键位非响应式/键盘聚焦禁用钮无 tooltip（官方同款，沿 Session 03）；migrate() 仅测试调用（v2 接线）
- 执行者两次误跑全量 vitest（210/216）——自曝登记，正式基线仍为阶段 4 独立亲跑 210/210；dont-do 根治条目随本棒

**跟踪（观察期）**
- 测试基线链：127/127 → 218/218（22 文件；阶段 4 正式基线 210/210 + P1 任务绿证 216/216 + D-5 后 218/218）；typecheck/lint/build/gate exit 0（gate 新增 pack 自包含检查）
- gate pack 检查两条边界观察（副作用 import 形态/'../' 归一）——当前产物形态安全，未来加固点
- P4 输入：T40 载体 seam 按 SandboxControl 模式加法；L-3 清偿（T40）；T43 viewport.mode 接线时 PUBLISHED_COMMAND_IDS 扩录

---
## 2026-10-09 — Session 03 hotfix 第三轮（alpha.9 → alpha.10 [+ 菜单坐标语义四否证定版 + nav 快捷键全链]）

**新增**
- F7 菜单随鼠标（坐标定版）：params 已是宿主窗口 client 坐标（H1——四否证判别算术：guest-local/screen-DIP/物理像素/混合DPR 逐一否证，独立帧级复核；E-7 含实测数字与误差带）——params 直用为锚点 + clampPointIntoRect 兜底 + bp-debug-menu 诊断开关（5a47b3c）
- F8a 四钮 Tooltip hoverable wrapper：Chromium 不在 disabled 控件派发鼠标事件（F3 挂钮无效的根因）——bp-toolWrap 包裹，禁用态悬停可见（523c3c3）
- F8b browserPlus.nav.back/.forward 快捷键全链：mac ⌘[/⌘]、win Alt+←/→、linux Ctrl+[/]（三查：白名单/占用/fixed+保留表）；register 即入 Cmd+/ 面板；严格焦点语义 resolve（聊天打字绝不静默导航）；键位入按钮 Tooltip 与菜单条目；D-2 注册表提升（9df4e03）

**治理**
- 计划独立审核两轮（NEEDS REVISION 5 必改——核心：containment 不闭合症状、判别证据在录屏内未提取；全吸收为 H1 精确修复后 APPROVED，审核者独立帧测复核）；E-6 同 PR 回填更正（screen-DIP 假设被否定）+ E-7 新增（四要素：假说穷举/逐否证/量级数字/运行时证伪通道）；T22 矩阵补 nav 两行+fixed 表人工核对方法论；N4 严格焦点决策登记

**诚实标注（遗留项）**
- alpha.10 用户复测 6 项（窗口化/全屏菜单位置、禁用态四钮悬停、Cmd+/ 五命令可见可改、页面内/地址栏焦点实按 ⌘[/⌘] 导航生效、改键后新键生效）；证伪路径：菜单仍偏则 bp-debug-menu=1 回报 warn 值
- navShortcut 键位显示非响应式 v1（改键需重渲染刷新键帽）；键盘聚焦禁用钮无 tooltip（官方同款）

---
## 2026-10-08 — Session 03 hotfix 第二轮（alpha.8 → alpha.9 [+ 坐标语义症状算术立证，复测待确认]）

**新增**
- F6 菜单随鼠标：~~Electron context-menu params 为屏幕坐标 DIP~~〔该假设已被次轮 E-7 否定更正：params 实为宿主窗口 client 坐标，F7 取代 F6 减法〕（官方文档未标注坐标系；alpha.8 症状算术立证〔唯一自洽〕，alpha.9 复测为待确认第二证，辅以 system-context-menu 同族语义与生态实践）——T21 的 guest 坐标误设致溢出视口被 Menu 钳死右缘；screenToClient 仿射换算（screenX/Y+chrome 减法）替换 guestToHost，zoom 假设删除，旧坐标契约 JSDoc 同改（942cddc，spec 5 例 stash 法红→绿）

**治理**
- S 级轻量通道（三问独立审核，2 文案必改吸收：证据表述诚实化/证伪 JSDoc 同 PR 更正）；error-log E-6（预防：坐标类假设须官方明示或实机双证）

**诚实标注（遗留项）**
- alpha.9 用户复测 1 项（菜单随鼠标且不出页面）；back/forward 快捷键=新增强（desktop:linux 保留表禁 Alt+方向键），登记 P3/P4 候选待用户决策

---
## 2026-10-08 — Session 03 用户冒烟 hotfix（alpha.7 → alpha.8 [+ 三缺陷根因官方源码级坐实]）

**新增**
- F1 菜单 scrim 捕获层：guest webview pointerdown 宿主 DOM 零事件（Menu 外点/blur 双关闭路径不可达）→ menuPoint 非空时 fixed z-auto 捕获层（pointerDown/wheel 关闭）（c328b3b）
- F2 空白聚焦有界重试：openWithPaneFocus 在 flushSync 后抢焦到 pane——setTimeout(0)/rAF×2/150ms 异步重试（async-only landed 闭锁；用户 pointerdown 取消）（c328b3b）
- F3 前进/后退/外部打开升级样式化 Tooltip（**有意偏离官方 parity**：官方仅原生 title；用户可见性优先，error-log E-5 + T25 追认口径登记）（c328b3b）

**清偿（0 笔）**

**治理**
- hotfix 计划独立审核两轮（2 必改全吸收 → APPROVED）；spec 红→绿 5 例（c328b3b 提交信息写 4 为过claim，独立验证勘正）；error-log E-3/E-4/E-5 四段式；evidence/smoke-03-hotfix.md（根因链/z 序勘正事实/已知限制 5 条/复测清单/计划归档）；独立验证 PASS（114/114，安装副本三方逐字节一致）

**诚实标注（遗留项）**
- 已知限制：scrim 首击吞没；菜单开着再右键先关不移动；keepMounted 隐藏 tab portal 菜单残留（T21 既有缺口留后续）；后台窗口 rAF 节流；dockkit transform 场景覆盖域收窄（行为不劣化）
- 用户复测 4 项待确认（alpha.8）；流程改进项登记：dev-profile 隔离装版冒烟（Session 04 计划期评估）

---
## 2026-10-08 — P2 UX 基础（Session 03，M-P2 收官 [+ 阶段 4 三处计数勘误当场清偿]）

**新增**
- T20 地址栏聚焦：空白新建（Cmd+T/browserPlus.new/引导/kind 派发）mount 即 focus+全选，带 url 不夺焦——官方缺口面（b394107）
- T21 右键菜单基础设施：webview 'context-menu' 绑定 + guestToHost 坐标换算（zoom=1 记档）+ controller 订阅通道 + ui-primitives Menu（portal/合成 DOMRect/原语交互语义）+ buildBrowserPlusMenuEntries 动态文案框架（T35 两态 seam）+ openExternalWindow 共享（f5be690）
- T22 快捷键框架：三命令逐个独立降级 + 官方全量盘点冲突矩阵 evidence（18 可编辑+fixed 占键+runtime:platform 分格）；translate.toggle/viewport.mode 注册（接线前 resolve=pass，P3/P4 生效）（57b7914）
- T23 设置 section 骨架：host Config（schemastery 字段级 volatile，§1 X2-D2 冻结默认值）+ whileServed 门控注册 + 关于/开关/重置三行（PreferenceRow 模式）；依赖归属：schemastery→dependencies（ADR-009 附注）、ui-settings→devDeps（6073ac0）
- T24 i18n：4 死键清除 + defaultTargetLanguage 纯函数 + 文案 gate 三检挂 lint（CJK 限 locales/字面量完整性/死键检测）（fc73ae7）
- T25 样式 parity 基线：token 清单+尺寸表+对照截图规程（testing.md 固化）+追认三项+styles.spec token 白名单（2a3e5e6）
- 测试 17 spec 109 例（+33）；安装 0.1.0-alpha.7 接管态运行

**清偿（1 笔）**
- L-4🟢 快捷键 catch 宽度 → T22 收窄四前缀+未知 rethrow，关闭

**治理**
- 阶段 0：PASS 附条件（02-b 审核 🟡×7 全处置；🟡7 plan-003"缺失"更正为 IPFS 挂载卷可见性误报，dont-do 沉淀 git ls-tree 核验法）；阶段 2：两轮（2 必改→APPROVED）；阶段 2.5：用户批准（三点默认决策）；阶段 4：COMPLETE（全量 109/109 唯一责任点+R1-R7 全 PASS）附 3 计数勘误→当场清偿（9d6cca5）；阶段 5：COMPLETE（安全/契约/前瞻/冒烟 15 项全闭）
- 阶段 0 审核 🟡1/🟡2（原子收尾违约+位置块二次复发）催生 dont-do 两条新禁令；fc73ae7 提交信息计数过claim=新禁令当棒复发一次（阶段 4 抓获勘正）

**诚实标注（遗留项）**
- 用户冒烟 10 项待确认（02-b 遗留 4 项 + T20-T25 六组：聚焦/右键菜单/改键面板/设置 section+profile diff/语言切换双语截图/对照截图）；🟢 L-1/L-3/L-7 在册 + **L-8 新登记**（持久化读回 restoreTarget.url 直达 window.open 不复验，低危，P3/T34 同 PR）
- D-2（P4 前置）：根作用域 resolve 无 tabId→controller 通路（T43 时提升）；D-4（观察）：桌面应用无文件日志面，验收口径改进程存活+无崩溃报告
- 纪律自曝：执行者中段误跑一次全量 vitest（87/87）——阶段 4 亲跑 109/109 为正式基线

**跟踪（观察期）**
- 测试基线链：76/76 → 109/109 净+33（阶段 4 唯一责任点）；typecheck/lint（含 gate-i18n）/build/gate:bundle exit 0；安装副本与本地构建逐字节一致
- T35 菜单 seam/T33-T34 配置钩子/T43 前置注记——P3/P4 接口面就绪度见 session-03 记录「下一步」

---
## 2026-10-08 — P1-b UI 与联动（Session 02-b，M-P1 收官 2/2 [+ bindCommands 回归当场清除]）

**新增**
- styles 模块（ADR-011 方案 C'）：官方 28 规则块逐字符保真 + bp- 20 类名 + claimStyles 对齐注入（712cfe0）
- 官方 parity 工具栏 body（6 控件/unknown 双标记/恢复覆盖层/双禁用条件/aria 语义）+ title（图标+目标标题同步，L-6 清偿）+ webview 挂 bp-webview 类（no-drag+指针抑制激活，44416ba）
- T15 联动取证（revealIfOpened 语义 service.ts:158-166）+ T16 三 spec 与 13 面对标表（navigation ⛔ L-5 wontfix）
- 测试 13 spec 文件 76 例；安装 0.1.0-alpha.6 接管态运行

**清偿（2 笔）**
- L-5🟢 CSS Modules/iframe 延后 → ADR-011 决策落定 + wontfix 收口；L-6🟢 三契约微差 → T14c/T16 清偿

**治理**
- 阶段 0：PASS（🟡×2 处置）；阶段 2：两轮（6 必改 → APPROVED）；阶段 2.5：用户批准 + **跨窗口接力纪律纠正落盘**；阶段 4：NEEDS FIX（bindCommands 重写回归拦截）→ 复审 PASS（clean-archive 76/76）；阶段 5：COMPLETE（安全零发现/claimStyles 对齐核验/webview 类名缺口一行修）；**E-2 预防首次实战拦截漏 add（bd76ce0）**

**诚实标注（遗留项）**
- 用户冒烟 4 项待确认（样式视觉/弹窗转 tab/恢复卡/Cmd+R 刷新）；🟢 L-1/L-3/L-4/L-7 在册（L-7=依赖追装残留，P5 清理）

**跟踪（观察期）**
- 测试基线链：51/51 → 76/76 净+25（clean-archive 口径）；dont-do +2（npm 包测试 mock／重写前补断言）

---
## 2026-10-08 — P1-a 逻辑与载体层（Session 02-a，M-P1 进度 1/2 [+ B1 阻断当场清除]）

**新增**
- 逻辑层：地址校验（5 值拒绝联合，官方语义）/TabState+单条目 checkpoint+session store/载体无关控制器（addressFailure 快照、restore-vs-start、池生命周期）/workspace 存储键三态（commits 3d1d28e/9f63cc5/88c2038+84e188a）
- Electron 载体：桥类型/presentation（reservation 原值元素）/frame（10 事件投影、同 URL 短路、ERR_ABORTED 守卫、release joining、pending-acquire abort 竞态）/组装（953f617）
- 脚手架接线：桥探测+keepMounted+per-session controllers+store seats+降级卡+最小可观测 UI；安装 0.1.0-alpha.4 接管态（408e499/7024708）
- 测试：7 spec 51 例（对标官方 7/13 面）+ fake-webview harness

**清偿（0 笔）**

**治理**
- 阶段 0：代位审核 PASS（原 Agent 卡滞 96 分钟处置留痕）；阶段 2：两轮（4 阻塞修正后 APPROVED）；阶段 2.5：用户批准（02-a/02-b 拆分+两处官方事实纠偏）；阶段 4：NEEDS FIX（**B1 漏提交阻断**→clean-archive 复现闭合→复审 PASS 附 R4 偏差确认条件）；阶段 5：COMPLETE（安全/契约/前瞻）

**诚实标注（遗留项）**
- R4 交互路径 6 条移交用户冒烟（偏差记录 docs/testing.md，**待用户显式确认**）
- 🟢 L-5（BrowserNavigation/iframe 延后→02-b）、L-6（3 契约微差→T16）新增；L-1/L-3/L-4 在册

**跟踪（观察期）**
- 测试基线链：7/7 → 51/51 净+44（clean-archive HEAD 口径，阶段 4 复审独立复现）；typecheck/lint/build/gate exit 0；dont-do/error-log +E-2（git add 串联坑）
- 02-b 输入三清单：T14 CSS Modules 三选一决策（:global 硬需求）/T15 取证面/T16 spec 缺口 5 面 6 文件

---

## 2026-10-08 — P0 立项与骨架（Session 01，M-P0 收官[UI 终证移交用户冒烟] + 债务 L-2 清偿）

**新增**
- 治理套件全套（STATUS/roadmap/progress/plans/ADR-001..010/dont-do/evidence/sessions）+ 架构文档 v0（`dc26f20`）
- 双面插件骨架：host stub + client 半（kind 'browser' extension 带接管、browserPlus.new 快捷键含 ADR-0007 降级、占位 body/title、browserPlus i18n 命名空间）（`b6de28e`）
- 自建 client 打包管线：esbuild 工厂契约包裹（对齐 npm tarball 0.2.0-rc.2 正本，逐字节级）+ purity gate + 产物存在性 gate（`dc26f20`/`ce045a9`/`79cdc23`）
- 接管补丁：insert 自身行（desktop 条件启用）+ 禁用官方 ui-sidebar-browser 行（override 无 name）（`109c702`）
- 真实安装交付：~/.dsh/profiles/desktop 装入 0.1.0-alpha.3（tarball 含 host/client 双半，运行时探针全过）

**清偿（1 笔）**
- L-2🟢 plugin-manager remove 语义未取证 → 实测清偿（三面移除+官方恢复；docs/evidence/T02.md）

**治理**
- 阶段 0：计划期三重审核代位 PASS；阶段 2：两轮独立审核（NEEDS REVISION → 修订 → APPROVED）；阶段 2.5：用户批准（2026-10-08）；阶段 4：独立回顾审核 NEEDS FIX（拦截"host 半从未产出"惰性缺陷）→ 四项修复 → 复审 PASS；阶段 5：独立交叉验证 COMPLETE（安全/契约/前瞻三追问 + Node 冒烟）

**诚实标注（遗留项）**
- UI 终证 6 项移交用户冒烟（Plugins 页显示/tab 占位/Cmd+T/改键面板/开关双向/无会话阻断提示）——本会话终端无屏幕录制权限，文件与运行时层证据已闭环，不虚报完成
- 🟢 L-1（shadow DOM 注入保真→T54）、L-3（UA 共享 partition 实测→T40）、L-4（快捷键 catch 宽度→T22）

**跟踪（观察期）**
- 测试基线链：0/0 → 7/7 净+7（vitest，阶段 4 亲跑）；typecheck/lint/build/gate:bundle exit 0；dont-do 新增 3 条（file-tarball 版本/产物存在性断言/module 包冒烟）
- P1 前置缺口 10 项移交 Session 02（session 01 记录「下一步」节）

---
