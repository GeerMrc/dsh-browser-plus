# R26 执行台账（门1-门4 红绿与验证证据，2026-12-16）

> 承 00-plan / 03-gate0-review-absorption。执行顺序严格逐项（禁批量），每项先红后绿。

## 门1 · 逐项 TDD

| 项 | 红（失败断言） | 绿（实现） | 绿证据 |
|---|---|---|---|
| R26-1 图标单源化 | styles.spec 2 failed（head × hover 特判负断言 + danger 规则钉子）+ body.spec danger 类断言 | BM/BPBody 导入主入口四枚官方图标；IconTool 加 danger 复合类；trash 两处；× 特判规则删除；DI 裁剪 4 枚 | 81/81（styles+body）；tsc 0；grep 本地图标零残留（monitor/tablet/star 保留 ✓）；T25 白名单 +`interactive-bg-hover-danger`（官方 deleteButton 别名） |
| R26-2 列网格+层级 | 5 failed（metrics 12/32 + select 定宽钉子 + 文件夹名/图标规则 + 行 padding 12 + 结构用例 ×2） | select `width:132px;flex:none`；`.bp-managerInput.bp-managerFolderName{flex:1 1 auto}`；`.bp-managerFolderIcon` tertiary 前导；+ 钮移名后；metrics base 12/step 32；行 padding 3px 12px | 86/86；缩进算术用例 `'12,44,44,76'`（f1/b1/f2/b2 文档序）；两类行 lastElementChild 均为 danger trash |
| R26-3 行节奏+字号 | 4 failed（28/R8/13 覆写 + hover token + 空态字号）+ R12 标题断言红 | `.bp-managerRow .bp-managerInput{height:28px;R8;bg-base}` + `input{font:xs-13}`；hover 包 `(hover:hover)` + interactive 洗；空态补 xs-13；标题去 slice | 89/89；R12 用例随行为改（全文 + CSS ellipsis 单一截断点，AGENTS「过时行为连同测试改」） |
| R26-4 占位符 | 1 failed | `.bp-managerInput input::placeholder{label-tertiary}` | styles 26/26 |
| R26-5 计数胶囊 | 1 failed | `.bp-managerCount` = C4 逐字（999px/corner-shape:round/11/500/tabular/line-height 16/interactive 底/label-secondary） | 全绿 |
| R26-6 footer | 2 failed（styles danger 覆写 + body footer 结构） | 左 Button outline sm + IconPlusOutline(14) + 文字；右 `.bp-managerDanger` = C3 逐字（error-primary + 30% 红框 + 8% 红 hover 洗）；Button mock 升级为真 button（className/onClick）——三处既有 Button 消费面核对无 role 查询冲突 | 93/93；footer 无裸 `.bp-managerTool`；createFolder('root') 点击实证 |
| R26-7 死类清理 | 2 failed（metrics toEqual 删键 + 死类负断言） | 类图/常量/规则三处删（grep 亲证零消费者） | **全量 410/410** |

## 门2 · 六门回归

test **410/410**（395 基线 + 15 新钉子）· typecheck **0 错** · lint ok · build ok（lib/index.js 171.6kb）· gate:bundle ok。

## 门3 · 打包冒烟 + 沙箱

- bump `0.1.0-beta.21` → rebuild → `npm pack`（51 files，tarball 含 lib/client.js/index.js/cordis.patch.yml/package.json）。
- 冒烟首轮 6 假阴甄别（非产物缺陷，断言写法问题）：①官方图标为 **external 导入**（BASELINE 整串匹配，bundle 只留导入名——正是门0 必改 1 担心的反面证明：主入口导入正确走了 external）②select 宽度为 `${M.managerSelectMaxWidth}` 运行时插值（R22-4 已知特性，改用 metric 字面量正则）③`"data-icon": "monitor"` 冒号后带空格。修正断言后 **18/18 PASS**（工厂契约/四图标导入名/本地 minus/plus/close 字形零残留/设备+星标 5 枚保留/全部 R26 规则字面/engines.dsh 未动）。
- 沙箱 `DSH_HOME=$(mktemp -d)`：web profile add **准入放行 717ms**（+dsh-browser-plus 0.1.0-beta.21）；dump `# == @deepseek-ai/dsh-web-app, patched by dsh-browser-plus` + `ui-sidebar-browser disabled: true` + 插件行在档；**skipping/warning/error 计数 0**；泄漏三查净（lib 无绝对路径）；沙箱已删。

## 门4 · 生产装版（2026-12-16 当日）

1. 用户手动退出 → 亲证退净（GUI 52841/desktop-host 53453 消失；pgrep 命中为自匹配，`ps -p` 甄别；遗留 **v8web 无头 host** port 3190 属 web profile 不涉 desktop，未动）。
2. `dsh plugin --profile desktop add`：beta.20 → **beta.21**，413ms，准入放行。
3. **cmp 三态合一**：源码==tarball==安装副本逐字节（client.js/index.js 四组 cmp 全过）。
4. 安装副本亲验：四图标导入 ×5、indent 32、corner-shape、bp-managerDanger 在档；`engines.dsh`/peer 区间原样（`>=0.3.0-rc.1 <0.4.0`）。
5. 重启存活：GUI **60786** + desktop-host **61394**，跨两次采样 PID 不变（无崩溃循环）。

## 用户冒烟清单（移交）

①两类行删除钮同列右对齐（trash 红危语汇）②文件夹一眼可辨（folder 图标 + 子行严格右移缩进）③图标与工具栏同字形语言（16 网格）④计数成胶囊 ⑤footer 两端同高同语汇、清除为红危描边 ⑥输入 13px 与标题同号、hover 行有反衬 ⑦长标题 CSS 省略号统一 ⑧滚动回归（12 行上限）⑨书签/设置持久化回读 ⑩翻译链/LLM 下拉回归（R25 面）。
