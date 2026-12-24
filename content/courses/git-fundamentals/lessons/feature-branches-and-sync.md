---
title: Feature Branches and Remote Sync
minutes: 20
status: draft
objectives:
  - Switch to a dedicated feature branch off main.
  - Pull upstream updates and push your branch cleanly.
items:
  - type: command
    ref: git-switch
  - type: command
    ref: git-pull
  - type: command
    ref: git-push
  - type: workflow
    ref: feature-branch-workflow
practice: []
quiz: null
---

## Why it matters
Working directly on `main` makes review painful and risks blocking collaborators. Dedicated branches isolate experiments and simplify code review.

## Lesson notes
- Start every task from an updated `main` branch.
- Create a branch with `git switch -c feat/my-change`.
- Push with `git push -u origin feat/my-change` so tracking is set.

## Recap
Isolate work on feature branches, pull before pushing, and keep each branch focused on one clear outcome.
