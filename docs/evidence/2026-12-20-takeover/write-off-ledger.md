# 整改终态门 · 第①步核销台账（2026-12-20）

初筛复跑：`legacy-diagnose.mjs --root .` **exit 0**（零 P0/P1/P2；余 review 项逐条处置如下）。**订正（2026-12-20 晚，发布链复盘轮）**：该 exit 0 系管道吃码假绿——`node … | tail` 形态下 `$?` 取的是 tail 的退出码；真实复跑 **exit 1**：P1 = B7 引入的 `src/client/index.ts` 头注含包名 token 字面量（文句型用法，出货产物 lib/client.js 零命中——纯树面），已当场修复（措辞改写，不再含 token 字面量）；P2 = devDeps 锚 rc.1 低于宿主探测值（裁定「同线零命中不升」设计内，与 subagent/mm 仓基线同型）；P0×2 仅在套件钉旧宿主 0.2.2-rc.5 口径下出现（本仓 engines 面向 0.3.x 线，设计内）。教训：**终态门退出码必须脱离管道单独取**（`node … > out.txt; echo $?`），四要素归 error-log E-15 同批复盘。

## 初筛原 findings 三态核销

| 原发现（级） | 三态 | 证据 |
| --- | --- | --- |
| P1 no git remote | 已修（半）+ 挂账（远端本体） | B7 补装 CI/release workflows；GitHub 远端创建属 Phase C 外向动作（用户闸口），初筛复跑已不报（repository 字段在场） |
| P1 no release automation | **已修** | `.github/workflows/{ci,release}.yjs`（B7 提交 67a9b31） |
| P2 no repository field | **已修** | package.json repository/bugs/homepage → GeerMrc/dsh-browser-plus |
| P3 empty catch ×11 | **已核实记录**（有意 best-effort） | takeover-report P3-1 逐条核实（url/providers/clear-site/controller 注释背书） |
| review typert 运行时钉版 | **已核实记录** | ADR-006 + manifest.spec:54-61 双断言 |
| review client 构建覆盖命名 | **已核实记录** | 自定义 build.mjs（esbuild 工厂 + gate-bundle 产物断言）；CI 直接跑 `pnpm run build`/`gate:bundle`，无 `build:client` 命名需求 |
| review entry 无 name 导出 | **已修** | B4 `export const name = 'dsh-browser-plus'`（src/index.ts） |
| review tag↔版本失同步 | **挂账（ruling 6）** | 历史 tag v0.1.0-beta.1 保留本地永不推送；v0.1.0 发布时四方一致对齐（Phase C2 版本门） |
| review ui-sidebar-browser 禁用 | **有意偏离（ADR-001，ruling 2 维持）** | B10 真机补对称验证 |
| review dsh.bundle.patch 数组 | **已核实记录** | 宿主 `app-boot/src/profile.ts:55-61` 接受 string\|string[] |

## 复跑新增 review 项处置

| 项 | 处置 |
| --- | --- |
| entry 无 inject 列表（host 半） | 有意：apply 全程 `ctx.inject` 惰性（无激活期属性访问），Cordis 合法形态；不补显式 `[]`（与 ADR-006 注入模式一致） |
| README 语言集不对称（zh vs locale zh+en） | 有意：README zh-only，en 面由 plugin-page 双语卡承载（B6）；zh-only 代价已由 locale/en.json 消除（列表标题/描述不再回退） |
| locale 文案对账清单 | 已完成：B3 六处过期文案修正 + B6 双语卡成文（对账输入=README 功能段+实测行为） |
| client bundle id computed | 已核实：build.mjs 读 package.json name（B7），求值=`@maricgeer/dsh-browser-plus`；gate-bundle 动态断言钉死 |

## 深审/交叉验证清单核销（S1–S9）

S1×3 已修（B1a/b/c，红→绿测试）；S2 死代码已修（B2，裁定 5 修正 14→2 伴生注记在档）；S3×3 已修（B3）；S4 debug 后门已修（B2，裁定 9）；S5 并入 B1c；S7×3 已修（B4）；S8#17 自造错误形状维持（RemoteError 侧 typed 完备，客户端本地形状为 ADR-006 生态形态，记录不升）；S8#18 已修（B5 可达性类）；S8#19 已修（B4 aria 键）；测试缺口 5 项随修随补（B1 三项 + viewport 通道测试 + i18n 死键捕获）。
