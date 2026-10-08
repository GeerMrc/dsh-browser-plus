---
title: ADR-008: 持久化（defineStore 引擎级 key）
status: accepted (2026-10-08)
date: 2026-10-08
type: feat
origin: 定稿计划 v1.0 ADR-0008
---

# ADR-008: 持久化

## Status
accepted（2026-10-08）

## Decision
`defineStore({ persist: 'dsh.browser.plus.v1', ... })` + slots 注册（对齐官方 store.ts 路径）；实际 localStorage key 由引擎拼为 `dsh.browser.plus.v1.<sessionId>`（插件不手拼）；读取端容错 undefined（rehydrate 无 schema 校验）。store 包导出面仅 defineStore/createSnapshotStore（无 createStore）。

## Rationale
与官方 parity 的 per-session 持久化路径；引擎拼接保证作用域正确。

## Consequences
- 形状演进：同 key 加字段须容错 undefined；不兼容变更换版本化 key（仓库先例 dsh.workspace.view.v5）。
