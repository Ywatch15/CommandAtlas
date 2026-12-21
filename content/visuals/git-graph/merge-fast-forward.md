---
id: merge-fast-forward
title: Fast-Forward Merge
engine: git-graph
commands: [git-merge, git-branch, git-commit]
level: beginner
summary: Watch main fast-forward directly to the feature tip when no divergent commits exist on main.
steps:
  - op: init "init repo"
    caption: Initialize repository with c1 on main.
    highlight: [c1, main]
  - op: checkout -b feat/ui
    caption: Create and switch to feat/ui from c1.
    highlight: [feat/ui]
  - op: commit "card layout"
    caption: Add commit c2 on feat/ui.
    highlight: [c2]
  - op: commit "theme tokens"
    caption: Add commit c3 on feat/ui; main is still an ancestor at c1.
    highlight: [c3]
  - op: checkout main
    caption: Switch back to main at c1.
    highlight: [main, c1]
  - op: merge feat/ui
    caption: Fast-forward main directly to c3 without creating a merge commit.
    highlight: [main, c3]
status: published
---
