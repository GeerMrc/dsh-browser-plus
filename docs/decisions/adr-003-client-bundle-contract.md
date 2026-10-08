---
title: ADR-003: client bundle 自建契约
status: accepted (2026-10-08)
date: 2026-10-08
type: feat
origin: 定稿计划 v1.0 ADR-0003
---

# ADR-003: client bundle 自建契约

## Status
accepted（2026-10-08）

## Context
官方 tsdown client preset（packages/client/tsdown.client.ts）不可从 npm 获得；仓内 purity gate 不适用出仓产物。

## Decision
- 产物钉死 `lib/client.js`（exports['./client'] 指向）。
- CJS 闭包工厂 `window.__ModuleLoader__.load({id:<包名>, factory:(require)=>{...}})`；**唯一正本 = npm tarball 0.2.0-rc.2 发布物 lib/client.js**（比较规则：逐字节→仅构建器空白差异降级"规范化+AST 等价"，差异明细入证据）。
- 运行时 require 仅限 baseline 9 specifier 整串精确匹配：react、react/jsx-runtime、react-dom、react-dom/client、@deepseek-ai/cordis、@deepseek-ai/dsh-client-store、@deepseek-ai/dsh-client-ui-slots、@deepseek-ai/dsh-client-ui-primitives、@deepseek-ai/dsh-client-ui-dockkit；其余内联；跨包仅 type-only import（构建期擦除）。
- 自带 purity 自检 gate（产物断言）；同一包名只允许一个 Loader 行。

## Rationale
ground truth 单源化消除"tsdown 源 vs 产物"双源矛盾（阶段 2 审核阻塞项 B2-1 修正）。

## Consequences
- 正面：契约客观可断言。
- 风险：DSH 升级改工厂格式 → FR-R5 checklist 跟踪。
