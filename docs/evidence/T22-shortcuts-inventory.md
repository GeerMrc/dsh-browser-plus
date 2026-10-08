# T22 证据 — 官方快捷键全量盘点 + 冲突矩阵（前置交付物）

> 数据源：DSH 官方源码（/Volumes/IPFSJK/Zcode/deepseek-harness）与 npm 钉版 0.2.0-rc.2 发布物交叉核对（两处一致）。
> 我方注册代码：src/client/shortcuts.ts（三命令逐个独立降级；catch 收窄到四类已知错误，其余 rethrow——L-4 清偿）。

## 1. 官方已占用键位全量清单（desktop 三平台同值；file:line 为官方源码）

### 可编辑命令（register，改键面板可见）

| 包 | 命令 id | desktop 默认 | web 默认 | 源 |
|---|---|---|---|---|
| ui-shortcuts | shortcuts.open | primary+Slash | primary+Slash（含 web:linux） | ui-shortcuts/src/client/index.ts:47-56 |
| ui-workspace | session.new | primary+N | primary+alt+N | ui-workspace/src/client/shortcuts.ts:88 |
| ui-workspace | session.search | primary+K | primary+alt+K | 同上 :90 |
| ui-workspace | workspace.add | primary+O | primary+alt+O | 同上 :92 |
| ui-workspace | session.rename | primary+alt+G | primary+alt+G | 同上 :97 |
| ui-workspace | session.fork | primary+alt+F | primary+shift+F | 同上 :103 |
| ui-workspace | session.archive | primary+shift+A | primary+alt+A | 同上 :117 |
| ui-layout | sidebar.left.toggle | primary+B | primary+alt+B | ui-layout/src/client/index.ts:183-191 |
| ui-sidebar-right | sidebar.right.toggle | primary+alt+B | primary+shift+B | ui-sidebar-right/src/client/shortcuts.ts:27-35 |
| ui-sidebar-right | pane.split | primary+Backslash（全 profile） | 同 | 同上 :44-50 |
| ui-sidebar-right | pane.fullscreen.toggle | primary+alt+Enter（全 profile） | 同 | 同上 :45,49-50 |
| ui-sidebar-right | page.close | primary+W | primary+alt+W | 同上 :66-71 |
| ui-sidebar-right | page.refresh | primary+R | 仅 web:windows primary+alt+R | 同上 :66-71 |
| ui-settings-general | settings.open | primary+Comma | primary+alt+Comma | ui-settings-general/src/client/index.ts:179-187 |
| ui-open-in-app | workspace.openLocal | primary+alt+O | primary+shift+O | ui-open-in-app/src/client/index.ts:63-71 |
| ui-sidebar-browser | browser.new | primary+T | primary+alt+T（macos/win） | ui-sidebar-browser/src/client/index.ts:47-55 |
| ui-sidebar-files | workspace.files | primary+P | primary+alt+P | ui-sidebar-files/src/client/index.ts:61-69 |
| ui-sidebar-terminal | terminal.new | control+Backquote（desktop+web 同） | 同 | ui-sidebar-terminal/src/client/index.ts:54-62 |

### Fixed 占键（registerFixed，不可改但参与冲突判定）

| 包 | 命令 | 键 |
|---|---|---|
| ui-approval | approval.allow / approval.reject | Enter / Escape（index.ts:81-86） |
| ui-conversation | fixed.send / fixed.newline / fixed.complementary / fixed.slash / fixed.mention / response.stop | Enter / Shift+Enter / Ctrl(Cmd)+Enter / `/` / Shift+2 / Esc,Esc（apply.ts:238-265） |
| ui-shortcuts | fixed.move / fixed.select / fixed.dismiss | ↑/↓ / Enter / Esc（fixed.ts:11-16） |

## 2. 保留键约束（desktop:linux，configuration.ts:96-113）

- desktop windows/macos 一律放行（原生菜单仲裁），约束实际作用于 **desktop:linux** 与 web。
- 无论修饰：Escape/Tab/Space/Backspace/Delete/Arrow* 一律 reserved（⇒ Alt+方向键不可注册）。
- primary+{KeyC,KeyV,KeyX,KeyZ,KeyY,KeyQ,KeyH}、primary+KeyA（无 shift）reserved。
- 非 macOS：meta(Super) 任意组合 reserved；alt+F4/F2 reserved；**其余 alt+字母放行**。
- web:linux 仅 primary+Slash / primary+shift+Comma / primary+shift+Period 可用（isWebBindingAllowed）。

## 3. 冲突矩阵（我方三命令 × 官方占用 × 保留表；按 runtime:platform 分格——register 的冲突检查逐格独立，官方 browser.new 的 web 默认与我方 desktop 默认互不冲突）

| 我方命令 | 默认键（desktop 三平台） | 官方 desktop 占用？ | 保留表命中？ | 结论 |
|---|---|---|---|---|
| browserPlus.new | primary+T | **是**：官方 browser.new（正常态官方行被我们的 patch 禁用→不注册→无冲突；用户重启用官方行→官方先注册〔加载顺序：我们 insert 行 append 在产品 bundles 之后〕→我们注册即 throw 'Conflicting shortcut defaults' → 降级不注册，Cmd+T 经官方 kind 派发仍开我们的 tab） | 否（KeyT 不在保留表） | 安全：双态语义由 ADR-0007 降级策略承载 |
| browserPlus.translate.toggle | primary+alt+KeyT | 否（desktop 无 primary+alt+T 占用；官方 browser.new web=primary+alt+T 属 web 分格，不涉 desktop） | 否（alt+字母放行；KeyT 非保留键） | 安全：三平台可注册，面板可见可改 |
| browserPlus.viewport.mode | primary+alt+KeyM | 否（desktop 无 primary+M / primary+alt+M 占用；Ctrl+M 空闲） | 否（KeyM 非保留键） | 安全：三平台可注册 |
| browserPlus.nav.back（R3-F8b） | macos primary+BracketLeft〔⌘[〕/ windows alt+ArrowLeft / linux primary+BracketLeft | 否（官方可编辑命令零注册 Bracket*/Arrow* 默认；fixed 占键全集 Enter/Shift+Enter/Ctrl|Cmd+Enter/Slash/Shift+2/Esc/↑/↓ 修饰组不同不重叠） | windows alt+ArrowLeft 放行（保留表仅作用 linux）；linux 用 BracketLeft 避开 Arrow 禁令（configuration.ts:104） | 安全：平台惯例默认（mac ⌘[ / win Alt+←）+ linux 安全位 |
| browserPlus.nav.forward（R3-F8b） | macos primary+BracketRight〔⌘]〕/ windows alt+ArrowRight / linux primary+BracketRight | 同上 | 同上 | 安全 |

### nav 命令语义补充（R3-F8b）

- resolve 采用**严格焦点语义**：命令目标不在 `[data-sidebar-right-session]` 内 → pass（聊天输入框打字时绝不静默后退后台 tab）——有意偏离 browserPlus.new 的回退先例（打开动作可见 vs 导航动作不可见）。选择器依赖为宿主内部实现（ui-sidebar-right service.ts:513-525 focusedTarget/commandTarget），失效方向安全（漏配→pass→快捷键静默失效，绝不误导航）。
- 键位显示：shortcuts catalog（ObservableSnapshot）订阅 → 插件级 store → 按钮 Tooltip（back/forward shortcutKeys）与右键菜单条目（MenuItem.shortcut）；非响应式 v1（改键后需组件重渲染刷新键帽；Tooltip label 函数化可部分跟随——Tooltip.tsx:78-80）。
- **三查方法论补记**：register() 的注册期冲突检查只覆盖可编辑命令之间（registry.ts:95-99）；与 **fixed 占键**的重叠属 effectiveShortcuts 静默降级类（configuration.ts:145-150），三查时 fixed 表必须人工核对（本表上方 fixed 全集已列）。

### 矩阵与代码一致性

- 我方 defaults 字面量见 src/client/shortcuts.ts（desktopDefaults('KeyT', ['primary']) / ('KeyT', ['primary','alt']) / ('KeyM', ['primary','alt'])）；apply.client.spec「registers all three ADR-0007 commands」逐字段断言与上表一致（防漂移锚点）。
- 降级语义：四类已知错误前缀（'Conflicting shortcut defaults' / 'Reserved shortcut default' / 'Duplicate shortcut command' / 'Unsupported Web shortcut'）降级，其余 rethrow（L-4 清偿）；spec 四前缀 + rethrow 用例在位。

## 4. 改键面板事实（Cmd+/）

- 面板 = ui-shortcuts ShortcutReference（shell.overlay slot）；catalog 收录全部 register() 命令（group 'application'），fixedCatalog 收录 registerFixed 只读行。
- 编辑持久化：`ctx.shortcuts.edit({type:'set'|'reset'|'reset-all'}, revision)`；desktop 经 dshDesktop.shortcuts IPC 写 userData/keybindings.json，web 写 localStorage `dsh.keybindings.v1`。
- 用户改键产生的冲突不抛出：行保留 enabled=false、dispatch blocked（registry.ts:122-126,165-168）——与注册期冲突（throw）不同层。

## 5. 用户冒烟项（面板/降级演练，归 Session 03 收尾清单）

1. Cmd+/ 面板出现三命令（browserPlus.new / translate.toggle / viewport.mode），label 为本地化文案。
2. 修改 translate.toggle 键位 → 重启应用 → 新键位保留（keybindings.json 持久化）。
3. 降级演练：移除我方 bundle 禁用行/重启用官方 ui-sidebar-browser → 重载 → 我们三命令中 browserPlus.new 降级（控制台 warn），Cmd+T 仍打开我们的 browser tab（官方 kind 派发）；translate/viewport 不受影响（键不冲突仍注册）。
