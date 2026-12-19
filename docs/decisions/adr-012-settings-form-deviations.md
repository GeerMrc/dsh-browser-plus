---
title: ADR-012: 设置表单与官方范式的两处有意偏离
status: accepted (2026-12-20)
date: 2026-12-20
type: feat
origin: 接管审核轮 2026-12-20 裁定 7（ruling-record）
---

# ADR-012: 设置表单与官方范式的两处有意偏离

## Status
accepted（2026-12-20，用户裁定）

## Context
独立审核（2026-12-20 接管轮 §四 深审）指出设置卡与官方设置页组件存在两处风格偏差，交用户裁定后确认为有意偏离，落此 ADR 留痕。

## Decision
1. **即写即存（mutate per field）而非官方 Save/Discard 整体提交**：本插件设置卡（ADR-009 骨架）每行变更即经 `form.mutate(ops)` 落 profile patch，行内 inline 保存反馈（R7 websearch 范式，1.5s 自动清除）；不采用官方 `SettingsForm`/`SettingsValueField` 的草稿-提交模型。
2. **自绘 `<select>`（`.bp-settingSelect`）而非官方下拉组件**：官方 ui-settings 系未见独立导出的 select 原语；自绘走宿主 design token（`--dsw-alias-*`），styles.spec 钉子锁样式面。

## Rationale
- 翻译/尺寸/书签偏好均为单行原子变更，无跨行依赖——整体提交模型徒增一次确认；即写即存与 dsh-websearch 官方插件的行内反馈范式一致。
- 即写即存依赖 volatile 字段直写（B5 的 tuning 节亦沿用该通道）。

## Consequences
- 回看条件：若官方后续导出标准 select/表单原语且样式面漂移，或出现跨行依赖的设置项，重开本 ADR。
- 与官方范式的差异不构成缺口（takeover-report 已核实记录）；B10 真机验收覆盖保存/禁用态/失败反馈路径。
