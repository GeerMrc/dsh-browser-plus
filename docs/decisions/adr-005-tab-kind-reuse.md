---
title: ADR-005: tab kind 'browser' 复用
status: accepted (2026-10-08)
date: 2026-10-08
type: feat
origin: 定稿计划 v1.0 ADR-0005
---

# ADR-005: tab kind 'browser' 复用

## Status
accepted（2026-10-08）

## Context
ui-chat 链接"侧栏打开"按 kind `'browser'` 探测并 openTab；params map 类型增强由官方包 declaration merging。

## Decision
注册 kind `'browser'`（multiple:true，priority 缺省=extension 带进 force，官方 builtin 压栈）；自有包内做 `SidebarRightTabParamsMap` 的 `browser: { url?: string }` identical 类型增强；body/title seat 以自有插件 id 注册（重复 type id 会 throw）。

## Rationale
kind 复用使聊天链接联动无感切换；identical 重复声明 TS 合法。

## Alternatives Considered
### 方案 A: 注册新 kind（如 'browser-plus'）
- 排除理由：聊天链接侧栏打开路径失效（按 kind 探测）。

## Consequences
- 官方重启用时官方 builtin 被 shadow 而非冲突（tab 层面）；快捷键层面冲突由 ADR-007 降级策略处理。
