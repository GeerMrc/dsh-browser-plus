# R25 执行计划归档（宿主 0.3.0-rc.1 适配轮，2026-12-16）

> 二次审核 S-3 吸收项：计划全文归档备三审。批准文本 = 用户 2026-12-16 经 ZCode 计划批准（ExitPlanMode approve）。

## 任务清单（R25-1..6 + 门3-6）

| # | 任务 | 验收 | 状态 |
| --- | --- | --- | --- |
| R25-1 | 准入声明：package.json 加 `engines.dsh: ">=0.3.0-rc.1 <0.4.0"`、peer dsh-app-boot 同区间、cordis peer/devDep `~4.2.0`/4.2.0；manifest.spec 钉子同步（peer 区间断言 + engines.dsh 断言） | semver 双值断言过（rc+stable+负控）；manifest.spec 绿 | 见 CHANGELOG |
| R25-2 | 依赖对齐：devDeps 18 项 dsh 家族 + typert 双处 → 0.3.0-rc.1；react/react-dom → ^19.3.1；@types/react* → ~19.3 | install 过；typecheck 红清单落档（=类型面断代实证）后全消 | 同上 |
| R25-3 | models-remote：`remote.session.modelCatalog()` → `remote.models.catalog()` + **inject 键 `remote.session`→`remote.models`**（F-2）；apply.client.spec 假件同步 | 假件红→绿；冒烟点名模型下拉 | 同上 |
| R25-4 | 类型面修复：typecheck 红项逐修（React19 类型面/useTheme 等）；值导入 root 拼写保留（F-1 债登记，typecheck 零红不迁 /client） | typecheck 0 错 | 同上 |
| R25-5 | 六门全量回归（React19 下 394 基线，契约同步红绿留证） | test/typecheck/lint/build/gate:bundle 全绿 | 同上 |
| R25-6 | bump 0.1.0-beta.20 → pack → ModuleLoader 工厂冒烟（id/产物/R22-R25 特征） | 冒烟全过 | 同上 |
| 门3 | 沙箱：DSH_HOME=mktemp 隔离 → add 装入 → --dump-config 行存在 + 无 skipping/warning → 泄漏三查 → 删 | 全过 | 同上 |
| 门4 | 生产：用户退应用 → add beta.20（合并 R23/R24/R25）→ cmp 三态 → 重启 → 插件页「运行中」→ 冒烟六场景移交 | 用户确认 | 同上 |
| 门5-6 | E-13 四要素/CHANGELOG/STATUS/session-08 + 独立交叉验证 + 终报 | 审核过 | 同上 |

## 探索证据索引（2026-12-16 双路 Explore Agent 报告要点）

1. **宿主断代声明读取**（78 条全读）：区间 v0.2.3-alpha.1..4 + v0.3.0-alpha.1；无 v0.3.0-rc.1 目录（rc.1 相对 alpha.1 无新增）；关键源码亲证：Menu.tsx anchorPoint/contextual 幸存（:208-211/:249）、Tooltip maxWidth 幸存（:83）、platform.ts PLATFORM_MODULES 零变更、plugin-compatibility.ts engines.dsh 独裁（:58-60）、vendored cordis 4.2.0、ui-primitives/typert-protocol/app-boot 包版本=0.3.0-rc.1、web-app cordis.patch.yml ui-sidebar-browser 行在（:373-374）且含三 immediately 行（:313-320）。
2. **插件侧命中扫描**（七节）：准入门判定拒装；inject 零命中（四键声明+惰性式合规）；React18 残留零命中；原语消费面全表（Menu/Tooltip/Button/Input/Switch/SegmentedControl/Icons）；BASELINE 9 项；typert 消费面；localStorage 键与假件清单。
3. **二次审核**：PASS-WITH-FINDINGS——必改 F-1（值导入 5 处漏记：definition.ts:6/BrowserPlusTitle.tsx:4/BookmarkManager.tsx:9/BrowserPlusSettings.tsx:4/BrowserPlusBody.tsx:15）+ F-2（inject 键迁移+惰性失败路径）；建议 S-1（BASELINE 条件句）/S-2（文件名勘正+归档）/S-3（计划归档）——全部吸收。
