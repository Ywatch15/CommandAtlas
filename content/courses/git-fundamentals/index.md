---
title: Git Fundamentals for Developers
subtitle: Go from your first local commit to confident feature branches and recovery workflows.
audience: student
level: beginner
estimatedHours: 2.5
status: draft
outcomes:
  - Configure Git identity and inspect repository status accurately.
  - Record clean, focused commits and push them safely to a remote.
  - Use feature branches, diffs, and pull/merge workflows without losing work.
  - Diagnose and recover from common Git errors like detached HEAD and divergent branches.
prerequisites: []
modules:
  - title: Module 1 — Core Local Workflow
    lessons:
      - setup-and-first-commit
      - inspecting-history-and-diffs
  - title: Module 2 — Branching & Safe Recovery
    lessons:
      - feature-branches-and-sync
      - recovering-from-git-errors
finalProject:
  title: Mini Team Repo Walkthrough
  brief: Create a local repo, ship a change on a feature branch, inspect the diff, and fix a simulated detached HEAD cleanly.
  checklist:
    - Configure user.name and user.email globally or locally.
    - Make two atomic commits on a feature branch.
    - Inspect git diff against main before merging.
    - Verify git status is clean after recovery.
---

This track layers curated explanations and quizzes directly over CommandAtlas reference pages so you never study duplicate material.
