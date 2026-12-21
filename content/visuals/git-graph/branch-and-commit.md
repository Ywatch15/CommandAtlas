---
id: branch-and-commit
title: Branching and Making Commits
engine: git-graph
commands: [git-branch, git-switch, git-commit]
level: beginner
summary: See how creating a feature branch isolates new commits from main while advancing its own branch pointer.
steps:
  - op: init "init repo"
    caption: Start with an initial commit c1 on the main branch.
    highlight: [c1, main]
  - op: commit "add router"
    caption: Make a second commit c2 on main; main advances to c2.
    highlight: [c2, main]
  - op: switch -c feat/auth
    caption: Create and switch to feat/auth pointing at c2.
    highlight: [feat/auth]
  - op: commit "login form"
    caption: Commit c3 on feat/auth; main stays safely at c2.
    highlight: [c3, feat/auth]
  - op: switch main
    caption: Switch HEAD back to main at c2 without affecting feat/auth.
    highlight: [main, c2]
status: published
---
