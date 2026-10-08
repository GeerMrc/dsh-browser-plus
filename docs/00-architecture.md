# dsh-browser-plus 架构（v0，随 P0-P5 演进）

> 定位：出仓（out-of-tree）第三方 Cordis 插件，安装即接管 DSH 桌面客户端（0.2.0-rc.2）内置浏览器。
> 本文说清系统组成、模块边界、技术选型；任务级细节见 `docs/plans/` 与 roadmap。
> 红线（ADR-0010）：设计输入仅限 DSH 官方仓库只读调研与 Electron 公开文档。

## 1. 系统组成（一行双面插件）

```
dsh-browser-plus（npm 包，一个 Loader 行双面）
├─ host 半（lib/index.js，跑在 desktop-host Node 进程）
│   ├─ apply(ctx) + Config（@deepseek-ai/schemastery z.object；用户可编辑字段 .volatile() → 设置页）
│   └─ 翻译服务 BrowserPlusTranslateService extends TypertRemoteService（P3；纯请求/响应，无事件通道）
└─ client 半（lib/client.js，浏览器窗口内经 /plugins/<pkg>/client.js 懒加载）
    ├─ tab 注册：kind 'browser'（multiple:true，priority 缺省=extension 带 → 接管官方 builtin）
    ├─ body/title seat：以自有插件 id 注册（sidebar.right.pane.tab / .tab.title）
    ├─ 快捷键：browserPlus.new / .translate.toggle / .viewport.mode（shortcuts 服务注册）
    ├─ 设置 section：settings.section（id browser-plus，order 17）
    └─ i18n：locale namespace 'browserPlus'（zh/en 双语齐全）
```

## 2. 外部依赖与运行边界

- **宿主**：DSH desktop profile（Electron 44 / Chromium 152，`<webview>` 承载 guest；`dshDesktop.browser` 桥 acquire/release/onOpenRequested，对主框架任意插件开放）。
- **client bundle 契约**（ADR-0003）：CJS 闭包 `window.__ModuleLoader__.load({id:<包名>, factory})`；运行时 require 仅限 baseline 9 specifier（react、react/jsx-runtime、react-dom、react-dom/client、@deepseek-ai/cordis、dsh-client-store、ui-slots、ui-primitives、ui-dockkit）整串精确匹配，其余内联；跨包仅 type-only import。ground truth = npm tarball 0.2.0-rc.2 发布物。
- **组装**：包内 `dsh.bundle.patch` → cordis.patch.yml（insert 自身行 + 禁用官方 `ui-sidebar-browser` 行；desktop 条件启用）；经 Plugin Manager/`dsh plugin --profile desktop` 安装。
- **四串纪律**：npm 包名 `dsh-browser-plus` / patch 行 id（=settings namespace）`dsh-browser-plus` / settings section id `browser-plus` / locale namespace `browserPlus`——四个角色字符串混用会静默失效。

## 3. 模块边界（client 半内部，P1-P4 落地）

| 模块 | 职责 | 分期 |
|---|---|---|
| browser/url.ts + navigation | 地址校验七类拒绝 + 导航状态机（unknown 态） | P1 |
| browser/BrowserController + BrowserFrame | 载体无关控制器；lease 生命周期（acquire/releaseAll） | P1 |
| electron/（WebviewImpl/Presentation） | webview 元素创建/事件绑定/keepMounted；翻译注入（executeJavaScript/insertCSS）与 UA/模式应用（setUserAgent） | P1/P3/P4 |
| view/BrowserBody/Title | 工具栏（地址栏/翻译图标/模式图标/菜单）；`--dsw-alias-*` token 体系 | P1-P4 |
| translate/ | 注入引擎（全文/双语/还原）+ 每 tab 状态 | P3 |
| modes/ | free/mobile/pad 尺寸模式引擎 | P4 |
| settings/ | 设置 section + configForms 接线 | P2 |
| locales.ts | 全部产品文案（zh/en） | P2 |

## 4. 技术选型

TypeScript（strict）；React（宿主模块表提供）；vitest + jsdom（单测）；tsdown/rolldown 自建打包（官方 preset 不可出仓复用）；schemastery（Config，与宿主一致）；pnpm（profile 安装通道即 pnpm spec）。

## 5. 非目标（MVP）

Web(iframe) 形态翻译/右键（跨源不可行）；触摸仿真/设备度量覆写（主进程 API）；模型可见工具（元素选择进 session 属后续，见 T55 预留）。
