---
slug: err-git-local-changes-overwritten-by-merge
title: "error: Your local changes to the following files would be overwritten by merge:"
tool: git
category: git
platforms: [any]
difficulty: beginner
signatures:
- "error: Your local changes to the following files would be overwritten by merge:"
- "error: The following untracked working tree files would be overwritten by merge:"
- "Please commit your changes or stash them before you merge."
- "error: cannot pull with rebase: You have unstaged changes."
alsoSeenAs:
- git pull failed local changes would be overwritten by merge
- cannot git pull because of unstaged changes
- git pull says commit your changes or stash them before you merge
- untracked working tree files would be overwritten by merge
commands: [git-pull, git-merge, git-stash, git-restore, git-commit, git-status]
relatedTasks: [how-discard-unsaved-file-changes, how-merge-feature-into-main, how-bring-back-stashed-work]
relatedErrors: [err-git-local-changes-overwritten-by-checkout, err-git-merge-conflict, err-git-divergent-branches]
status: draft
---

## What it means
`git pull` or `git merge` stopped because incoming commits modify files that also have uncommitted local edits (or conflicting untracked files) in your working tree. Git aborted to avoid wiping out your local changes.

## Likely causes
1. You edited a tracked file locally without committing it, and someone pushed a new commit modifying that same file.
2. A local untracked file collides with a new file added in the incoming commits.
3. On a server deployment checkout, someone edited a tracked config file directly on disk before running `git pull`.

## How to fix it

### 1. Check which local files conflict with the pull
```bash
git status -s && git diff --stat
```
> Shows every modified and untracked file in your working tree so you can see whether the local edits are intentional.

### 2. Stash local edits, pull, and re-apply them
```bash
git stash push -u -m "before pull" && git pull && git stash pop
```
> Moves your local changes out of the way, pulls incoming commits cleanly, and re-applies your edits on top (resolving any conflict if both touched the same lines).

### 3. Commit your local changes first if they belong in history
```bash
git add path/to/file && git commit -m "Save local changes" && git pull --rebase
```
> Turns your local work into a real commit before integrating upstream commits.

### 4. Discard unwanted local edits before pulling (destructive)
```bash
git diff path/to/file
git restore path/to/file && git pull
```
> **Warning:** `git restore` permanently erases uncommitted edits in `path/to/file` with no reflog recovery. Always review `git diff path/to/file` first.

## Platform notes
- **Linux, macOS, PowerShell, and cmd:** Identical across all platforms. If `git pull --rebase` is configured, Git prints `error: cannot pull with rebase: You have unstaged changes.`—you can either stash manually or pass `git pull --rebase --autostash`.

## Prevent it
- Keep environment-specific files (`.env`, local configs) listed in `.gitignore` so server edits never collide with tracked repository files.
- Enable automatic stashing during rebased pulls with `git config --global rebase.autoStash true`.

## See also
- [git-pull](/command/git-pull)
- [git-merge](/command/git-merge)
- [git-stash](/command/git-stash)
- [git-restore](/command/git-restore)
