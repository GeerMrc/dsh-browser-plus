# Progress — M-P3 翻译子系统

> 2026-10-09 新开（Session 04 阶段 0）；2026-10-09 收官冻结（Session 04 阶段 6）。前序文件：`docs/progress/progress-P2.md`（冻结只读）。
> 验收契约：04 = `docs/plans/2026-10-09-005-p3-translation-plan.md` R1-R8。

## 里程碑

| 里程碑 | 内容 | 状态 |
|---|---|---|
| M-P3 | 翻译可用（全文+双语翻译三触发路径 + 目标语言随系统） | ✅ 2026-10-09（Session 04；用户冒烟 C1-C16+翻译链 9 项移交用户侧） |

## 进行中

（无——M-P3 收官）

## 待启动

- Session 05（M-P4 尺寸模式）：开工输入 = 04 移交（用户冒烟合并清单 C1-C16 + 翻译链 9 项结果 / gate 边界两观察 / D-4 沿用）+ T40 载体 seam（BrowserPlusSandboxControl 可选控制模式加法）+ L-3 清偿（T40）+ T43 接线 viewport.mode（PUBLISHED_COMMAND_IDS 扩录）

## 已完成

### Session 04（2026-10-09）

一句话结论：T30-T35 六任务全部完成（100%），plan-005 R1-R8 全 PASS（阶段 4 独立 COMPLETE——首轮 NEEDS FIX 拦截 P1 装版阻断并修复复审；阶段 5 独立 COMPLETE——D-5 当场清偿）。六阶段留痕：阶段 0 PASS 附条件（🟡×4 处置）→ 2 两轮 APPROVED → 2.5 批准 → 4 COMPLETE（正式全量基线 **22 文件 210/210** + 四命令 exit 0 唯一责任点亲跑）→ 5 COMPLETE（安全/契约/前瞻/安装态 4/4 cmp 一致）。**基线**：22 spec 文件 218 例（D-5 后任务绿证 218/218）；alpha.11 接管态运行。

| 任务 | 结果 |
|---|---|
| 阶段 0 处置（🟡×4+合并清单+dev-profile 落档） | ✅ 63c0fc3 |
| T30 host 服务+供应商+client descriptors | ✅ e7c2c21 |
| T31 全文注入引擎 | ✅ 182884e |
| T32 双语引擎（X2-D1） | ✅ 382b188 |
| T33 每 tab 状态+三触发 | ✅ 373844c |
| T34 设置行+Config 加法+L-8 清偿 | ✅ aefe525 |
| T35 UI 接线+快捷键 | ✅ d15be19 |
| 阶段 4 修复（P1 tarball 白名单+gate 自包含+S1-S6） | ✅ d9e5383 |
| 装版 alpha.11 | ✅ c480635 |
| D-5 清偿（mode 三层转义/钳制/白名单） | ✅ cf8e103 |

## 阶段验收（R1-R8）

| 条目 | 内容 | 结论 | 证据 |
|---|---|---|---|
| R1 | 阶段 0 处置六项落地 | PASS | 63c0fc3（合并清单 C1-C16/勘误/锚点补行/L-8 行号更正/dev-profile 落档/采信登记） |
| R2 | T30 host 服务+providers+descriptors | PASS | translate-service 19 例+remote-descriptors 10 例+host/manifest；e7c2c21 |
| R3 | T31 全文引擎+载体面 | PASS | translate-page 8+engine 9+electron-frame 载体 3 例（d9e5383 S1 补）；evidence/T31-T32.md |
| R4 | T32 双语独立验收（X2-D1） | PASS | 双语结构/双向迁移/往返×3 稳定/零二次翻译；真实站点截图=用户冒烟 |
| R5 | T33 状态机+三触发+自动重译+重启恢复 | PASS | controller 7+1（D-5）例；单命令收敛 by construction+图标/菜单/快捷键三面 spec |
| R6 | T34 设置行+L-8 清偿 | PASS | settings 6+1 例+host 六字段+L-8 红→绿 3 例；aefe525 |
| R7 | T35 UI 接线+快捷键 | PASS | body 5+menu 5+nav 3 例；X2-D6 清偿；d15be19 |
| R8 | 汇总+装版 | PASS | 阶段 4 亲跑 210/210+四命令 exit 0；alpha.11 装版（c480635）副本 cmp ×4 逐字节一致（阶段 5 独立）；用户冒烟移交（C1-C16+翻译链 9 项） |

## 风险

- google-free 端点非官方契约（免费接口可变更/限流）——错误分类+退避兜底；真实站点翻译属用户冒烟（回归中处置）
- gate pack 自包含检查边界（副作用 import 形态不入检；'../' 上跳未归一保守误报）——当前产物形态安全，未来加固点（阶段 4 复审观察，不占编号）
- migrate() 仅测试调用（双语折叠交互 v2 接线时消费）

## 技术债（台账）

| 债务 | 等级 | 归属 | 依据 |
|---|---|---|---|
| L-1 shadow DOM 注入保真未覆盖 | 🟢 | P5/T54 | 定稿§7 FR-R6 |
| L-3 UA 共享 partition 实测 | 🟢 | T40 | 定稿§7 FR-R3 |
| L-7 ui-primitives 传递依赖追装 11 个 | 🟢 | P5/T54 清理（删除属高危命令待批；测试 mock 化后多数非必需） | Session 02-b T14b |
| ~~L-8 持久化读回 restoreTarget.url 直达 window.open 不复验~~ | ✅ **Session 04 T34 清偿关闭**（消费点 parseBrowserAddress 复验，aefe525；篡改 javascript:/凭据→外部钮禁用） | — | Session 03 阶段 5 D-1 |
| （D-5 未入账：持久化 translate.mode 裸插值——**Session 04 阶段 5 当场清偿** cf8e103，三层修复+红→绿 2 例） | — | — | Session 04 阶段 5 |

## 已验锚点（台账）

| 锚点 | 所在 commit | 验证来源 |
|---|---|---|
| （随迁）Session 03 收官基线 109/109 等 4 行 | 见 progress-P2 | Session 03 阶段 4/5 |
| （补行）hotfix 全链 109→114→117→127 静态清点独立佐证 | 9df4e03 | Session 04 阶段 0 独立审核 |
| （补行）R3 后子集冒烟 14/14+20/20；typecheck/lint exit 0 | 4b67dcb | Session 04 阶段 0 独立审核 |
| （补行）安装态 @0.1.0-alpha.10 只读核对 | 90bfd62 | Session 04 阶段 0 独立审核 |
| **阶段 4 正式全量基线：22 文件 210/210 + typecheck/lint/build/gate exit 0（唯一责任点）** | d15be19 | Session 04 阶段 4 独立亲跑 |
| P1 修复任务绿证 22 文件 216/216（执行者亲跑，+6 经阶段 4 复审子集对账吻合） | d9e5383 | Session 04 执行者+复审对账 |
| D-5 后宽子集 22 文件 218/218（执行者任务绿证） | cf8e103 | Session 04 执行者 |
| 安装副本 lib/{client,index}.js + lib/translate/{providers,service}.js 与本地构建逐字节一致（cmp+shasum 双证）；@0.1.0-alpha.11；工厂冒烟 id/exports/inject 正常；安装副本 host apply 注册 browserPlusTranslate + Function.toString 参数名 (request, signal) 实证 | c480635 | Session 04 阶段 5 独立 |
| wire 契约 spec（descriptor wire vs host 源码参数名同源解析）+ client bundle 零 typert 运行时引用 | cf8e103 | Session 04 阶段 5 独立 grep/实测 |
