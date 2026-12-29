---
slug: err-git-local-changes-overwritten-by-checkout
title: "error: Your local changes to the following files would be overwritten by checkout:"
tool: git
category: git
platforms: [any]
difficulty: beginner
signatures:
- "error: Your local changes to the following files would be overwritten by checkout:"
- "error: The following untracked working tree files would be overwritten by checkout:"
- "Please commit your changes or stash them before you switch branches."
alsoSeenAs:
- git switch or checkout refused because of uncommitted changes
- local changes would be overwritten by checkout
- cannot switch branch in git without losing changes
- untracked working tree files would be overwritten by checkout
commands: [git-checkout, git-switch, git-stash, git-restore, git-commit, git-status]
relatedTasks: [how-discard-unsaved-file-changes, how-create-and-switch-branch, how-move-uncommitted-changes-to-new-branch]
relatedErrors: [err-git-local-changes-overwritten-by-merge, err-git-merge-conflict]
status: draft
---

## What it means
Git refused to switch branches because one or more modified or untracked files in your working tree differ on the target branch. Switching anyway would overwrite your unsaved edits.

## Likely causes
1. You edited tracked files on your current branch without committing or stashing them before running `git switch` or `git checkout`.
2. An untracked file on disk has the same path as a file tracked on the target branch.
3. A build tool or IDE auto-modified a tracked file (such as `package-lock.json`).

## How to fix it

### 1. Inspect the exact modified or untracked files
```bash
git status -s && git diff --stat
```
> Lists every modified (`M`) and untracked (`??`) file so you can decide whether to keep, stash, or discard those edits.

### 2. Stash your edits temporarily and switch branches
```bash
git stash push -u -m "wip before switch" && git switch target-branch
```
> Saves both tracked edits and untracked files (`-u`) onto the stash stack, then switches cleanly. Re-apply them later with `git stash pop`.

### 3. Commit your work-in-progress to the current branch instead
```bash
git add -A && git commit -m "WIP: save local edits" && git switch target-branch
```
> Records your edits safely on the current branch before switching.

### 4. Discard unwanted local edits (destructive)
```bash
git diff path/to/file
git restore path/to/file && git switch target-branch
```
> **Warning:** `git restore` permanently discards uncommitted edits to `path/to/file` and they cannot be recovered from `git reflog`. Review `git diff path/to/file` first to confirm you do not need those changes.

## Platform notes
- **Linux, macOS, PowerShell, and cmd:** Commands are identical across all platforms. Use `git switch` (Git 2.23+) for branch switching and `git restore` for discarding file edits to avoid overloading `git checkout`.

## Prevent it
- Check `git status -s` before switching branches, or use `git worktree add` when you frequently need two branches checked out side by side.

## See also
- [git-switch](/command/git-switch)
- [git-stash](/command/git-stash)
- [git-restore](/command/git-restore)
- [git-checkout](/command/git-checkout)
