# ⑥ 接管审核报告（阶段 5 汇总）

- 对象仓：`/Volumes/IPFSJK/Zcode/dsh-browser-plus`（beta.16）；审核日：2026-12-09
- 执行 Agent：ZCode 主会话（规划期 3 独立 Explore Agent 报告 + 宿主仓 tags 定向取证）；审核 Agent：见交叉验证行
- ②–⑤ 清单计数：概况事实 11 条（见 ②）；缺口 **P0 1 / P1 3 / P2 5 / P3 1 / review 7**；风险 4 条（review 计数对账：初筛 7 项 review 全映射入表——G-11←runtime dep、G-12←entry name、G-13←bundle.patch 数组形态、G-14←patch 禁用行、G-15←无 locale、G-17←client 半构建覆盖、G-08←tag 漂移〔核实后按 versioning §1a 升档 P2〕）
- 基线：clone 规程 388/388 + typecheck/lint/build/gate:bundle 全绿（②）；秘密扫描零命中

## Top 阻塞

**P0-1（本次接管动因）：宿主 0.2.2-rc.5 原语断代 → 三个用户可见回归**

| # | 现象（用户截图） | 根因（实证） | 证据 |
| --- | --- | --- | --- |
| Bug① | 页面右键菜单贴窗口左/右边缘，不在鼠标附近 | 宿主 rc.5 `Menu` 原语**删除 `getAnchorRect` prop**；插件 `BrowserPlusBody.tsx:528-538` 的鼠标坐标锚点被静默忽略，回落锚定到隐形 `<span aria-hidden/>`（面板流式布局端点） | 宿主仓 `git show dsh-v0.2.2-rc.5:packages/client/ui-primitives/src/Menu.tsx`（rc.2 有 rc.5 无）；新 API=`anchorPoint`+`contextual` |
| Bug② | 收藏 URL 悬停卡大的大、小的小 | 悬停卡=宿主 `Tooltip` 原语（`width:max-content`/默认上限 50vw，内容 1-4 行驱动→长 URL 可达半视口宽）；rc.5 气泡 CSS 重构（max-width 施式 `min(50vw,calc(100vw-24px))`+max-height/overflow、placement 模块新增、气泡定位算法变更）致观感漂移。`maxWidth`/`gap` prop **rc.2 已有**（rc.5 新增的是 focusDelayMs/onlyWhenClipped）；统一上限走 maxWidth 是两版宿主均支持的正道，仓内 Settings:44 已有 `maxWidth={320}` 先例 | 宿主仓 Tooltip.module.css/Tooltip.tsx/tooltip-placement.ts 两 tag diff（交叉验证 F1 勘正） |
| Bug③ | 书签管理弹窗边框/尺寸不一 | 插件 cssText 散落 magic number（400/110/170/34px、.5px、16+depth*20）× 宿主 Input/Button 原语 × 99 处 `var(--dsw-*)` 无本地 fallback；宿主 Menu.module.css 两版 diff 236 行（菜单排版/间距面变更）+ MenuSurface 过渡动画面变更（dense/compact **rc.2 已有**，非本窗口新增——交叉验证 F2 勘正），插件自绘样式与原语新度量失配直穿 | 样式 Agent 报告；宿主 Menu.module.css diff 236 行 |

**断代为何两层不可见（测试盲区，风险 R-1）**：devDeps 钉 0.2.0-rc.2 旧类型（typecheck 不报）+ spec 对 Menu/Tooltip 全 mock（运行时不测）。`electron-frame.spec.ts:57-65` 用假件钉死 E-7 H1 坐标语义。

## 缺口表（并入机械初筛）

| id | 级 | 缺口 | 来源 | 整改 |
| --- | --- | --- | --- | --- |
| G-01 | P0 | 三回归（上表） | 用户+取证 | R22-2/3/4 |
| G-02 | P1 | devDeps 17 项 dsh 家族钉 rc.2 线（16×0.2.0-rc.2 + dsh-util-code-language 0.1.7-rc.2）< 宿主 0.2.2-rc.5（typecheck 锚旧，断代隐形根因） | 初筛 compat（F4 勘正措辞） | R22-1 |
| G-03 | P1 | 无 git remote（OIDC/溯源前置缺失） | 初筛 git | 裁定 D-2 |
| G-04 | P1 | 无 .github/workflows（发布链缺失） | 初筛 inventory | 裁定 D-2 |
| G-05 | P2 | peer `@deepseek-ai/dsh-app-boot ^0.2.0-rc.2` 按 semver 预发布元组规则不收容 0.2.2-rc.5；且该 peer 无 devDep 镜像（typecheck 锚空） | 初筛 compat+人工核 | R22-1 |
| G-06 | P2 | 无 packageManager 字段 | 初筛 | R22-1 |
| G-07 | P2 | license: MIT 但无 LICENSE 文件 | 初筛 | R22-5 |
| G-08 | P2 | tag v0.1.0-beta.1 与 package.json 0.1.0-beta.16 版本线不一致（versioning §1a） | 初筛 git | 裁定 D-3 |
| G-09 | P2 | 无 repository 字段（TP/provenance 前置） | 初筛 | 裁定 D-2 |
| G-10 | P3 | 空 catch 9 处（url.ts:38、clear-site.ts×6、providers.ts:107 等） | 初筛 quality | 逐处核（清理路径静默容错为主，补命名注释） |
| G-11 | review | `@deepseek-ai/dsh-typert-protocol` 入 dependencies（运行时钉版）——manifest.spec 有「钉死」断言，疑为格式守卫有意钉版 | 初筛 | 核 ADR/测试注释后记「已核实记录」或升档 |
| G-12 | review | entry 无 `name` 导出（bundle 行承载身份，生产已跑） | 初筛 | 记「已核实记录」 |
| G-13 | review | `dsh.bundle.patch` 为数组形态 `["./cordis.patch.yml"]`（模板为字符串）——**已核实关闭**：宿主 `packages/boot/app-boot/src/profile.ts:59-61` 在 rc.2 与 rc.5 双 tag 均显式接受 string→[x] 与数组两种形态 | 初筛 + 交叉验证 F5（宿主双 tag 亲证） | 已核实记录 ✓ |
| G-14 | review | patch 禁用官方 `ui-sidebar-browser` 行——**ADR-001 在档=有意偏离** | 初筛 | 已核实记录 ✓ |
| G-15 | review | 无 locale/*.json（插件列表回退 package.json name/description；i18n 走编译进 bundle 的 locales.ts） | 初筛 | 记「无卡面=现状即可」，可选后续增强 |
| G-16 | review | 治理文档三处异常：plan-020 文件名日期 10-20 vs 内容 10-12；STATUS 台账 30 行双管道错乱；E-7「alpha.10 复测待确认」未回填 | 探索报告 | R22-5 |
| G-17 | review | client 半构建/检查覆盖面（package.json 无 `build:client`/`typecheck:client` 具名脚本）——**已核实**：`scripts/build.mjs` 产出 lib/client.js（build 脚本内含 client 步骤）、`tsc --noEmit` 覆盖含 src/client 的全仓；无缺口，具名脚本留作未来接 CI 时的可选改进 | 初筛 engineering（交叉验证 F3 对账补入） | 已核实记录 ✓ |

## 风险清单

- R-1 测试盲区：宿主原语 mock + 旧类型 devDeps 双层遮蔽断代（G-02 修复后 typecheck 可见，mock 镜像新契约在 R22-2 一并修）
- R-2 E-7 H1 坐标语义（Electron 44 未变，理论仍成立）需真机复证——`bp-debug-menu=1` 证伪通道在，按 E-7 四要素协议回填
- R-3 `--dsw-alias-*` token 99 处引用无本地 fallback：宿主改名即静默失效（本次 rc.2→rc.5 实测 token 面稳定，记观察不整改）
- R-4 42 个 tgz 堆积仓根（gitignored）——发布前清理归档（低优，挂账）

## 交叉验证结论

- **PASS-WITH-FINDINGS**（2026-12-09，独立交叉验证 Agent `agent_507067f5`）：约 30 项判定物抽查绝大多数精确命中（433 行 diff/1769 提交/99 token/388 用例分毫不差），16 条缺口无一虚列、定级无擅自升降；发现 2 处证据表述写反（maxWidth/gap 与 dense/compact 误记为 rc.5 新增）+ review 计数对账缺口 1 项（G-17 已补入）+ ⑥:50 预填结论与实测矛盾——**四项必改已于同日回改本报告**（Bug②/Bug③ 行、G-02/G-13、计数行与 G-17、本结论行）。另附利好：G-13 依宿主 profile.ts:59-61 双 tag 亲证直接关闭；R22-1 验收补 manifest.spec 钉版断言同步项（F6）。

## 待用户裁定项

| # | 一句话 | 选项 | 默认建议 |
| --- | --- | --- | --- |
| D-1 | 宿主版本策略（单目标 0.2.2-rc.5 vs 双版本兼容） | A 单目标 / B 双版本 | **A**（B 需运行时探测分支+测试面翻倍） |
| D-2 | 发布链路（远端/CI/repository 字段） | A 本次本地收口 / B 一并建链 | **A**（发布需用户终端 Touch ID；建仓属外部动作） |
| D-3 | 版本线（tag 漂移处置） | A 修复轮走 beta.17、版本线在 M-P5 收口时四方一致对齐 / B 现在补 tag | **A**（版本门在推送时，不盲动 tag） |
| D-4 | G-11 typert-protocol 钉版定性 | A 维持有意钉版（补 ADR 注记） / B 迁 peer | **A**（格式守卫，manifest.spec 已钉） |

## 下一步

阶段 6 裁定（ruling-record）→ 阶段 7 dev-plan（R22-1..5，见 dev-plan.md）→ 逐项 TDD 整改 → 六门+真机装版验证 → 复盘沉淀（E-12）。
