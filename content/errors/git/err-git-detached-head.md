---
slug: err-git-detached-head
title: "You are in 'detached HEAD' state."
tool: git
category: git
platforms: [any]
difficulty: beginner
signatures:
- "You are in 'detached HEAD' state."
- "HEAD detached at <x>"
- "HEAD detached from <x>"
alsoSeenAs:
- git detached head state
- git status says head detached at commit
- committed code while in detached head
- how to exit detached head without losing commits
- git checkout tag put me in detached head
commands: [git-switch, git-checkout, git-branch, git-status, git-log, git-reflog]
relatedTasks: [how-create-and-switch-branch, how-delete-local-branch, how-fix-detached-head]
relatedErrors: [err-git-no-upstream-branch, err-git-failed-to-push-some-refs]
status: draft
---

## What it means
`HEAD` is pointing directly to a specific commit hash instead of a named branch. You can inspect files safely, but any new commits you make here will not belong to a branch and can be orphaned once you switch away.

## Likely causes
1. You checked out a specific commit hash (such as `git checkout a1b2c3d`) to inspect older code.
2. You checked out a tag (such as `git checkout v1.4.0`) or a remote-tracking branch directly (`git checkout origin/main`).
3. A `git bisect` or interactive `git rebase` session is currently paused in the middle of history.

## How to fix it

### 1. Check whether you made new commits in detached HEAD
```bash
git status && git log -n 3 --oneline --decorate
```
> Shows whether `HEAD` is still at an existing commit/tag or has new unbranched commits on top, and whether a `rebase` or `bisect` is in progress.

### 2. Save your commits onto a new branch (if you made changes)
```bash
git switch -c rescue-branch
```
> Creates `rescue-branch` at your current `HEAD` commit and attaches `HEAD` to it immediately so zero work is lost.

### 3. Return to an existing branch (if you were only looking around)
```bash
git switch main
```
> Re-attaches `HEAD` to `main`. (If `git status` shows a bisect in progress, exit cleanly with `git bisect reset` instead.)

### 4. Recover detached commits if you already switched away
```bash
git reflog -n 10 && git switch -c recover-detached <hash>
```
> Lists recent `HEAD` positions so you can grab the hash of the orphaned commit and attach a new branch to it.

## Platform notes
- **Linux, macOS, PowerShell, and cmd:** `git switch` is available in Git 2.23+ across all platforms. On older Git versions, use `git checkout -b rescue-branch` and `git checkout main`.

## Prevent it
- When starting work from a tag or remote branch, create a local branch immediately with `git switch -c my-branch v1.4.0` instead of checking out the tag directly.

## See also
- [git-switch](/command/git-switch)
- [git-branch](/command/git-branch)
- [git-checkout](/command/git-checkout)
- [git-reflog](/command/git-reflog)
