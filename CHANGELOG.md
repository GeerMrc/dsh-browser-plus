# CHANGELOG

> 格式：CalVer 纯日期，反向时间序，最新在上。条目分段：新增 / 清偿 / 治理 / 诚实标注（遗留项）/ 跟踪（观察期）。
> 诚实标注原则：宁可暴露遗留也不粉饰；🟢 延后项在此显式声明。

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
