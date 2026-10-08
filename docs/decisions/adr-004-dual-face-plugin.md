---
title: ADR-004: 一行双面插件结构
status: accepted (2026-10-08)
date: 2026-10-08
type: feat
origin: 定稿计划 v1.0 ADR-0004
---

# ADR-004: 一行双面插件结构

## Status
accepted（2026-10-08）

## Context
同一 Loader 行同时是 host 行（包 main）与 client 行（dsh.client）；翻译服务与 UI 必须同包同行。

## Decision
- host 半（lib/index.js）：`export function apply(ctx)` + `export const Config`（@deepseek-ai/schemastery z.object，用户可编辑字段 `.volatile()`）。
- client 半（lib/client.js）：`export const inject = ['slots','locale','sidebarRight','sidebarRightTabs']` + `export function apply(ctx)`；shortcuts/workspaces 惰性 `ctx.inject([...],...)`。
- 包级 `dsh.client: { platform:'web', inject: ['@deepseek-ai/dsh-api-workspace-controller','@deepseek-ai/dsh-client-ui-sidebar-right','@deepseek-ai/dsh-client-ui-session'] }`（**包名数组**，非行 id——行 id 会静默失效）。

## Rationale
对齐官方 ui-sidebar-browser 双面结构（src/client/index.ts:40,46,98；package.json:31-40）。

## Consequences
- 四串纪律（包名/行 id/section id/locale namespace）为 code review 检查项。
