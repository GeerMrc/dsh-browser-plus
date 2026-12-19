# 门6 独立回顾审核结论 + E-14 热修吸收（2026-12-17）

## 门6 审核结论：PASS-WITH-FINDINGS

审核员：独立 Explore Agent（78 次取证，重跑 test/typecheck/lint/gate:bundle 四只读门）。所有实质声称交叉验证通过：410/410 亲跑复现、装版 beta.21+cmp 三态亲证、重启 PID 对应、门0 四必改全落地、根因 1-5 全落地、副作用扫描干净（工作树改动与预期清单完全一致，`.bp-settingSelect` 基础规则逐字节未动）。

## 发现处置表

| # | 级别 | 发现 | 处置 |
|---|---|---|---|
| F-1 | Low | 冒烟 18/18 与沙箱零警告为 ad-hoc 脚本未入库，不可独立复跑 | **挂账**（流程债）：下轮将工厂冒烟断言固化为 committed script |
| F-2 | Low | 28px 覆写缺 `box-sizing:border-box`（官方 InlineEditor 有），0.5px×2 边框使实际 29px、行算术漂 1px | **当场吸收**（beta.22）：覆写规则加 box-sizing；R26-3/F-2 钉子同步 |
| F-3 | Low | 基础 `.bp-managerTool:hover` 未包 `@media (hover: hover)`（新旧两种处理并存） | **当场吸收**（beta.22）：基础 hover 入媒体块；负断言钉死裸写不回归 |
| F-4 | Low | 书签栏/浮层文件夹名仍存 JS slice(0,10) 同型截断（范围外，02 取证未覆盖） | **挂账**：bar 短标签为 R11 决策+测试钉住的行为，与管理器标题不同语境；下轮小票统一 |
| F-5 | Info | 04 台账 build 产物名/数值小误标（171.6kb 实为 client.js ≈171.9KiB） | 04 已知；后续引用以 `ls -l` 实测为准 |
| F-6 | Info | Button mock 吞 icon prop，footer 左钮图标存在性无断言 | **当场吸收**（beta.22）：mock 透传 icon + IconPlusOutlineRegular mock 渲染标记 + 断言 |
| F-7 | Info | S08 收官后 STATUS 位置块漏刷一棒 | 已由本工作树自愈（现停在 09/beta.22）；流程提醒：收官即刷 |
| F-8 | Info | 文件夹行 + 钮（文件夹内新建）与 footer「新建文件夹」（根级）共用同一可访问名 | **挂账**：需新增 locale 键区分语义，下轮无障碍小票 |

## E-14 热修（用户报障「右侧大片空白占位」，2026-12-17）

- **现象**（截图）：弹窗被拉到 max-width:94% 上限（~93% 窗宽），内容列钉死 460px 靠左，头/脚拉伸全宽，中段右侧 ~65% 空白，滚动条悬在内容区右缘。
- **根因**：`.bp-managerPanel` 无显式宽度（shrink-to-fit），行内容固有宽参与面板定宽；R12 的 JS `slice(0,10)` 曾把标题最大内容宽钳在 ~140px 恰好不越界，R26-3 去截断后**长 URL 标题的完整文本参与固有宽计算**，最长一条直顶 94% 上限，body 仍 min(460,100%)=460 → 大空白。
- **修复（R26-8）**：面板显式 `width:min(${managerBodyWidth}px,94%)`（替代裸 max-width:94%），切断「行内容宽→面板宽」依赖；R23 已确认的 460 比例与窄窗行为不变。钉子入 styles.spec（R26-8 用例）。
- **预防**：改布局几何时必须同时考虑**固有尺寸链路**（shrink-to-fit/max-content），不只看渲染态；去 JS 截断类改动前先查容器是否有显式宽。

## beta.22 六门与验证

test **413/413**（R26 主轮 410 + R26-8/F-2/F-3 三钉 + F-6 断言，另 R26-3 钉随 box-sizing 前缀更新）· typecheck 0 · lint ok · build ok · gate:bundle ok · 沙箱准入 628ms + 接管标记在档 + 零警告 + 已删。产物特征亲验：`width:min(${M.managerBodyWidth}px,94%)` / `box-sizing:border-box;height:28px` / `@media (hover: hover){.bp-managerTool:hover{` 三标记在 bundle。
