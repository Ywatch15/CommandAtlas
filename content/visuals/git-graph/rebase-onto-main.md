---
id: rebase-onto-main
title: Rebase Feature Branch onto Main
engine: git-graph
commands: [git-rebase, git-branch, git-commit]
level: intermediate
summary: Replay feature commits on top of the latest main commit for a linear history, leaving old commits orphaned.
steps:
  - op: init "init repo"
    caption: Start with c1 on main.
    highlight: [c1]
  - op: switch -c feat/search
    caption: Create feat/search from c1.
    highlight: [feat/search]
  - op: commit "index builder"
    caption: Commit c2 on feat/search.
    highlight: [c2]
  - op: switch main
    caption: Switch back to main.
    highlight: [main]
  - op: commit "bump deps"
    caption: Advance main to c3 while feat/search is in progress.
    highlight: [c3]
  - op: switch feat/search
    caption: Switch to feat/search before rebasing.
    highlight: [feat/search]
  - op: rebase main
    caption: Replay c2 as new commit c4 on top of c3; original c2 becomes orphaned.
    highlight: [c4, feat/search]
status: published
---
