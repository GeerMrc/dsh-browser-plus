# 裁定记录（阶段 6 · 用户裁定）

- 对象仓：`/Volumes/IPFSJK/Zcode/dsh-browser-plus`；裁定日：2026-12-09
- 审核会话标识：执行 = ZCode 主会话（规划期 3 Explore Agent + 宿主 tags 取证）；交叉验证 = 独立交叉验证 Agent（`agent_507067f5`，2026-12-09，结论 **PASS-WITH-FINDINGS**：4 项必改已同日回改 ⑥ 报告——Bug②/Bug③ 证据表述勘正、review 计数对账补 G-17、G-13 依宿主双 tag 亲证关闭、R22-1 验收补 manifest.spec 断言同步项）⑥ 报告：`takeover-report.md`
- 输入报告待裁定项：4 条（D-1..D-4）

## 裁定方式与证据

用户于 2026-12-09 经 ZCode 计划批准（ExitPlanMode approve）整体批准接管计划，计划文本**显式载明**四项默认建议（对齐 0.2.2-rc.5 单目标 / 全量接管 / 样式跟随宿主新原语 / 本次本地收口）并声明「未决裁定默认值按推荐默认推进，阶段 6 正式裁定时可改」。计划批准即本表裁定证据；用户此后任何时点可推翻单项，届时回写本表并按接管程序处理回滚/挂账。

| # | 裁定项 | 选项 A | 选项 B | 用户结论 | 依据 / 备注 |
| --- | --- | --- | --- | --- | --- |
| D-1 | 宿主版本策略 | 单目标 0.2.2-rc.5（devDeps/peer 全升+新 API） | 双版本兼容（运行时探测） | **A**（计划批准） | R22-1/R22-2 据此执行；npm 18 包 0.2.2-rc.5 齐备已核 |
| D-2 | 发布链路（远端/CI/repository 字段） | 本次本地收口，发布链另立专项 | 一并建 GitHub+CI | **A**（计划批准） | G-03/G-04/G-09 挂账至发布专项；建仓属外部动作须用户先行 |
| D-3 | 版本线（tag v0.1.0-beta.1 漂移） | 修复轮走 beta.17，版本线四方一致在 M-P5 版本门对齐 | 现在补 tag | **A**（计划批准） | 版本纪律：不盲动 tag；G-08 挂账 |
| D-4 | typert-protocol 运行时钉版定性 | 维持有意钉版（manifest.spec 已钉；补 ADR 注记） | 迁 peer | **A**（计划批准） | devDep 镜像与 dependencies 同版同钉，typecheck 保真 |

## 只读纪律解除白名单

- `package.json` + `pnpm-lock.yaml`（R22-1 依赖对齐与 packageManager；R22-5 无关不动）
- `src/client/view/BrowserPlusBody.tsx`、`src/client/view/BookmarkManager.tsx`、`src/client/view/styles.ts`、`src/client/browser/menu.ts`（R22-2/3/4）
- `tests/browser/body.spec.tsx`、`tests/browser/menu.spec.ts`、`tests/browser/electron-frame.spec.ts`、`tests/browser/styles.spec.ts`（R22-2/3/4 假件镜像与断言）
- `tests/manifest.spec.ts`（R22-1 钉版断言随版本对齐同步）
- `LICENSE`、`README.md`（新建，R22-5）
- `docs/STATUS.md`、`docs/error-log.md`、`docs/plans/2026-10-20-020-*.md`（文件名或脚注）、`CHANGELOG.md`（R22-5 治理修正 + 各项收尾补记行）
- `docs/takeover/2026-12-09/*`（本目录产物回填）、`docs/sessions/`、`docs/evidence/`（新证据与 session-07 记录）
- 未列入：`cordis.patch.yml`、`src/` 其余文件、`.github/`（不存在，维持）

### 伴生改动追加（R22-1 执行中，2026-12-09）

1. **typert-protocol 运行时钉版随宿主线 0.2.0-rc.2→0.2.2-rc.5**（`package.json` dependencies+devDependencies、`tests/manifest.spec.ts` :48-49 断言）。因果：R22-1 升 dsh-api-remotes→api-gateway@rc.5 后，ClientRemote 的命名空间 map 消费 typert-protocol@rc.5 类型；根级 node_modules 单版本解析使「deps 钉旧+devDeps 用新」不可行（split 实测 install 不落位），declaration merging 落不到 rc.5 接口 → remote-translate.ts:157 红。D-4 实质保留：解析可靠性理由不变、exact-pin 形态不变；协议 rc.2→rc.5 为纯增量（656 插入/基面保留，宿主仓 tags diff 亲证），wire 契约仍由 remote-descriptors.spec 钉死。D-4 表述按本条勘正。

## 挂账项处置

- G-03/G-04/G-09（远端/CI/repository）：责任方=用户+发布专项 session；回看节点=M-P5 版本门（推送前）
- G-08（tag 漂移）：责任方=M-P5 收口 session；回看节点=版本门四方一致检查
- R-4（42 tgz 堆积）：发布前清理归档；回看节点=M-P5

## 整改终态达成

- 2026-12-09 回填（**4/4 步达成**）：① 初筛缺口核销——G-01（三回归）/G-02/G-05/G-06/G-07/G-16 已整改（R22-1..5）；G-03/G-04/G-08/G-09 挂账有主（D-2/D-3→M-P5）；G-10 空 catch 记 P3 观察（清理路径容错为主，url.ts:38/providers.ts:107 已带注释）；G-11..G-17 已核实记录 ✓ ② 补装验证全绿——LICENSE/README/packageManager 落地，六门 392/392 ③ `typecheck+build+test` 门序绿 ④ **beta.17 装版完成**（用户退出应用授权 → bump/build/pack/冒烟 → dsh plugin add → cmp 三态合一逐字节 + 装运特征亲验〔anchorPoint×2/getAnchorRect×0〕+ 重启存活）+ release 提交（lockfile 随 fix 提交 497af5f）。阶段 4 独立回顾审核（NEEDS REVISION 两必改）已吸收。剩余：用户冒烟三场景（session-07 复验清单）。
