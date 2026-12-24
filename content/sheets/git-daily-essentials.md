---
title: Git Daily Essentials Sheet
description: A focused, ordered checklist covering daily Git setup, branching, collaboration, and error recovery.
level: beginner
estimatedHours: 3
status: draft
sections:
  - title: Repository Setup & First Commits
    items:
      - type: command
        ref: git-config
        note: Set user.name, user.email, and default pull behavior once.
      - type: command
        ref: git-init
        note: Initialize a local repository cleanly.
      - type: command
        ref: git-status
        note: Check staged vs unstaged changes before every commit.
      - type: command
        ref: git-add
        note: Stage only intentional hunks or files.
      - type: command
        ref: git-commit
        note: Write concise, atomic commit messages.
  - title: Branching & Collaboration
    items:
      - type: command
        ref: git-switch
        note: Create and switch branches with the modern command.
      - type: command
        ref: git-diff
        note: Inspect changes before committing or opening a PR.
      - type: command
        ref: git-pull
      - type: command
        ref: git-push
      - type: workflow
        ref: feature-branch-workflow
        note: Follow the end-to-end feature branch loop.
  - title: Common Git Errors
    items:
      - type: error
        ref: err-git-author-identity-unknown
      - type: error
        ref: err-git-detached-head
      - type: error
        ref: err-git-divergent-branches
      - type: workflow
        ref: undo-git-mistakes
---

Work top to bottom and check off each item as you practice it in a scratch repository.
