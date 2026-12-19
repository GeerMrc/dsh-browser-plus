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

## Revision（2026-12-20，接管轮 B7 / 裁定 0：包名腿分离）
npm 裸名 `dsh-browser-plus` 已被生态内无关的第三方实现（particlelight 0.5.x 线）占用，发布名迁至 **`@maricgeer/dsh-browser-plus`**。四串纪律修订为：
- **行 id / section id（settings ns，宿主语义 ns=entry id）/ locale namespace / wire contribution package**：保持 `dsh-browser-plus` / `browserPlus` 不变——settings 表单命名空间、快捷键命令 id、Remote wire 契约（descriptor id 与 codec typeSymbol）零迁移。
- **包名腿（两处随包名逐字）**：`cordis.patch.yml` insert 行的 `name:` 与 client 模块工厂注册 id（`scripts/build.mjs` 的 `PKG_ID`，现读 package.json name）。安装清单 `dsh.profile.bundles` 与模块资源路径 `/plugins/<包名>/client.js` 随之使用 scoped 名。
- 检查项更新：三串相等（id/section id 相关）+ 包名腿两处逐字 == package.json name。

