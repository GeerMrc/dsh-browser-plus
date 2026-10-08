# Error Log（错误登记簿）

> 每条四段式：现象 / 根因 / 修复 / 预防。触发阈值：排查 >15 分钟或导致回滚/数据丢失。

## E-1 同版本 file: tarball 重复安装不更新内容（Session 01 / T02）

- **现象**：修改 cordis.patch.yml 后以同版本号 `pnpm pack` + `dsh plugin add <tgz>`，输出 "Already up to date"，安装副本内容未变（禁用行未落位）。
- **根因**：profile 以 `file:<path>.tgz` 依赖声明安装；pnpm 对同版本 file: spec 判定无变化即复用已装副本，不重新解包。
- **修复**：`npm version 0.1.0-alpha.2 --no-git-tag-version` 后重打包安装 → 内容更新（安装副本禁用行 grep=2 命中）。
- **预防**：开发循环中每次内容变更必须 bump 版本号再 pack（写入 docs/testing.md 协议）；发布渠道（npm/git spec）不受影响。

## E-2 多文件 git add 串联在验证链中被静默丢弃（Session 02-a / T12，阶段 4 阻断 B1）

- **现象**：阶段 4 审核发现 4 个源文件（controller/frame/page/controller.spec）存在于工作树与 tarball 但不在任何 commit——fresh clone 不可复现，且首次全量验证（工作树口径）全绿掩盖了缺口。
- **根因**：`git add <files> && pnpm typecheck && ... commit` 串联——typecheck 失败（exit 2）中断 `&&` 链，整组 add 未发生；修复 typecheck 后重跑时只 add 了改动过的单个文件，未恢复原 add 清单。
- **修复**：补提交（84e188a）+ `git archive HEAD` clean-room 复现全量四命令+gate+51 例全绿（直调二进制绕过 pnpm deps 检查）；evidence 归属同步更正。
- **预防**：①git add 不与验证命令串联（add→status 核对→验证→commit）；②每次 commit 前必查 `git status --short` 无未跟踪源文件；③阶段 4 审核固定含"clean 树复现"检查（本轮已验有效）。
