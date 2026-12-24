---
title: Module 2 — Branching & Recovery Quiz
passMark: 70
questions:
  - id: q1
    type: mcq
    prompt: Which modern command creates and switches to a new branch named `feat/login`?
    options:
      - git switch -c feat/login
      - git push -c feat/login
      - git diff -b feat/login
      - git log -c feat/login
    answer: 0
    explain: "`git switch -c <branch>` creates a new branch and checks it out in one step."
    commandRef: git-switch
  - id: q2
    type: predict
    prompt: What happens when you run `git push -u origin feat/login` the first time?
    code: "git push -u origin feat/login"
    options:
      - Uploads the branch and sets upstream tracking for future `git push`/`git pull`
      - Deletes the remote `main` branch
      - Rebases all local commits automatically
      - Resets your working tree
    answer: 0
    explain: "`-u` (`--set-upstream`) links your local branch to `origin/feat/login`."
    commandRef: git-push
  - id: q3
    type: fix
    prompt: You accidentally committed while in detached HEAD state and want to keep those commits. What should you do first?
    options:
      - git switch -c rescue-branch
      - git clean -fd
      - git init
      - rm -rf .git
    answer: 0
    explain: "Creating a new branch at the current detached HEAD anchors your commits so they are not garbage-collected."
    commandRef: git-switch
  - id: q4
    type: multi
    prompt: Which two commands are commonly used to reconcile divergent local and remote branches?
    options:
      - git pull --rebase
      - git merge
      - git init
      - git status
    answer: [0, 1]
    explain: "Divergent histories are resolved either by rebasing (`git pull --rebase`) or creating a merge commit (`git merge`)."
    commandRef: git-pull
  - id: q5
    type: mcq
    prompt: Why should you avoid committing unfinished work directly on `main`?
    options:
      - It makes review harder and can block teammates
      - Git forbids more than 5 commits on `main`
      - "`git diff` does not work on `main`"
      - "`git status` ignores `main`"
    answer: 0
    explain: "Feature branches isolate work-in-progress so `main` stays stable and reviewable."
    commandRef: git-branch
  - id: q6
    type: mcq
    prompt: Before merging a feature branch into `main`, which command lets you inspect the final code changes?
    options:
      - git diff main...HEAD
      - git init main
      - git config --diff
      - git push --dry-run
    answer: 0
    explain: "`git diff main...HEAD` displays the net changes introduced on your branch since it diverged from `main`."
    commandRef: git-diff
---
