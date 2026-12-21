---
id: cherry-pick-hotfix
title: Cherry-Pick a Hotfix Commit
engine: git-graph
commands: [git-cherry-pick, git-branch, git-commit]
level: advanced
summary: Copy a single bug-fix commit from a feature branch onto main without merging unfinished work.
steps:
  - op: init "init repo"
    caption: Start with c1 on main.
    highlight: [c1]
  - op: switch -c feat/payments
    caption: Create feat/payments from c1.
    highlight: [feat/payments]
  - op: commit "wip checkout"
    caption: Commit unfinished feature work c2 on feat/payments.
    highlight: [c2]
  - op: commit "fix null tax"
    caption: Commit urgent bug fix c3 on feat/payments.
    highlight: [c3]
  - op: switch main
    caption: Switch back to main at c1.
    highlight: [main]
  - op: cherry-pick c3
    caption: Apply c3's changes onto main as new commit c4 without merging c2.
    highlight: [c4, main]
status: published
---
