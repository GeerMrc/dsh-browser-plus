# 不要做（Negative Instructions）

> 本文件记录 dsh-browser-plus 开发中**永久禁止的行为**。每条含三要素：❌ 错误做法 + ✅ 正确做法 + 来源。
> **准入门槛**：踩坑 → RCA → 确认是系统性问题后才写入；一次性问题记 session 记录即可。

## DSH 插件机制（计划期预置，源自阶段 2 审核实证）

### ❌ 不要混淆四个角色字符串

- **错误**：把 patch 行 id 当包名写进 `dsh.client.inject`，或把包名当 settings namespace 传给 `configForms.get`。
- **正确**：四串纪律——npm 包名 `dsh-browser-plus`（patch `name`、load id、inject 元素）/ patch 行 id `dsh-browser-plus`（settings namespace、开关目标）/ section id `browser-plus` / locale namespace `browserPlus`。
- **来源**：Session 01 阶段 2 审核（X1-M1）；机制证据 system.ts:268-271、config-form.ts derive。

### ❌ 不要在 override 官方行的 patch 行里带 `name`

- **错误**：`- id: ui-sidebar-browser` + `name: '@deepseek-ai/...'` 拼错或使用非 scoped 名 → 静默跳过，接管失效无报错。
- **正确**：override 行只写 `id` + 覆盖字段（如 `disabled: true`）。
- **来源**：Session 01 阶段 2 审核（B1-1 复核）；vendor/include/src/index.ts:110-122。

### ❌ 不要给 desktop:linux 声明 primary+{C,V,X,Z,Y,Q,H} 默认键

- **错误**：三平台同声明 primary+alt+KeyY → linux 注册即 throw（保留表），插件 fiber 死亡。
- **正确**：快捷键默认键按 platform 显式声明并对照保留表（KeyT/KeyM 安全）。
- **来源**：Session 01 阶段 2 审核（B2-2/X1-M7）；configuration.ts:95-112。
