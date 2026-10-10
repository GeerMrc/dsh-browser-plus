# 上游需求单 — DSH 桌面宿主 bridge 扩展（dsh-browser-plus 调研结论）

> 来源：plan-015 三路调研（2026-10-10）。宿主侧代码位置：`apps/desktop/src/browser-guests.ts`、`preload-browser.ts`、`ipc.ts`、`main.ts`；类型：`packages/client/ui-sidebar-browser/src/types.ts`。
> 现状边界：`DesktopBrowserBridge` 仅 `acquire/release/onOpenRequested`；分区为**进程内存态**（无 `persist:` 前缀）；插件侧无任何 session 级控制。

## R-U1 持久化分区（cookies/登录数据跨重启保存）

- **诉求**：`acquire` 可选参数请求 `persist:` 分区（如 `acquire(workspace, { persist: true })`），或新增 `acquirePersistent`。
- **用例**：用户登录 Gmail/站点后重启 DSH，登录态保留（Chrome 用户数据目录语义：`<userData>/Partitions/<name>/`）。
- **现状**：分区 `dsh-sidebar-browser-<uuid>`（browser-guests.ts:35），进程内存、重启即清——"登录可用但不跨重启"。
- **注意**：Electron 无删除分区目录 API（`clearStorageData` 清空但目录残留，electron#27018）；持久化需配套"清除数据"能力（见 R-U2）。

## R-U2 session.clearCache / clearStorageData（完整数据清除）

- **诉求**：bridge 新增 `clearGuestData(lease, { storages?, origins? })`，转发 `session.clearStorageData` + `clearCache` + `clearAuthCache`。
- **用例**：「清除站点数据」覆盖 HTTP 缓存与 httpOnly cookie（Google 登录 cookie 是 httpOnly——页面 JS 永远清不掉的那半）；host 侧先例：`platform-view.ts:252-266`（platform 会话内部已用）。
- **现状**：插件只能页面 JS 清（localStorage/IDB/caches/SW/非 httpOnly cookie），HTTP 缓存与 httpOnly cookie 不可达。

## R-U3 Accept-Language 头（完整语言偏好）

- **诉求**：`acquire` 可选 `acceptLanguages`（转发 `session.setUserAgent(ua, acceptLanguages)`，须在首次导航前生效），或 `webRequest.onBeforeSendHeaders` 改写（electron#8180 先例）。
- **用例**：站点服务端内容协商跟随用户语言（当前插件只能 JS 层 `navigator.languages` 覆盖——影响 UI 检测，不影响 http 头；Google 结果地区跟随 IP 属产品行为）。
- **注意**：`setUserAgent` 的第二参不影响已存在的 WebContents——需在 guest attach 前对 `session.fromPartition(partition)` 配置。

## R-U4 guest 焦点移交

- **诉求**：bridge 新增 `focusGuest(lease)`（转发 `webContents.fromId(...).focus()`）。
- **用例**：地址栏提交后确定性把键盘焦点交进页面（当前插件用 HTMLElement focus 尽力 + 桌面键盘路由兜底；webview 标签无文档化的 `focus()` 方法）。
- **参考**：插件侧 `data-sidebar-browser-frame` 路由已覆盖快捷键，此项提升的是页面内输入焦点的确定性。

## 版本协商建议

- 现状 `protocolVersion: 1` 粗粒度；建议逐方法能力协商（`bridge.clearGuestData?.()` 探测式调用）以便第三方插件平滑降级——插件侧将以可选链消费以上全部扩展。
