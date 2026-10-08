# CHANGELOG

> 格式：CalVer 纯日期，反向时间序，最新在上。条目分段：新增 / 清偿 / 治理 / 诚实标注（遗留项）/ 跟踪（观察期）。
> 诚实标注原则：宁可暴露遗留也不粉饰；🟢 延后项在此显式声明。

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
