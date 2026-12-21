---
id: merge-no-ff
title: Three-Way Merge (--no-ff)
engine: git-graph
commands: [git-merge, git-branch, git-commit]
level: intermediate
summary: Preserve feature branch topology with a two-parent merge commit using --no-ff.
steps:
  - op: init "init repo"
    caption: Start with c1 on main.
    highlight: [c1]
  - op: switch -c feat/api
    caption: Branch off c1 onto feat/api.
    highlight: [feat/api]
  - op: commit "add endpoint"
    caption: Commit c2 on feat/api.
    highlight: [c2]
  - op: switch main
    caption: Return to main and advance it independently.
    highlight: [main]
  - op: commit "hotfix config"
    caption: Commit c3 on main; histories have now diverged.
    highlight: [c3]
  - op: merge --no-ff feat/api
    caption: Create merge commit c4 on main with two parents (c3 and c2).
    highlight: [c4, main]
status: published
---
