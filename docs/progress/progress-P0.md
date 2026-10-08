# Progress — M-P0 立项骨架

> 本文件是 M-P0 阶段的进度台账。2026-10-08 新开（Session 01）。首个阶段无前序文件。
> 验收契约：`docs/plans/2026-10-08-001-p0-foundation-plan.md` 的 R1-R6 验收条目，阶段验收逐条对应给 PASS/FAIL + 证据。

## 里程碑

| 里程碑 | 内容 | 状态 |
|---|---|---|
| M-P0 | 插件可在真实 desktop profile 加载并接管官方内置浏览器 | ⏳ 0/1 批次 |

## 进行中

- Session 01：T00-T03（2026-10-08 启动，阶段 2.5 已批准）

## 待启动

- Session 02（M-P1 核心浏览 parity），前置 = M-P0 收官

## 已完成

（暂无）

## 阶段验收（R1-R6，阶段收官时填）

| 条目 | 内容 | 结论 | 证据 |
|---|---|---|---|
| R1 | client 产物契约：lib/client.js 存在，与 tarball 正本按比较规则一致（id=dsh-browser-plus），purity 自检绿 | 待验 | — |
| R2 | 安装后 Plugins 页显示；browser tab 为我们实现；Cmd+T 到我们的 tab（前半=官方未禁用经 kind 派发；后半=禁用后经 browserPlus.new） | 待验 | — |
| R3 | 移除 bundle 后官方浏览器恢复 | 待验 | — |
| R4 | sanitizeProfile 恢复演练：重置后经 Plugins 页重启用成功 | 待验 | — |
| R5 | typecheck/lint/test/build exit 0；vitest 覆盖 purity+包清单断言 | 待验 | — |
| R6 | T03 preflight：peer 兼容检查通过（红=拒绝场景演练） | 待验 | — |

## 风险

- FR-R1 工厂契约偏差（缓解：tarball 唯一正本 + 逐字节→规范化降级比较 + purity 自检 + 产物断言 gate）
- FR-R2 TypertRemoteService 复杂度（P3 T30 spike，降级路径在案）
- FR-R5 DSH pre-stable 升级（T52 checklist + peer 检查）

## 技术债（台账）

| 债务 | 等级 | 归属 | 依据 |
|---|---|---|---|
| L-1 shadow DOM 注入保真未覆盖（不计 P3 硬门） | 🟢 | P5 复盘（T54） | 定稿§7 FR-R6 / T31-T32 豁免条款 |
| ~~L-2 plugin-manager remove 语义未取证~~ | ~~🟢~~ | ✅ **Session 01 T02 清偿**（remove 实测：deps/bundles/node_modules 三面移除 + 官方行恢复；证据 docs/evidence/T02.md） | — |
| L-3 UA 元素级覆写对共享 partition 影响未实测 | 🟢 | T40 | 定稿§7 FR-R3 |

## 已验锚点（台账）

| 锚点（file:line 或基线项） | 所在 commit | 验证来源 |
|---|---|---|
| （Session 01 执行中登记） | — | — |
