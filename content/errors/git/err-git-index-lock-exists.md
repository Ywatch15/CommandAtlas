---
slug: err-git-index-lock-exists
title: "fatal: Unable to create '<x>/.git/index.lock': File exists."
tool: git
category: git
platforms: [any]
difficulty: intermediate
signatures:
- "fatal: Unable to create '<x>/.git/index.lock': File exists."
- "Another git process seems to be running in this repository, e.g."
alsoSeenAs:
- git index lock file exists
- another git process seems to be running in this repository
- git add or git commit stuck on index.lock
- vscode or terminal crashed leaving git locked
commands: [git-status, git-add, git-commit]
relatedTasks: [how-fix-last-commit-message-or-forgotten-file, how-stage-parts-of-a-file, how-untrack-committed-secret-file]
relatedErrors: [err-git-not-a-git-repository, err-git-detected-dubious-ownership]
status: draft
---

## What it means
Git creates `.git/index.lock` while updating the staging index so two Git operations cannot corrupt it at the same time. This error means the lock file is already presentâ€”either another Git process is actively running, or an earlier process crashed and left the lock file behind.

## Likely causes
1. An editor, IDE (such as VS Code Git integration), or background script is running a Git command in the same repository right now.
2. A previous `git` command was killed (`Ctrl+C`, terminal crash, or power loss) before it could remove `.git/index.lock`.
3. Two terminal tabs or CI steps ran write commands (`git add`, `git commit`, `git checkout`) concurrently in the same working tree.

## How to fix it

### 1. Check whether another git process is still running
```bash
ps aux | grep '[g]it'
```
> Lists active `git` processes (on Windows PowerShell, run `Get-Process git -ErrorAction SilentlyContinue`). If a real Git operation is still running, wait for it to finish instead of deleting the lock file.

### 2. Inspect the lock file timestamp to confirm it is stale
```bash
ls -l .git/index.lock
```
> Shows when `.git/index.lock` was created. A file from minutes or hours ago with no active `git` process confirms it is a leftover crash artifact.

### 3. Remove the stale lock file
```bash
rm -f .git/index.lock
```
> **Warning:** Deleting `.git/index.lock` while another Git process is actively writing can corrupt your staging index. Only run `rm -f .git/index.lock` after Step 1 confirms no `git` process is running for this repo.

### 4. Verify the repository state
```bash
git status
```
> Runs cleanly without the lock error and shows your staged and unstaged files.

## Platform notes
- **PowerShell:** Check active processes with `Get-Process git -ErrorAction SilentlyContinue` and remove a verified stale lock with `Remove-Item .git\index.lock`.
- **cmd:** Check with `tasklist /FI "IMAGENAME eq git.exe"` and remove with `del .git\index.lock`.

## Prevent it
- Let IDE background Git refreshes finish before running heavy Git commands in the terminal, and avoid forcefully killing `git` mid-write.

## See also
- [git-status](/command/git-status)
- [git-add](/command/git-add)
- [git-commit](/command/git-commit)
