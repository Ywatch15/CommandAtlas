---
id: reset-hard-head
title: Reset Branch Pointer (reset --hard)
engine: git-graph
commands: [git-reset, git-commit]
level: intermediate
summary: Move the current branch pointer backward with git reset --hard HEAD~1 and observe unreachable commits.
steps:
  - op: init "init repo"
    caption: Start with c1 on main.
    highlight: [c1]
  - op: commit "add auth"
    caption: Commit c2 on main.
    highlight: [c2]
  - op: commit "debug log"
    caption: Accidentally commit c3 on main.
    highlight: [c3]
  - op: reset --hard HEAD~1
    caption: Move main and HEAD back to c2; c3 becomes orphaned (unreachable).
    highlight: [c2, main]
status: published
---
