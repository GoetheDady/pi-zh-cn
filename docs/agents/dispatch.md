# 派活给 Orca worker

用 Orca 的 `worker-start` 把议题交给后台 agent 时，照下面做。每一条都来自实际踩过的坑。

**开工前先对齐 main。** Orca 的 `--worktree new-child` 基于仓库的 `origin/main`，不是你当前分支。先 `git fetch origin && git switch main && git merge --ff-only`，否则子工作区里会有一笔你本地没有的远端提交。

**在 spec 里写死基底。** 无论工作区建在哪，第一句都要求：`git reset --hard <集成分支的完整 sha>`，并让 worker 报回 `git log --oneline -1` 的确认。基错了还照做，等于白跑一趟。

**串行启动。** 一条命令里用 `&` + `wait` 起多个 `worker-start`，在本仓库的 shell 里只会起来第一个，后两个连输出文件都不建。一次起一个，每次约 10 秒。

**用 cherry-pick 收口。** 工作区基底里可能带着与议题无关的远端提交，整支 merge 会把它们带进集成分支。用 `git cherry-pick <worker 报回的 sha>`，冲突自己解。

**清理。** `orca worktree rm --environment local --worktree name:<名称> --force --delete-branch`。报告里 `branchDeleteOutcome: preserved` 的分支说明它无法证明已合并，确认内容已在集成分支后，手工 `git branch -D`。
