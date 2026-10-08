---
title: ADR-001: 包内 bundle 层 patch 接管方式
status: accepted (2026-10-08, 计划期/Session 01 计划包批准)
date: 2026-10-08
type: feat
origin: 定稿计划 v1.0 ADR-0001（docs/plans/2026-10-08-000-origin-plan-frozen-v1.0.md §2）
---

# ADR-001: 包内 bundle 层 patch 接管方式

## Status
accepted（2026-10-08）

## Context
需要"安装即接管替换"官方 `ui-sidebar-browser`，且卸载可恢复；用户层 patch 会在桌面崩溃恢复时被 rename 备份。

## Decision
接管 patch 放包自身 `dsh.bundle.patch: ['./cordis.patch.yml']`（bundle 层，安装 append 到 bundles 列表末尾，晚于 web-app 层生效）。T00 落最小 insert-only patch（insert 自身行 + desktop 条件 disabled 表达式）；T02 追加 `- id: ui-sidebar-browser / disabled: true`（override 行**不带 name**——带错即静默跳过，vendor/include/src/index.ts:110-122）。

## Rationale
- 层序保证第三方层后到，override 前层行有效（profile-plugins.ts 追加语义）。
- 卸载/移除 bundle → 官方行自动恢复（双向可逆）。
- extension 带（缺省 priority）接管 builtin：即使官方行未被禁用，我们注册同 kind 也进 force。

## Alternatives Considered
### 方案 A: 只用 extension 带压栈、不禁用官方行
- 排除理由：官方 client 半仍常驻（多余副作用）；用户明确要求"替换"。

## Consequences
- 正面：安装/卸载全自动双向。
- 负面/风险：桌面恢复 sanitizeProfile 重置 bundle 列表 → 需 Plugins 页重启用（ADR-002 运维路径）。
- 顺序依赖：降级机制依赖我们 insert 行位于产品 bundles 之后（append 语义保证，证据留痕）。
