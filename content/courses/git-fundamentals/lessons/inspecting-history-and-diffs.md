---
title: Inspecting Status, History, and Diffs
minutes: 20
status: draft
objectives:
  - Check tracked, untracked, and staged states with git status.
  - Review changes with git diff and recent commits with git log.
items:
  - type: command
    ref: git-status
  - type: command
    ref: git-diff
  - type: command
    ref: git-log
practice: []
quiz: git-fundamentals/module-1-core
---

## Why it matters
Reading your own changes before committing catches stray debug logs, accidental secrets, and unintended edits before teammates ever see them.

## Lesson notes
- Run `git status` before and after staging to confirm exact state.
- Use `git diff` for unstaged changes and `git diff --staged` before committing.
- Use `git log --oneline -n 10` for a crisp history overview.

## Recap
Complete the Module 1 quiz below to verify your understanding of setup, staging, diffs, and history.
