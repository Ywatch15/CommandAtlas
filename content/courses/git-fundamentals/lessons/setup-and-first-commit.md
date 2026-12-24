---
title: Setup and Your First Commit
minutes: 15
status: draft
objectives:
  - Set your Git author identity correctly.
  - Initialize a repository, stage files, and create a commit.
items:
  - type: command
    ref: git-config
  - type: command
    ref: git-init
  - type: command
    ref: git-add
  - type: command
    ref: git-commit
practice: []
quiz: null
---

## Why it matters
Every commit records who made the change and what changed. Setting up your identity and understanding the working tree → staging area → commit pipeline eliminates most beginner Git confusion.

## Lesson notes
1. Open the `git-config` reference and set `user.name` and `user.email`.
2. Initialize a scratch folder with `git init`.
3. Create a file, stage it with `git add`, and inspect `git status`.
4. Snapshot it with `git commit -m "chore: initial commit"`.

## Recap
Git tracks snapshots you explicitly stage. Keeping commits small makes diffs, code review, and rollbacks effortless.
