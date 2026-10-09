# 不要做（Negative Instructions）

> 本文件记录 dsh-browser-plus 开发中**永久禁止的行为**。每条含三要素：❌ 错误做法 + ✅ 正确做法 + 来源。
> **准入门槛**：踩坑 → RCA → 确认是系统性问题后才写入；一次性问题记 session 记录即可。

## DSH 插件机制（计划期预置，源自阶段 2 审核实证）

### ❌ 不要混淆四个角色字符串

- **错误**：把 patch 行 id 当包名写进 `dsh.client.inject`，或把包名当 settings namespace 传给 `configForms.get`。
- **正确**：四串纪律——npm 包名 `dsh-browser-plus`（patch `name`、load id、inject 元素）/ patch 行 id `dsh-browser-plus`（settings namespace、开关目标）/ section id `browser-plus` / locale namespace `browserPlus`。
- **来源**：Session 01 阶段 2 审核（X1-M1）；机制证据 system.ts:268-271、config-form.ts derive。

### ❌ 不要在 override 官方行的 patch 行里带 `name`

- **错误**：`- id: ui-sidebar-browser` + `name: '@deepseek-ai/...'` 拼错或使用非 scoped 名 → 静默跳过，接管失效无报错。
- **正确**：override 行只写 `id` + 覆盖字段（如 `disabled: true`）。
- **来源**：Session 01 阶段 2 审核（B1-1 复核）；vendor/include/src/index.ts:110-122。

### ❌ 不要给 desktop:linux 声明 primary+{C,V,X,Z,Y,Q,H} 默认键

- **错误**：三平台同声明 primary+alt+KeyY → linux 注册即 throw（保留表），插件 fiber 死亡。
- **正确**：快捷键默认键按 platform 显式声明并对照保留表（KeyT/KeyM 安全）。
- **来源**：Session 01 阶段 2 审核（B2-2/X1-M7）；configuration.ts:95-112。

### ❌ 不要用同版本号重打 file: tarball 安装更新

- **错误**：改了源码后以相同 version `pnpm pack` + `dsh plugin add <tgz>` → pnpm 判定 "Already up to date"，安装副本内容不更新，排查耗时且无报错。
- **正确**：开发循环每次内容变更先 `npm version <alpha+1> --no-git-tag-version` 再 pack（docs/testing.md 协议）。
- **来源**：Session 01 T02 / error-log E-1。

### ❌ 不要只断言 manifest 声明而不断言产物存在

- **错误**：package.json files 声明 lib/index.js、测试只断言声明字段——`emitDeclarationOnly` 类配置错误会让"build ok"成假消息且四命令全绿（插件实际惰性）。
- **正确**：gate 必须断言关键产物在磁盘存在且内容正确（scripts/gate-bundle.mjs 产物存在性三断言 + 负向用例验证）。
- **来源**：Session 01 阶段 4 审核拦截（NEEDS FIX 第 1/2 项）。

### ❌ 不要在 Node 冒烟里直接 require() module 型 client bundle

- **错误**：`require('.../lib/client.js')` → ERR_REQUIRE_ESM（包 type:module；浏览器端不受影响因走 HTTP 经典脚本加载）。
- **正确**：读源 + 间接 eval 注入 `window.__ModuleLoader__` 后执行（等价式见 docs/testing.md）。
- **来源**：Session 01 阶段 5 交叉验证。

### ❌ 不要把 git add 与验证命令串联

- **错误**：`git add <多文件> && pnpm typecheck && ... && git commit` —— typecheck 失败（exit 2）中断 `&&` 链，整组 add 静默丢失；修复后重跑只 add 改动文件，源文件永久漏提交而工作树全绿掩盖（Session 02-a 阶段 4 阻断 B1）。
- **正确**：add → `git status --short` 核对无未跟踪源文件 → 验证 → commit，四步分离；阶段 4 审核固定含 clean 树复现检查。
- **来源**：Session 02-a 阶段 4 审核 B1 / error-log E-2。

### ❌ 不要在 node/vitest 里直解 npm 版 DSH 客户端包

- **错误**：spec 直接 import `@deepseek-ai/dsh-client-ui-primitives` 等 npm 包源——连环缺传递依赖（追装 11 个）+ `Unknown file extension ".css"`（包内 css module 面向 bundler）。
- **正确**：组件/装配 spec 用 `vi.mock('<包>', () => ({...用到的导出}))`（body/title/apply 三 spec 范式）；包的运行时依赖由宿主 bundle 闭包提供，测试侧不追装（追装残留登记 L-7）。
- **来源**：Session 02-b T14b / progress-P1 L-7。

### ❌ 全段重写移植前先为既有行为补断言

- **错误**：把组件按官方"全段重写"而无逐行为断言——T14b 丢了官方 L50 bindCommands({refresh})（git 考古才找回，刷新快捷键静默失效）。
- **正确**：重写前先为要保留的每个可观察行为补 spec 断言（红→绿于旧实现），再动重写；有断言的行永不无痕丢失。
- **来源**：Session 02-b 阶段 4 审核（637cba8 修复闭环）。

### ❌ 不要把收官三件套拆到多个提交或只写其一

- **错误**：阶段 6 收官时 roadmap 行 ✅ / STATUS 台账行 ✅ + 位置块刷新 / progress 落验收分批或漏写（02-b：roadmap 02-b 行留 ⏳、位置块停在 01——位置块同类问题第二次复发；提交信息还声称"atomic completion"）。
- **正确**：三件套（roadmap 同行 ✅ + STATUS 台账行 ✅ 与当前位置块 + progress 验收行）在同一原子收尾提交内完成；提交前 `git status` + 逐文件确认已写内容真实落盘。
- **来源**：Session 03 阶段 0 审核（🟡1/🟡2/🟡3；根因 commit 6d0954c）。

### ❌ 不要在 IPFS 挂载卷上凭单次 ls 判定文件不存在

- **错误**：以一次 `ls`/glob 未命中就断言治理产物缺失——本仓库位于 IPFS 挂载卷，文件可见性有抖动（Session 03 阶段 0 审核 曾据探测误报 plan-003 缺失，实际在 HEAD 树内）。
- **正确**：存在性核验一律 `git ls-tree --name-only HEAD <path>`（或重复 ls 交叉确认）；"缺失"结论必须过 git 树核对才能落盘。
- **来源**：Session 03 阶段 0（审核 🟡7 误报更正；ls 与 git 树不一致实证）。

### ❌ 不要把五串角色字符串混用（P3 起为五串）

- **错误**：把 wire namespace 写成包名、或把 settings namespace 当 wire namespace 传入 remote 代码。
- **正确**：五串纪律——npm 包名 `dsh-browser-plus` / patch 行 id（=settings namespace）`dsh-browser-plus` / settings section id `browser-plus` / locale namespace `browserPlus` / **wire namespace（=TypertRemoteService service key）`browserPlusTranslate`**（Session 04 T30 新增角色；wire 契约由 tests/remote-descriptors.spec.ts 机械钉住）。
- **来源**：Session 04 T35 收尾登记（plan-005 WBS 承诺）。

### ❌ 不要只验本地磁盘产物而漏验 tarball 装运清单

- **错误**：host 半新增本地模块（lib/translate/*.js）后只跑本地 gate（磁盘存在性）就声称可装版——package.json files 白名单未收录，npm pack 装出的副本 MODULE_NOT_FOUND、插件 host 半 inert，且所有本地门禁对它全盲（Session 04 阶段 4 审核 P1 拦截）。
- **正确**：files 白名单变更与新增产物同 PR；装运面过 npm pack --dry-run 级检查（gate-bundle 已内建 pack 自包含断言：每个 packed host JS 的相对 import 必在装运清单内）。
- **来源**：Session 04 阶段 4 审核（P1）+ 复审负向判别力实证。

### ❌ 执行者不要跑全量测试（全量唯一责任点=阶段 4 独立 Agent）

- **错误**：执行期任务收尾/修复验证时顺手 `pnpm test` 全量——违反「全量测试唯一责任点=阶段 4，每 session ≤1 次」（Session 03 一发 87/87；Session 04 两发 210/216，同类三连发）。
- **正确**：执行期验证一律定向子集（`pnpm vitest run <改动 spec 文件>`）；全量只在阶段 4 由独立审核 Agent 亲跑；误跑须 session 记录自曝且不得冒充正式基线。
- **来源**：Session 04「做了什么」纪律披露节（二连发）。

### ❌ 不要把未发生的验证写成已完成证据（证据时序纪律）

- **错误**：在文档/注释/提交信息里把"待复测/待跑"的验证预写成已确立的证据（Session 03 hotfix R2：六处把"alpha.9 复测"写成"双证确立"，而落笔时 alpha.9 尚未安装；同轮此前 fc73ae7 计数 8→实 7、c328b3b 计数 4→实 5——同类第三发）。
- **正确**：证据表述区分三态——已立证（附实测）/待确认（显式标注，通过后回填）/要求标准（如"须双证"）；落盘前自问"该验证此刻发生过吗"；提交信息与文档同规。
- **来源**：Session 03 hotfix R2 独立验证 G-1（时间戳实证链：bump 晚于文本落盘）。

### ❌ 测试假件不得偏离真实依赖的形态与语义（E-8/E-9/E-11 合并条目）

- **错误**：①用箭头闭包对象冒充原型方法宿主（自有属性不读 `this`）——E-8：裸传 `form.getSnapshot` 引用在真实 ConfigFormController（原型方法读 `this.store`）下崩溃，闭包假件把 this 绑定缺陷测没了；②假件对写入 API 来者不拒——E-9：`form.set('translate.enabled')` 单段点号 path 被 host `isVolatilePath` 逐段解析拒绝（写入从未发生），mock 假件照单全收把 path 契约缺陷测没了；③mock 原语组件的 props 签名想当然——E-11：真实 Input 是 InputHTMLAttributes 透传（onChange 收 DOM ChangeEvent），mock 却声明 `onChange?: (value: string) => void`，旧代码逐键把事件对象当 deeplKey 值发往 Host。同一元类三发：**测试假件偏离真实依赖的方法形态/props 形态/解析语义 → 生产缺陷仅靠用户冒烟或下一任务的编译错拦截**。
- **正确**：假件按官方源码逐点镜像形态（类 + 原型方法读 this；原语 props 对照安装包 d.ts）与语义（如 R5 契约例镜像 host isVolatilePath 逐段规则，点号单段永久红；Input mock 以 `{ currentTarget: { value } }` DOM 形态调用）；向 React hooks/回调传宿主服务方法一律箭头包裹；回调/写入辅助函数形参保持具体类型（不用 `unknown` 吞错配）；「写入成功」类验收须落盘证据（patch diff/mtime）方可标记（与既有证据时序纪律条目互注）。
- **来源**：Session 04 hotfix R4/R5（error-log E-8/E-9；阶段 0 审核判定同类二发达标沉淀）+ Session 04.7 T48 实现期第三发（E-11，error-log 四段式）。
