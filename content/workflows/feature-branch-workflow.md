---
slug: feature-branch-workflow
title: Ship a Change With a Feature Branch
category: git
difficulty: intermediate
tags: [git, branching, rebase, workflow, collaboration]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: git-switch
    note: Create and switch to a dedicated feature branch off an up-to-date main branch.
  - command: git-commit
    note: Record small, focused commits on your feature branch without touching main.
  - command: git-rebase
    note: Replay your feature commits onto the latest upstream main to resolve conflicts cleanly.
  - command: git-push
    note: Push your feature branch to the remote repository for review or pull request checks.
  - command: git-merge
    note: Merge the approved feature branch into main and clean up the local branch.
relatedWorkflows: [start-a-project-and-push-to-github, undo-git-mistakes, find-the-commit-that-broke-it]
status: draft
---

## Overview
Committing work directly onto `main` makes code review difficult and risks breaking teammates' builds with half-finished changes. This workflow isolates your work on a dedicated feature branch, syncs it with the latest upstream `main`, pushes it safely for review, and merges it cleanly. Targets Linux, macOS, and Windows shells (PowerShell or Command Prompt); requires Git 2.23+ (for `git switch`) and an existing remote named `origin`.

## Workflow Execution

### Step 1: Create an isolated feature branch with `git-switch`
```bash
git switch main && git pull --ff-only && git switch -c feat/add-healthcheck
```
Switches to `main`, fast-forwards it to match `origin/main`, and creates and checks out a new branch named `feat/add-healthcheck` (`Switched to a new branch 'feat/add-healthcheck'`).

Starting from a fresh `main` minimizes merge conflicts later and keeps `main` clean so you can switch back to fix an urgent bug at any time without mixing changes.

### Step 2: Record focused snapshots with `git-commit`
```bash
git add src/health.js tests/health.test.js && git commit -m "Add /health endpoint and unit test"
```
Stages only the files belonging to this feature and writes a commit on `feat/add-healthcheck`, printing the short commit hash and changed-file summary.

Making small, logical commits on your feature branch makes code reviews straightforward and lets you revert or bisect individual changes if a bug appears later.

### Step 3: Replay your branch onto the latest `main` with `git-rebase`
```bash
git fetch origin && git rebase origin/main
```
Downloads new commits from `origin` without altering your local branches, then replays your feature commits cleanly on top of the latest `origin/main`. If a conflict pauses the rebase, resolve the marked files, stage them with `git add <file>`, and run `git rebase --continue` (or `git rebase --abort` to cancel safely).

Rebasing a *private* feature branch before pushing keeps history linear and lets you test your code against the newest changes from teammates before opening a pull request. Never rebase a shared branch that other teammates are actively committing to.

### Step 4: Publish the feature branch with `git-push`
```bash
git push -u origin feat/add-healthcheck
```
Uploads `feat/add-healthcheck` to `origin` and sets upstream tracking (`-u`) so you can open a pull request.

**Warning:** If you already pushed `feat/add-healthcheck` earlier and rebased it in Step 3, never use `git push --force`, which can silently overwrite a teammate's commits. Use `git push --force-with-lease` instead so Git aborts if the remote branch changed unexpectedly.

### Step 5: Integrate the finished branch with `git-merge`
```bash
git switch main && git pull --ff-only && git merge --no-ff feat/add-healthcheck && git push origin main
```
Switches back to `main`, ensures it is current, merges `feat/add-healthcheck` with a clear merge commit (`--no-ff`), and pushes the updated `main` branch (or complete the merge through your Git host's pull request button instead). Afterward, delete the merged local branch with `git branch -d feat/add-healthcheck`.

Merging only after rebasing and testing ensures `main` stays deployable and every feature enters history cleanly.

## References
- [git-switch command reference](/command/git-switch)
- [git-commit command reference](/command/git-commit)
- [git-rebase command reference](/command/git-rebase)
- [git-push command reference](/command/git-push)
- [git-merge command reference](/command/git-merge)
