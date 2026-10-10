# T40a — 常用设备逻辑分辨率结论（P4 尺寸模式默认值依据）

> 验收（定稿计划 §4 P4/T40a）：结论含至少两个独立出处。检索日期 2026-10-10。

## 结论

| 模式 | 默认逻辑分辨率（CSS pt） | 基准设备 | 缩放 |
|---|---|---|---|
| Mobile | **390 × 844** | iPhone 12 / 13 / 14 / 15（6.1" 主力基准宽） | @3x |
| Pad | **820 × 1180** | iPad Pro 11"（3 代起）／iPad Air 11"（M2 起，10.9" 同宽） | @2x |

## 出处（每档 ≥2 独立源）

**Mobile 390×844**：
1. [iosref.com — Resolution by device](https://iosref.com)：iPhone 14/13/12 系 6.1" 均 390×844。
2. [useyourloaf.com — iOS Device Sizes](https://useyourloaf.com)：iPhone 12–15 逻辑分辨率 390×844（native 1170×2532 / 15 代 1179×2556，逻辑不变）。
3. （辅）[devhints.io](https://devhints.io)、[yesviz.com](https://yesviz.com) 同值。

**Pad 820×1180**：
1. [useyourloaf.com — iPad Screen Sizes（2024-05）](https://useyourloaf.com)：iPad Pro 11"（3–6 代）与 iPad Air 11"（M2）同 820×1180 pt。
2. [screenshotwhale.com — iPad Screen Dimensions Guide（2026-02）](https://screenshotwhale.com)：iPad Pro 11" 3 代起与 iPad（10 代）/Air 11" 均为 1640×2360 px @2x = 820×1180 pt。
3. （辅）[iosref.com](https://iosref.com)、[Apple 官方规格页](https://www.apple.com)（物理分辨率侧证）。

## 取值口径

- 用**逻辑分辨率（CSS points）**而非物理像素：webview CSS 视口按逻辑宽渲染，站点响应式断点读取的即此值。
- 选 6.1" iPhone 基准宽（390）而非 mini（375）/Max（428）：最广覆盖的移动版式档；选 11" iPad（820）而非 12.9"（1024）：与插件侧栏 pane 宽度更匹配的中档。
- 侧栏 pane 高度通常远小于 844/1180——实现按**高度上限语义**（cap 至 pane 高 + 垂直居中，plan-011 必改④），宽度 clamp 至可用宽（should-fix）。
