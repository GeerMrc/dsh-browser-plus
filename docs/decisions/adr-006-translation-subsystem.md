---
title: ADR-006: 翻译子系统（TypertRemoteService + 注入往返）
status: accepted (2026-10-08)
date: 2026-10-08
type: feat
origin: 定稿计划 v1.0 ADR-0006
---

# ADR-006: 翻译子系统

## Status
accepted（2026-10-08；实现于 P3）

## Context
翻译 API 调用需无 CORS 环境；第三方 namespace 无 forwarded events（API_REMOTE_FORWARDED_EVENTS 白名单封闭）。

## Decision
- host 半：`class BrowserPlusTranslateService extends TypertRemoteService`（Gateway 自动发现）。
- client 半：`ctx.inject(['remote'],...)` + `ctx.remote.$mount({package, descriptors})` 手写 descriptors。
- 纯请求/响应（进度用批量分页轮询，不做推送）。
- 注入通道：`executeJavaScript` 提取→host 翻译→回注；不在 guest 内发网络请求（绕开目标站 CSP connect-src）。
- 供应商抽象：默认 google-free（host Node fetch 零 key）；可选 deepl（用户 key，明文存 profile patch 的风险在设置页文案显式提示）。

## Rationale
host 半 Node 无 CORS；请求/响应避免依赖不可用的事件通道。

## Consequences
- 风险：descriptors 手写复杂度（FR-R2，降级路径=client 直连供应商，CORS 执行期实测）。
- 默认值规格：功能默认启用但不自动翻译；默认全文模式；目标语言随 DSH 系统语言（zh→zh-CN，en→en），可覆盖。
