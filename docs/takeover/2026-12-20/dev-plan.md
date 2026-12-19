# Dev plan — dsh-browser-plus 接管整改与首发（2026-12-20 裁定后）

> 输入：ruling-record.md（10 项裁定）+ takeover-report.md 缺口清单。
> 执行纪律：逐项 100% + 可验证证据；TDD（先红后绿）适用于行为改动；禁 `git add -A`；Conventional Commits；每任务一证据位 `docs/evidence/2026-12-20/`。

## 整改段（裁定核销）

| ID | 任务 | 验收判据 | 依赖 | 类型 | 裁定 |
| --- | --- | --- | --- | --- | --- |
| B0 | 拆分提交 beta.21/22 遗留：①fix(r26) ②fix(e14) ③chore(release) 记账 ④chore(takeover) 本轮档案 | 四笔提交各自 `git diff --cached --stat` 核对内容；工作树净（除进行中任务） | — | 整改 | 1 |
| B1a | viewport 渲染门修复（BrowserPlusSettings.tsx:340,351 以 viewport 节为门）+ 「form 缺 translate 节」测试 | 新测试先红后绿；`pnpm test` 全绿 | B0 | 整改 | — |
| B1b | 设置订阅 effect 化 + 卸载语义（src/client/index.ts:96-116 三订阅） | 卸载断言测试；apply.client.spec 扩展 | B0 | 整改 | — |
| B1c | remote-translate 注册竞态+吞错修复（:152-161） | rejection 路径测试（warn 落点断言）；竞态注释 | B0 | 整改 | — |
| B2 | 死代码清理：autoTranslateOnLoad（Config+RESET）、sandbox 接缝、isolated 参数、clampFlyoutRect 收敛（BrowserPlusBody.tsx:87 复用 metrics 常量）、debug 后门移除 | grep 零残留（autoTranslateOnLoad/sandboxEnabled/bp-debug-menu）；styles.spec 对齐；全门绿 | B1* | 整改 | 3/9 |
| B3 | 文案/文档对账：locale 6 处过期文案（zh3+en3）、README 兼容段/用例数(395 实跑)/patch 行为描述、definition.ts 误导注释、lint.mjs:2 注释收窄 | gate-i18n 绿；README 与 engines/实测一致；用例数三方统一为 vitest 实跑口径 | B2 | 整改 | — |
| B4 | 结构优化：provider 联合单源化（5 处→TranslateProviderId）、孤儿 JSDoc×4、providers.ts:325 具名并发、aria-label 语义键、entry 补 `export const name` | typecheck/test 绿；grep 字面量联合仅剩定义处 | B3 | 整改 | — |
| B5 | tunables→Config（仅可达性类）：探测超时/探测缓存/并发（google/edge/llm）入 volatile Config；README 配置速览键同步 | Config schema 新字段+默认值=现常量；settings.spec 扩展；manifest.spec 不回归 | B4 | 整改 | 4 |
| B6 | 详情页四件套：docs/plugin-page.{zh,en}.md + locale/{zh,en}.json；package.json files+exports(./locale/*.json)；manifest 测试联动 | npm pack 白名单含两卡+locale；package-meta 断言过；卡片 16–22 行 zh/en 结构对等 | B4 | 整改 | — |
| B7 | 发布链标准化：改名（package.json name→@maricgeer/dsh-browser-plus、patch insert name、build.mjs PKG_ID、README、tsconfig paths、测试断言、ADR-004 修订）；repository+description 核对；.github/workflows/{ci,release}.yml + release-preflight/scan-secrets 复制；.gitignore 补 .env；CHANGELOG 接管条目 | 三腿=新包名逐字；preflight --tarball 绿（占位符/治理文档排除）；ci.yml 步名与仓内脚本对齐；Actions 本地语法自检 | B6 | 整改 | 0 |
| B8 | （A4 零命中→无适配项）登记审计结论：STATUS/技术债注记 rc.4 零漂移 | STATUS 挂账注记在档 | B7 | 记录 | 计划裁定③ |
| B9 | 整改终态门四步：①legacy-diagnose exit 0 + findings 核销台账 ②补装验证全绿 ③typecheck&&build&&test ④工作树净+lockfile 提交 | 四步证据落 evidence/ | B7/B8 | 门 | — |
| B10a | 沙箱 smoke：隔离 DSH_HOME，plugin add tarball → dump-config 断言行/disabled 语义 → remove + 泄漏三查 | 命令输出在档；家目录零新写入 | B9 | 验收 | — |
| B10b | desktop 生产装版 + GUI 冒烟（用户闸口）：插件页详情渲染/设置页/开关对称（禁用→官方 tab 恢复，裁定 2 补证）/功能冒烟 | 用户在场验收单；对称证据落档 | B10a | 验收 | 2 |

## 发布段（Phase C，外向动作逐项确认）

| ID | 任务 | 验收 |
| --- | --- | --- |
| C1 | gh owner 确认 → 建公开仓 → 推 main → required checks → Actions 启用+CI 绿 | 远端可达；CI run 绿 |
| C2 | 版本 bump 0.1.0 + CHANGELOG `## v0.1.0` 发布头同笔；版本门（独立 agent 八阻断+二软+四方一致）+ preflight v0.1.0 tag 面 | 版本门汇报在档 |
| C3 | npm 手动占位首发（用户交互终端+通行密钥；npm pack → preflight --tarball → publish --access public） | npm view 出现 0.1.0；shasum 一致 |
| C4 | TP 配置（用户网页；Workflow filename=release.yml、Environment 留空、勾 Allow npm publish）+ 2 天窗提醒 | TP 在档 |
| C5 | workflow 验证发布 v0.1.1（2 天内；发布门+用户终审→先 main 后 tag） | Actions 绿；GitHub Release；npm 0.1.1 三验 |
| C6 | 治理收口：STATUS M-P5 ✅、D-2/D-3 核销、session 记录、README npm 安装通道 | STATUS/CHANGELOG 一致 |

## 复盘段（Phase D）

汇报格式总结（任务 ID/状态/证据/审核结论/未完成项/技术债/下一步）；返工落四要素条目；ruling-record 完结标记。
