---
title: Module 1 — Core Local Git Quiz
passMark: 70
questions:
  - id: q1
    type: mcq
    prompt: Which command displays the exact config file defining each Git setting?
    options:
      - git config --list --show-origin
      - git status --origin
      - git init --show-config
      - git log --config
    answer: 0
    explain: "`--show-origin` prints the source file path (system, global, or local) next to each resolved key/value pair."
    commandRef: git-config
  - id: q2
    type: mcq
    prompt: Which command moves a modified file into the staging area?
    options:
      - git commit
      - git add
      - git diff
      - git log
    answer: 1
    explain: "`git add` stages changes so they are included in the next commit snapshot."
    commandRef: git-add
  - id: q3
    type: predict
    prompt: What does `git diff` show by default when you have already staged a file with `git add`?
    code: "git add app.js\ngit diff"
    options:
      - Only changes that are NOT yet staged
      - Only commits already pushed to origin
      - Every commit in the repository
      - Only deleted branches
    answer: 0
    explain: "`git diff` compares working tree vs index (staging area). Use `git diff --staged` to view staged changes."
    commandRef: git-diff
  - id: q4
    type: multi
    prompt: Which statements about `git commit` are true?
    options:
      - It records staged changes in local history
      - It automatically pushes to GitHub
      - It includes author name and email metadata
      - It deletes your working directory
    answer: [0, 2]
    explain: "`git commit` saves staged snapshots locally with author metadata; pushing requires a separate `git push`."
    commandRef: git-commit
  - id: q5
    type: fix
    prompt: You ran `git commit` on a fresh machine and saw "Author identity unknown". Which command fixes it globally?
    options:
      - git init --global
      - git config --global user.name "Alex" && git config --global user.email "alex@example.com"
      - git add --author "Alex"
      - git status --reset
    answer: 1
    explain: "Git requires `user.name` and `user.email` to stamp commit author metadata."
    commandRef: git-config
  - id: q6
    type: mcq
    prompt: Which command prints a compact one-line-per-commit history?
    options:
      - git log --oneline
      - git status --short
      - git diff --stat
      - git init --compact
    answer: 0
    explain: "`git log --oneline` abbreviates commit hashes and shows only the commit subject line."
    commandRef: git-log
---
