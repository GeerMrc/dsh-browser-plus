# Testing — 手动协议与测试策略

> 单测（vitest）覆盖可纯化逻辑；桌面真实路径按本文件手动协议逐条执行并留证（截图/录屏/日志入 `docs/evidence/`）。

## 环境前置

- Node：`~/.nvm/versions/node/v22.23.2`（PATH 前缀）；pnpm 11。
- 桌面应用退出状态（desktop profile 变更前置）。
- dsh CLI：`/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh`。

## 环境纪律（E-1 预防）

- 开发循环中每次内容变更必须 `npm version <patch-alpha+1> --no-git-tag-version` 后再 `pnpm pack`（同版本 file: tarball 不会更新安装副本）。

## 协议清单（随分期扩充）

### T01 安装加载（R2 前半）

1. `pnpm build && pnpm pack` → 产出 tarball。
2. `<dsh-cli> plugin --profile desktop add <tarball 路径>`（命令原文入 evidence）。
3. 启动 DeepSeek Harness → Plugins 页显示 dsh-browser-plus（name/version/description）。
4. 右侧栏出现 Browser tab 为我们的实现（extension 带 in force）。
5. Cmd+T → 打开我们的 tab（经官方 browser.new kind 派发；browserPlus.new 处于降级未注册态）。

### T02 接管双向（R2 后半/R3/R4）

1. cordis.patch.yml 追加禁用行 → 重新 pack/add → 官方行禁用，Cmd+T 宿主=browserPlus.new；改键面板（Cmd+/）出现 browserPlus.new。
2. `<dsh-cli> plugin --profile desktop remove dsh-browser-plus`（或等效）→ 官方浏览器恢复。
3. sanitizeProfile 演练（命令原文入 evidence）→ Plugins 页重启用 → 接管恢复。

### T03 preflight（R6）

1. 绿：正常 add 输出 peer 兼容通过。
2. 红：构造不匹配 peer range 的包 → preflight 拒绝。

## 纪律

每条勾选留证；命令原文 + 实测输出入 evidence；失败按 error-log 四段式登记。
