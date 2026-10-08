---
title: ADR-011: CSS 载体与注入决策（方案 C'）
status: accepted (2026-10-08, plan-003 阶段 2 审核)
date: 2026-10-08
type: feat
origin: plan-003 §决策事实 + L-5 关闭挂靠
---

# ADR-011: CSS 载体与注入决策（方案 C'）

## Status
accepted（2026-10-08，随 Session 02-b 计划包批准生效）

## Context
官方 ui-sidebar-browser 的样式面 = Browser.module.css（247 行 / 42 处 --dsw-* token / 1 条 :global 指针规则），经 tsdown 编译为 client bundle 内的**内联 CSS 字符串 + 固化哈希类名映射**，运行时由注入块创建 style 元素（`data-plugin`/`data-plugin-css` 属性），宿主 `claimStyles()`（packages/client/modules system.ts L71-81）在物化期清点认领。出仓项目无法复用官方 tsdown preset，需自选 CSS 载体方案。

## Decision
采**方案 C'**：自建 `src/client/view/styles.ts` —— `bp-` 前缀确定性类名映射 + 全量规则 cssText（官方规则文本移植，授权依据 ADR-0010「DSH 官方仓库只读产物为合法设计输入」——同 url.ts 语义移植先例）+ 一次性 style 注入 helper，注入对齐官方契约：style 元素设 `data-plugin="dsh-browser-plus"` 与 `data-plugin-css="<包名>/Browser.module.css"`，幂等由 DOM 查询守卫（与官方同法，宿主 claimStyles 可认领）。`:global(html:has([data-dockkit-pointer]))` 以**编译期展开形态**（裸 `html:has([data-dockkit-pointer]) .bp-webview`）写入。

## Rationale
- 产物形态与官方等价（内联字符串+映射），零构建管线改动（esbuild 原样打包）。
- 注入属性对齐宿主 claimStyles 契约，样式生命周期进入宿主 bookkeeping 而非野 DOM。
- tsdown 迁移（换管线重对齐工厂契约）与 postcss-modules（成本无增量收益）被排除。

## Alternatives Considered
### 方案 A: 迁移 tsdown —— 排除：为 247 行 css 重对齐整条构建管线的工厂契约风险不成比例。
### 方案 B: esbuild+postcss-modules 插件 —— 排除：中等成本，产物形态收益与 C' 等价。

## Consequences
- 正面：L-5 的 CSS Modules 决策点就此关闭；样式 token 一致性由 R1 自动断言（bp- 前缀全量类名 + token 家族）+用户视觉双确认。
- 已知限制：iframe 载体（BrowserNavigation+沙箱样式面）随 L-5 wontfix 永久豁免——desktop-only 产品线；沙箱类（sandboxOff/sandboxWarning）不移植。
