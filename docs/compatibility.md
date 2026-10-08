# Compatibility — DSH 版本兼容

| 本插件版本 | DSH 版本 | 状态 | 说明 |
|---|---|---|---|
| 0.1.0-alpha.x | 0.2.0-rc.2 | 开发中 | devDeps 全部精确钉 0.2.0-rc.2（npm `next` dist-tag） |

## peer 检查机制

- `@deepseek-ai/dsh-*` peer 与安装侧 `@deepseek-ai/dsh-app-boot` 版本比较（prerelease 参与）；不满足 → preflight 拒绝。
- 豁免规程（最后手段，先报备用户）：`<dsh-cli> plugin --profile desktop allow-version <pkg>@<exact> --dsh-version <exact> --accept-risk`（写入 profile `compatibility.json`）。

## DSH 升级破坏面 checklist（FR-R5，T52 演练）

- [ ] tab-registry 优先级带/压栈语义
- [ ] slots（settings.section / locale namespace）
- [ ] shortcuts 保留键表与注册校验
- [ ] client 工厂格式（tarball 正本重新取证比对）
- [ ] TypertRemoteService / $mount descriptors
- [ ] dshDesktop.browser 桥（preload protocolVersion）
