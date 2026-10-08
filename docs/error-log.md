# Error Log（错误登记簿）

> 每条四段式：现象 / 根因 / 修复 / 预防。触发阈值：排查 >15 分钟或导致回滚/数据丢失。

## E-1 同版本 file: tarball 重复安装不更新内容（Session 01 / T02）

- **现象**：修改 cordis.patch.yml 后以同版本号 `pnpm pack` + `dsh plugin add <tgz>`，输出 "Already up to date"，安装副本内容未变（禁用行未落位）。
- **根因**：profile 以 `file:<path>.tgz` 依赖声明安装；pnpm 对同版本 file: spec 判定无变化即复用已装副本，不重新解包。
- **修复**：`npm version 0.1.0-alpha.2 --no-git-tag-version` 后重打包安装 → 内容更新（安装副本禁用行 grep=2 命中）。
- **预防**：开发循环中每次内容变更必须 bump 版本号再 pack（写入 docs/testing.md 协议）；发布渠道（npm/git spec）不受影响。
