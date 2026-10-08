---
title: ADR-002: 桌面恢复运维语义
status: accepted (2026-10-08)
date: 2026-10-08
type: process
origin: 定稿计划 v1.0 ADR-0002
---

# ADR-002: 桌面恢复运维语义

## Status
accepted（2026-10-08）

## Context
DSH 桌面崩溃恢复 `sanitizeProfile` 会把用户层 cordis.patch.yml rename 为 `.bak-*` 并重置 bundle 列表为模板（installed 依赖保留）。

## Decision
patch 放包内 bundle 层（非用户层）；恢复后经 Plugins 页一键重启用；此路径写入用户文档并在 T02 演练验证。

## Rationale
bundle 层落点使已安装依赖保留，重启用零成本；用户层落点会被 .bak 走且无法经 Plugins 页找回。

## Consequences
- 正面：恢复路径确定可演练。
- 已知限制：恢复后需用户一次手动重启用（文档声明）。
