---
title: Recovering From Common Git Errors
minutes: 20
status: draft
objectives:
  - Fix missing author identity errors.
  - Recover safely from detached HEAD and divergent branch errors.
items:
  - type: error
    ref: err-git-author-identity-unknown
  - type: error
    ref: err-git-detached-head
  - type: error
    ref: err-git-divergent-branches
  - type: workflow
    ref: undo-git-mistakes
practice: []
quiz: git-fundamentals/module-2-branches
---

## Why it matters
Git rarely loses committed work — most scary messages simply mean Git paused to protect you from overwriting history.

## Lesson notes
- Detached HEAD: create a branch immediately if you made commits you want to keep.
- Divergent branches: choose merge vs rebase explicitly instead of guessing.
- Missing identity: check `git config --list --show-origin`.

## Recap
Pass the Module 2 quiz after completing all lessons to unlock your Course Completion certificate when signed in.
