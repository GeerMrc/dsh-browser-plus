---
title: ADR-007: 快捷键策略（含 P0 部分提前落地）
status: accepted (2026-10-08，P0 提前范围随 Session 01 计划包批准)
date: 2026-10-08
type: feat
origin: 定稿计划 v1.0 ADR-0007 + 阶段 2 复审阻塞项 B2-2 修正
---

# ADR-007: 快捷键策略

## Status
accepted（2026-10-08）

## Context
desktop:linux 保留表禁 primary+{C,V,X,Z,Y,Q,H}（configuration.ts:95-112）；官方行被禁用后 `browser.new` 无宿主（Cmd+T 死键）；官方被用户重新启用时 primary+T 双注册冲突（后注册者 throw）。

## Decision
- `browserPlus.new`：desktop 三平台 primary+T；**T01 提前落地**（Session 01 计划包批准范围），注册包 try/catch——冲突时降级为不注册并 log，降级态 Cmd+T 经官方 browser.new 按 kind 派发仍开我们的 tab（我们 extension 带在 force）。
- `browserPlus.translate.toggle`：desktop 三平台 primary+alt+KeyT（P3/T35）。
- `browserPlus.viewport.mode`：desktop 三平台 primary+alt+KeyM（P4/T43）。
- 全部默认键在 T22 以官方全量盘点+冲突矩阵复核，registry fail-loud 为最终门。
- 加载顺序事实：我们 insert 行在产品 bundles 之后（append 语义）→ 官方先注册、我们撞车进降级分支（无反序风险）。

## Rationale
保持 Cmd+T 肌肉记忆（定稿 §8 R2 验收必需）；try/catch 降级保官方重启用场景可用。

## Consequences
- T01 期间 browserPlus.new 处于降级未注册态（证据断言点=T02 之后改键面板可见）。
