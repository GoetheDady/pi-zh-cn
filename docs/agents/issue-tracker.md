# 议题跟踪：GitHub

用 GitHub 命令行工具 `gh` 操作议题。首次创建前，用 `gh repo view --json nameWithOwner` 确认目标是本仓库；若指向原项目而非当前派生仓库，先纠正目标。

- 新建议和方案：`gh issue create --title "<标题>" --body-file <正文文件>`。
- 读取：`gh issue view <编号> --json number,title,body,labels,comments`，编号也可用议题网址替代。
- 查询：`gh issue list --state open`，需要时用 `--label` 筛选。
- 评论：`gh issue comment <编号> --body "<说明>"`。
- 标签：`gh issue edit <编号> --add-label "<标签>"` 或 `--remove-label "<标签>"`。
- 关闭：先评论说明，再运行 `gh issue close <编号>`。

**PRs as a request surface: no.**

## Wayfinding operations

路线图是记录决策进展的父议题，使用 `wayfinder:map`；决策议题是其子议题，只使用对应的 `wayfinder:<类型>`（`research`、`prototype`、`grilling` 或 `task`）。首次使用时补建缺少的专用标签。

- 归属：`gh issue edit <路线图编号> --add-sub-issue <子议题编号>`。
- 阻塞：`gh issue edit <子议题编号> --add-blocked-by <阻塞议题编号>`。阻塞议题都关闭后才可开始；仅在 GitHub 不支持这些关系时，用路线图正文的子议题清单、子议题正文的 `Part of #<路线图编号>` 和 `Blocked by: #<阻塞议题编号>` 记录对应关系。
- 查询：按路线图顺序选首个未关闭、未指派且无未关闭阻塞的子议题。使用原生关系时，可用 `gh api --paginate 'repos/{owner}/{repo}/issues/<路线图编号>/sub_issues' --jq '.[] | select(.state == "open" and (.assignees | length) == 0 and .issue_dependencies_summary.blocked_by == 0) | {number, title, html_url}'`。
- 认领：先运行 `gh issue edit <子议题编号> --add-assignee @me`，再开始调查或讨论。
- 结案：先在子议题评论中记录答案，再关闭它，最后在路线图的 `Decisions so far` 中追加一行带标题链接的摘要。
