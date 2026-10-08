# Progress — M-P1 核心浏览 parity

> 2026-10-08 新开（Session 02-a）。前序文件：`docs/progress/progress-P0.md`（M-P0 已收官冻结只读；未清偿债务 L-1/L-3/L-4 已迁移至本台账，另新增 L-5）。
> 验收契约：02-a = `docs/plans/2026-10-08-002-p1a-logic-carrier-plan.md` R1-R5；02-b = `docs/plans/2026-10-08-003-p1b-ui-integration-plan.md` R1-R5。
> 2026-10-08 冻结（M-P1 收官）：活动台账移至 `progress-P2.md`。验收表复位说明：02-b 收官插入节时切开了 02-a 表头——02-a 的 R1-R5 行归位其表头、02-b 的 R1-R5 行补录（Session 03 阶段 0 处置，02-b 审核 🟡3）。

## 里程碑

| 里程碑 | 内容 | 状态 |
|---|---|---|
| M-P1 | 核心浏览 parity（对标官方 13 spec 行为面） | ✅ 2/2 批次（2026-10-08；用户冒烟 4 项待确认，偏差归 Session 03 阶段 0） |

## 进行中

（无——M-P1 收官）

## 待启动

- Session 03（M-P2 UX 基础）：开工输入 = 02-b 移交五项（session-02b 记录「下一步」节）+ 用户冒烟 4 项结果

## 已完成

### Session 02-a（2026-10-08）

一句话结论：T9.5-T13.5 六任务全部完成（100%），R1-R5 过（R4 交互面移交用户冒烟+偏差待确认）。六阶段留痕：阶段 0 代位 PASS → 阶段 2 两轮 APPROVED → 阶段 2.5 批准 → 阶段 4 NEEDS FIX（B1 漏提交阻断）→修复→复审 PASS → 阶段 5 COMPLETE。**基线**：vitest 51/51（clean-archive HEAD 复现，阶段 4 复审核验）。

| 任务 | 结果 |
|---|---|
| T9.5 工程前置 | ✅ 9afe76f |
| T10 地址校验（5 值联合） | ✅ 3d1d28e |
| T11 TabState+store | ✅ 9f63cc5+6d30384 |
| T12 控制器+lease+workspace | ✅ 88c2038+84e188a（漏提交修复） |
| T13 Electron 载体 | ✅ 953f617+a915bb1（去重断言） |
| T13.5 脚手架接线 | ✅ 408e499/7024708（alpha.4 已装） |

## 阶段验收（R1-R5，02-a / plan-002）

| 条目 | 内容 | 结论 | 证据 |
|---|---|---|---|
| R1 | 五值拒绝矩阵 + addressFailure snapshot 语义 | PASS | tests/browser/url.spec.ts 14 例 + controller.spec（阶段 4 核验） |
| R2 | checkpoint 往返/去重/replace-forget/rehydrate 容错 | PASS | store.spec 6 例 + electron-frame 去重断言（a915bb1） |
| R3 | mock 桥：元素属性/release 时序/dispose join/pending abort/workspace 三态 | PASS | 阶段 4 逐项核验（controller/workspace/electron×2 spec） |
| R4 | 真实桌面协议全路径 | PASS（交互面移交用户→02-b 启动时用户确认 6/6 + R4 偏差接受） | evidence/T13.5.md + testing.md 02-a 协议 6 条（阶段 5 整理为用户清单） |
| R5 | 四命令+gate 绿 + ≥6 spec + testing.md 更新 | PASS | clean-archive 51/51；7 spec 文件；testing.md 02-a 节（a915bb1） |

### Session 02-b（2026-10-08）

一句话结论：T14a-d/T15/T16 全部完成（100%），R1-R5 全 PASS（样式视觉/弹窗/恢复卡/刷新 4 项移交用户冒烟）。六阶段留痕：阶段 0 PASS（🟡×2 处置）→ 2 两轮 APPROVED → 2.5 批准 → 4 NEEDS FIX（bindCommands 回归）→修复→复审 PASS → 5 COMPLETE（webview 类名缺口一行修）。**基线**：vitest 76/76（clean-archive 复现，阶段 4 复审核验）。

| 任务 | 结果 |
|---|---|
| T14a styles（ADR-011） | ✅ 712cfe0 |
| T14b body parity | ✅ 712cfe0 + 修复 637cba8（bindCommands）+ 44416ba（webview 类名） |
| T14c title（L-6 清偿） | ✅ 712cfe0 |
| T14d 装版 | ✅ alpha.5 → alpha.6（44416ba） |
| T15 联动取证+断言 | ✅ af43b24 |
| T16 spec 补齐+对标表 | ✅ af43b24+bd76ce0（E-2 预防拦截漏 add） |

## 阶段验收（R1-R5，02-b / plan-003；行补录 = Session 03 阶段 0）

| 条目 | 内容 | 结论 | 证据 |
|---|---|---|---|
| R1 | styles 模块：bp- 全前缀/注入幂等双属性/token 三家族/裸指针规则/28 规则块 | PASS | styles.spec 7 例（712cfe0）；阶段 4 全量复核 28 块逐字符等价 |
| R2 | body parity：6 控件/禁用逻辑/unknown 双标记/失败条 role=alert/恢复覆盖层/submit→loadUrl/actions 依赖 + bindCommands({refresh}) 断言 | PASS | body.spec 8 例（712cfe0；bindCommands 断言 637cba8——阶段 4 拦截后闭环） |
| R3 | title parity（L-6 清偿）+ 装版样式 parity | PASS | title.spec 2 例（712cfe0）；alpha.5→alpha.6 装版（44416ba）；用户视觉确认并入 03 冒烟清单 |
| R4 | ui-chat 联动断言 + revealIfOpened 语义取证 + 弹窗真实路径 | PASS（交互面归用户冒烟） | af43b24；evidence/T14-T16.md T15 节 |
| R5 | spec ≥12 + 13 面对标表 + 四命令/全量绿 + testing.md 更新 | PASS | clean-archive 76/76；对标表 testing.md（navigation ⛔ 豁免 L-5） |

## 风险

- fake webview harness 保真度（对照官方范式）；02-b CSS Modules 选型（T14 决策）

## 技术债（台账）

| 债务 | 等级 | 归属 | 依据 |
|---|---|---|---|
| L-1 shadow DOM 注入保真未覆盖 | 🟢 | P5/T54 | 定稿§7 FR-R6 |
| L-3 UA 共享 partition 实测 | 🟢 | T40 | 定稿§7 FR-R3 |
| L-4 快捷键 catch 宽度 | 🟢 | T22 | Session 01 阶段 5 |
| ~~L-5 BrowserNavigation/iframe 载体延后~~ | ~~🟢~~ | ✅ **Session 02-b 收口为 wontfix**（ADR-011 CSS 决策落定；iframe 载体随 desktop-only 产品线永久豁免；navigation spec 豁免入 testing.md 对标表） | plan-003 债务映射 |
| ~~L-6 3 契约微差~~ | ~~🟢~~ | ✅ **Session 02-b T14c/T16 清偿**（title seat locale 已去〔712cfe0〕；shortcuts web defaults 维持不补=与 web 降级自洽的有意差异，已登记；导出面按需） | — |
| L-7 ui-primitives 传递依赖追装 11 个（clsx/simple-icons/shiki/anser/diff/mdast×4/micromark×2/workspace-path/code-language） | 🟢 | P5/T54 清理（删除属高危命令待批；测试 mock 化后多数非必需） | Session 02-b T14b |

## 已验锚点（台账）

| 锚点 | 所在 commit | 验证来源 |
|---|---|---|
| clean-archive 基线：typecheck/lint/build/gate exit 0 + vitest 51/51 | a915bb1 | 阶段 4 复审（独立 clean-room 复现） |
| frame.ts 三高风险点逐行对官方（revision 守卫/clearHistory 守卫/abort 即时释放） | 953f617 | 阶段 4 源码抽验 |
| installFrames 装配与官方逐行同构 | 408e499 | 阶段 5 契约追问 |
| 危险 API（executeJavaScript 等）src/ 零命中 | a915bb1 | 阶段 5 安全追问（grep 实证） |
