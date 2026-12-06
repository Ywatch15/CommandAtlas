---
slug: undo-git-mistakes
title: Undo Git Mistakes Safely
category: git
difficulty: intermediate
tags: [git, recovery, revert, reset, reflog]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: git-status
    note: Inspect your working tree, staging area, and branch state before undoing anything.
  - command: git-restore
    note: Unstage accidentally added files or discard unwanted local edits safely.
  - command: git-reset
    note: Undo a recent unpushed local commit while keeping your code changes intact.
  - command: git-revert
    note: Undo a commit that was already pushed to a shared branch without rewriting history.
  - command: git-reflog
    note: Recover lost commits if a reset or rebase moved your branch pointer too far.
relatedWorkflows: [feature-branch-workflow, find-the-commit-that-broke-it, start-a-project-and-push-to-github]
status: draft
---

## Overview
Running the wrong undo command in Git can turn a minor mistake into permanently lost work or broken shared history. This workflow matches each mistake—staged files, local commits, pushed commits, or a bad reset—to the safest recovery command in order of lowest to highest risk. Targets Linux, macOS, and Windows shells (PowerShell or Command Prompt); requires Git 2.23+ (for `git restore`).

## Workflow Execution

### Step 1: Check your exact repository state with `git-status`
```bash
git status
```
Shows your current branch, whether you are ahead of `origin`, which files are staged (`Changes to be committed`), which are modified locally (`Changes not staged`), and any untracked files.

Always run `git status` before any undo command. Knowing whether a change is unstaged, staged, committed locally, or already pushed determines which recovery tool is safe to use.

### Step 2: Unstage files or discard local edits with `git-restore`
```bash
git restore --staged .env
```
Removes `.env` from the staging area while keeping the file and your edits untouched on disk. To discard uncommitted edits in a tracked file instead, inspect them first with `git diff config.yaml` before running `git restore config.yaml`.

**Warning:** `git restore <file>` (without `--staged`) permanently overwrites your uncommitted edits in that file with the last committed version. Always check `git diff` first, or save a backup with `git stash push` if you might need those edits later.

### Step 3: Undo an unpushed local commit with `git-reset`
```bash
git reset --soft HEAD~1
```
Moves the current branch back by one commit while keeping all of that commit's changes staged in your index, ready to edit and recommit cleanly.

**Warning:** Avoid `git reset --hard HEAD~1` unless you are certain you want to permanently erase both the commit and all uncommitted working-tree changes—uncommitted files destroyed by `--hard` cannot be recovered from Git. Never use `git reset` on commits already pushed to a shared branch like `main`.

### Step 4: Undo an already-pushed commit safely with `git-revert`
```bash
git revert a1b2c3d
```
Creates a brand-new commit that applies the exact inverse of commit `a1b2c3d` and opens your editor for the revert commit message. Push it normally with `git push`.

Using `git revert` instead of `git reset` on shared branches preserves public history so teammates do not hit diverged-branch errors when they pull.

### Step 5: Recover lost commits after a bad reset with `git-reflog`
```bash
git reflog -n 10
```
Prints a chronological log of every recent position `HEAD` pointed to—including commits orphaned by an accidental `git reset --hard` or failed rebase (for example, `9f8e7d6 HEAD@{2}: commit: Add billing retries`). To restore that lost state safely without overwriting your current branch, create a recovery branch at that hash: `git switch -c recover-work 9f8e7d6`.

Checking `git reflog` is your safety net for committed work: Git keeps unreachable commits for weeks by default before garbage collection removes them.

## References
- [git-status command reference](/command/git-status)
- [git-restore command reference](/command/git-restore)
- [git-reset command reference](/command/git-reset)
- [git-revert command reference](/command/git-revert)
- [git-reflog command reference](/command/git-reflog)
