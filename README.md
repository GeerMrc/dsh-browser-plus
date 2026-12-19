# dsh-browser-plus

DSH（DeepSeek Harness）桌面客户端的增强内置浏览器插件：安装即接管官方浏览器标签页，提供**网页翻译（全文/双语/LLM）**、**显示尺寸模式（free/mobile/pad）**与**书签系统（栏/管理器/右键入口）**。

npm 包名 `@maricgeer/dsh-browser-plus`（裸名 `dsh-browser-plus` 已被生态内无关的第三方实现占用；插件行 id 与设置命名空间保持 `dsh-browser-plus` 不变）。

An enhanced built-in browser for the DeepSeek Harness desktop client — page translation (full/bilingual/LLM), viewport size modes, and a bookmark system, taking over the official browser tab on install.

## 兼容性

- 宿主：DSH desktop **>= 0.3.0-rc.1 < 0.4.0**（`engines.dsh` 准入区间，放行整条 0.3 线；Electron 44 桌面线）
- 平台：desktop profile（`cordis.patch.yml` 内 `!!js` disabled 表达式——非 desktop profile 自动禁用）

## 功能

- **接管式浏览器**：地址栏（七类非法输入拒绝/未知态）、前进/后退/重载、外部打开、隔离 Agent 标签页（无痕）
- **网页翻译**：全文/双语对照两种模式；供应商 google-free（批量提速）/ bing-free（Edge 免鉴权）/ DeepL（key）/ DSH 模型（LLM 分批渐进管线）/ auto（可达性感知轮换）；目标语言随系统；一键还原原文
- **尺寸模式**：free/mobile/pad 三档 + 自定义尺寸（UA 随动）；⌘⌥M 循环切换
- **书签系统**：地址栏星标收藏（右键选文件夹/移除）；书签栏（文件夹下拉/级联）；右键菜单书签浮层（与栏同构：目录→URL）；书签管理器（分组/备注/移动/清除）；悬停三行预览（备注/标题/完整 URL，统一 320px 上限）
- **右键菜单**：页面内右键（自绘 clamped 浮层，抑制 guest 原生菜单）；scrim 双向关闭
- **设置**：「浏览器增强」section（显示偏好/翻译开关与供应商/尺寸），apply 期播种（无需先访问设置页）

## 配置速览（高级调优）

翻译可达性类调优键（`cordis.patch.yml` 覆写示例；改动后重载插件生效）：

```yaml
- id: dsh-browser-plus
  config:
    tuning:
      probeTimeoutMs: 2500      # auto 供应商可达性探测超时（毫秒）
      probeCacheMs: 300000      # 探测结果缓存时长（毫秒）
      googleConcurrency: 5      # google-free 并发请求数
      edgeConcurrency: 5        # bing-free（Edge）并发请求数
      llmConcurrency: 2         # dsh-llm 并发流式调用数
```

## 安装

```sh
dsh plugin --profile desktop add @maricgeer/dsh-browser-plus
```

（或经桌面端 Plugin Manager 安装；应用须完全退出后执行 CLI 操作）

## 开发

```sh
pnpm install        # Node ^22.19 || >=24；pnpm 11（packageManager 钉版）
pnpm test           # vitest（417 用例）
pnpm typecheck && pnpm build && pnpm lint && pnpm run gate:bundle
```

架构与模块边界见 [docs/00-architecture.md](docs/00-architecture.md)；治理与迭代记录见 [CHANGELOG.md](CHANGELOG.md) 与 [docs/STATUS.md](docs/STATUS.md)。

## 许可

[MIT](LICENSE)
