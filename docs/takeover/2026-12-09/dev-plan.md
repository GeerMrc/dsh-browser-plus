# ⑦ 接管开发计划（Session 07 接管轮，裁定后动仓）

> 输入：ruling-record.md + ⑥ 缺口表。来源：2026-12-09 接管规划（已获用户计划批准；四默认值 A/A/A/A 与裁定项 D-1..D-4 对应）。
> 纪律：逐项 TDD、禁批量；每项=红→绿→独立审核留证据；Conventional Commits、禁 git add -A；装版高危命令先报备。

## 整改段（R22 系列）

| 任务 | 描述 | 验收 | 依赖 | 类型 | 裁定引用 |
| --- | --- | --- | --- | --- | --- |
| R22-1 依赖对齐 | devDeps：16 项 0.2.0-rc.2→0.2.2-rc.5 + `dsh-util-code-language` 0.1.7-rc.2→0.2.2-rc.5（npm 与宿主 rc.5 双证其 0.2.x 线，交叉验证 F4 的「沿 0.1.7 线」据此勘正）；**typert-protocol 双处维持 0.2.0-rc.2 钉版**（D-4=A）；peer `dsh-app-boot ^0.2.2-rc.5` + devDep 镜像补齐；加 `packageManager` 字段；同步更新 manifest.spec 钉版断言（:42 ui-settings→0.2.2-rc.5；typert 断言不动，补 D-4 注释） | `pnpm install` lockfile 刷新；`pnpm typecheck` 的红清单=断代面（预期 Menu getAnchorRect 报错）落档；typecheck 最终绿在 R22-2 后 | — | 整改 | D-1=A/D-4=A |
| R22-2 Bug① Menu 迁移 | `BrowserPlusBody.tsx:528-538` 弃 `getAnchorRect` → `anchorPoint={{x,y}}`+`contextual`（`anchor` prop rc.5 仍必填，保留隐形 span——实现为准）；starPicker/viewport 下拉核对新契约；spec 假件**镜像 rc.5 契约**（mock 接受 anchorPoint 并回显）；真机 `bp-debug-menu=1` 复证 E-7 H1（四要素协议） | 新契约用例红→绿；旧 getAnchorRect 引用仓内清零；真机 raw/clamped 输出落 evidence | R22-1 | 整改 | D-1=A |
| R22-3 Bug② 悬停统一 | 四处 Tooltip（Body :442/:468/:483 + Manager :87-89）传 `maxWidth={320}`（仓内先例 Settings:44 同值；宿主惯例 300-360 区间）；保留 R15 按字段分行 | styles.spec/body.spec 钉 maxWidth 断言；真机截图悬停卡宽度一致 | R22-1 | 整改 | 计划批准 |
| R22-4 Bug③ 管理器统一 | `.bp-manager*` magic number 对照 rc.5 原语度量重校；styles.ts 建**尺寸常量层**；menu.ts 定位估计接同一常量；缩进 inline style 常量化；刻度表回写 evidence/T25 | 常量层单点定义、样式与定位共用；styles.spec 钉死；真机截图管理器行高/边框一致 | R22-1 | 整改 | 计划批准 |
| R22-5 合规补装 | LICENSE（MIT）；README.md（对外分发面）；治理三异常修正（plan-020 文件名/STATUS 30 行/E-7 回填注记）；G-11 钉版 ADR 注记 | gate:bundle 白名单含 LICENSE/README；文档 diff 人工核 | — | 整改 | D-4=A |

## 收口段（本 session 尾）

- 六门全绿 + 真机装版 beta.17（cmp 三态合一+重启存活）+ 用户冒烟三场景
- E-12 沉淀 / CHANGELOG / STATUS+台账 / session-07 记录 / 接力指令
- M-P5 收口准备清单移交（版本线对齐 G-08 在版本门时处理，裁定 D-3=A）

## 新能力段

- 无（本次全为整改+回归修复；后续增强走 SPEC 门）

## 整改终态门（legacy-audit §2 末）

初筛归零+核销台账 → 补装验证全绿 → `pnpm typecheck && pnpm build && pnpm test` 门序 → 工作树干净+lockfile 提交；达成后回填 ruling-record。
