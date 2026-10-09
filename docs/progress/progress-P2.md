# Progress — M-P2 UX 基础

> 2026-10-08 新开（Session 03）；2026-10-09 冻结只读（Session 04 阶段 0）——未清偿债务 L-1/L-3/L-7/L-8 迁移至 `docs/progress/progress-P3.md`（L-8 锚点随迁更正为消费点 external.ts:7-9 + BrowserPlusBody.tsx:142/:179）；hotfix 三轮验证锚点补行于 P3 台账（阶段 0 审核 🟡3 处置）。前序文件：`docs/progress/progress-P1.md`（M-P1 已收官冻结只读）。
> 验收契约：03 = `docs/plans/2026-10-08-004-p2-ux-basics-plan.md` R1-R7。

## 里程碑

| 里程碑 | 内容 | 状态 |
|---|---|---|
| M-P2 | UX 基础（地址栏聚焦/右键菜单/快捷键/设置 section/i18n/样式 parity 基线） | ✅ 2026-10-08（Session 03；用户冒烟 10 项待确认，偏差归 Session 04 阶段 0） |

## 进行中

（无——M-P2 收官）

## 待启动

- Session 04（M-P3 翻译子系统）：开工输入 = 03 移交三项（用户冒烟 10 项结果〔含 02-b 遗留 4 项〕/ D-1〔L-8〕/ D-2 P4 前置注记）+ T34 同 PR 清偿 L-8

## 已完成

### Session 03（2026-10-08）

一句话结论：T20-T25 六任务全部完成（100%），plan-004 R1-R7 全 PASS（阶段 4 独立复核）。六阶段留痕：阶段 0 PASS 附条件（🟡×7 处置）→ 2 两轮 APPROVED → 2.5 批准 → 4 COMPLETE（全量 109/109+3 勘误清偿）→ 5 COMPLETE（D-1~D-4 登记）。**基线**：vitest 17 文件 109 例（阶段 4 唯一责任点亲跑）；alpha.7 接管态运行。

| 任务 | 结果 |
|---|---|
| T20 地址栏聚焦（空白 focus+select 三路径） | ✅ b394107 |
| T21 右键菜单基础设施+动态文案框架 | ✅ f5be690 |
| T22 快捷键框架+冲突矩阵（L-4 清偿） | ✅ 57b7914 |
| T23 设置 section 骨架（host Config+whileServed+依赖归属） | ✅ 6073ac0 |
| T24 i18n 死键+目标语言+文案 gate | ✅ fc73ae7 |
| T25 样式 parity 基线（规程+追认+白名单） | ✅ 2a3e5e6 |
| 装版 alpha.7 | ✅ 928c6c1 |

## 阶段验收（R1-R7，03 收官时填）

| 条目 | 内容 | 结论 | 证据 |
|---|---|---|---|
| R1 | 阶段 0 处置六项 + 抽样冒烟 + 🟡7 更正 | PASS | 1f0dff4；body.spec 8/8 |
| R2 | T20 spec 先证红 + 用户冒烟路径入清单 | PASS | body.spec.tsx 12 例（2 聚焦） |
| R3 | T21 四面 spec（坐标/绑定/条目/交互） | PASS | menu 5 + electron-frame 1 + controller 1 + body 2 |
| R4 | T22 注册零抛错/逐字段/收窄 catch/降级矩阵 | PASS | apply.client.spec 9 例；evidence/T22 |
| R5 | T23 host Config+门控+行/依赖断言+ADR 附注 | PASS | host 3 + settings 6 + manifest 依赖断言 |
| R6 | T24 死键清/纯函数/gate 三检含负向 | PASS | gate-i18n.spec 7 例 + translate.spec 3 例 |
| R7 | T25 token 清单+规程+追认+白名单守卫 | PASS | evidence/T25；styles.spec 8 例 |

## 风险

- T21 坐标 guest 语义（zoom=1 假设）→ 用户冒烟⑥核对项
- 文案 gate 提取器覆盖面以现存两形态为界（新形态扩展白名单）

## 技术债（台账）

| 债务 | 等级 | 归属 | 依据 |
|---|---|---|---|
| L-1 shadow DOM 注入保真未覆盖 | 🟢 | P5/T54 | 定稿§7 FR-R6 |
| L-3 UA 共享 partition 实测 | 🟢 | T40 | 定稿§7 FR-R3 |
| ~~L-4 快捷键 catch 宽度~~ | ✅ **Session 03 T22 清偿关闭**（catch 收窄四前缀+未知 rethrow，shortcuts.ts:7-17,73） | — | Session 01 阶段 5 起 |
| L-7 ui-primitives 传递依赖追装 11 个 | 🟢 | P5/T54 清理（删除属高危命令待批；测试 mock 化后多数非必需） | Session 02-b T14b |
| L-8 持久化读回 restoreTarget.url 直达 window.open 不复验（低危：写入已门控，仅本地篡改可注入） | 🟢 | P3/T34 同 PR（修法：external 打开前过 parseBrowserAddress） | Session 03 阶段 5 D-1 |

## 已验锚点（台账）

| 锚点 | 所在 commit | 验证来源 |
|---|---|---|
| 抽样冒烟 body.spec 8/8（增量采信链 76/76 之上） | 6d0954c | Session 03 阶段 0 |
| 全量 vitest 17 文件 109 例 + 四命令/gate exit 0 + 工厂冒烟（唯一责任点） | 9d6cca5 | Session 03 阶段 4 独立亲跑 |
| 安装副本 lib/client.js、lib/index.js 与本地构建逐字节一致；@0.1.0-alpha.7；insert 行在位（包内 bundle 层，ADR-0001 机制） | 928c6c1 | Session 03 阶段 5 独立 cmp |
| 工厂 apply(假 ctx) 全程不抛且注册完整（3 快捷命令/locale/tab type/settings.section+whileServed/双 seat/8 effect 标签） | 928c6c1 | Session 03 阶段 5 独立 |
| 四串纪律零混用 / client bundle 纯度（require 全集⊂baseline）/ 三 ADR 零漂移 | 9d6cca5 | Session 03 阶段 5 独立 grep 对照 |
