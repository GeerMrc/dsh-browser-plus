---
title: ADR-009: 设置页接入（settings.section 有意偏离惯例）
status: accepted (2026-10-08)
date: 2026-10-08
type: feat
origin: 定稿计划 v1.0 ADR-0009
---

# ADR-009: 设置页接入

## Status
accepted（2026-10-08）

## Decision
注册 `settings.section`（id `browser-plus`，order 17——settings.section 内空闲；settings.general.item 的 17 已被 link-opening 占用，不同 slot 无冲突）。configForms 走 `whileServed(['dsh-browser-plus'], ...)`（**namespace=patch 行 id**）。设置行复刻 PreferenceRow 模式（14/22 标题 + 12/18 描述 + 16px 0 padding + 0.5px 分隔线 + 36px 控件，仅 --dsw-alias-* token）。

## Rationale
仓库惯例（第三方 feature 插件走 Plugins 页 plugins.item）与用户明确要求"在 DSH 设置页面引入"冲突时，用户要求优先——这是**有意偏离**，非疏忽。

## Consequences
- 设置 nav 图标按已知 id 硬编码 → 新 section 回落齿轮图标（接受）。
- 四串纪律：settings namespace（行 id `dsh-browser-plus`）≠ section id（`browser-plus`）≠包名。
- 依赖归属（T23 附注，2026-10-08）：host 半经 tsc 直出不打包（lib/index.js 保留 `import z from '@deepseek-ai/schemastery'`），安装副本位于 profile node_modules 内、require 必须可解析 → schemastery 入 **dependencies**（`^3.18.4`；dsh-websearch 生态先例），不走 peer（peer 检查仅覆盖 dsh-app-boot，宿主不保证提供）。ui-settings 仅作 devDep（类型 import 构建期擦除，不入 client baseline）。manifest.spec 依赖面断言在位。
