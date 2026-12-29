---
slug: err-git-no-upstream-branch
title: "fatal: The current branch <x> has no upstream branch."
tool: git
category: git
platforms: [any]
difficulty: beginner
signatures:
- "fatal: The current branch <x> has no upstream branch."
- "There is no tracking information for the current branch."
alsoSeenAs:
- git push says current branch has no upstream branch
- git push set upstream origin
- git pull says there is no tracking information for the current branch
- cannot push newly created local branch
commands: [git-push, git-branch, git-status, git-config]
relatedTasks: [how-rename-local-branch, how-connect-local-repo-to-remote, how-create-and-switch-branch]
relatedErrors: [err-git-failed-to-push-some-refs, err-git-src-refspec-does-not-match, err-git-detached-head]
status: draft
---

## What it means
Your local branch is not linked to a matching remote branch yet, so running plain `git push` or `git pull` without arguments does not know which remote branch to push to or pull from.

## Likely causes
1. You created a brand-new local branch (`git switch -c feat/login`) and ran `git push` for the first time without `-u`.
2. You ran `git pull` on a local branch that has never been linked to an `origin/<branch>` tracking branch.
3. The remote tracking branch was deleted after a pull request was merged.

## How to fix it

### 1. Check your current branch and configured remotes
```bash
git branch -vv && git remote -v
```
> Shows your active branch name, whether a `[origin/...]` tracking branch is set, and the remote name (usually `origin`).

### 2. Push and link the upstream branch in one command
```bash
git push -u origin HEAD
```
> Pushes your current branch to `origin` under the same name and sets it as the upstream (`-u` / `--set-upstream`), so future `git push` and `git pull` commands need no extra arguments.

### 3. Link an existing remote branch without pushing (for git pull)
```bash
git branch --set-upstream-to=origin/main main
```
> Connects local `main` to `origin/main` so `git pull` and `git status` track ahead/behind counts automatically.

## Platform notes
- **Linux, macOS, PowerShell, and cmd:** `git push -u origin HEAD` works identically on all platforms and avoids typos in long branch names.

## Prevent it
- Enable automatic upstream creation in Git 2.37+ with `git config --global push.autoSetupRemote true` so plain `git push` links new branches automatically.

## See also
- [git-push](/command/git-push)
- [git-branch](/command/git-branch)
- [git-config](/command/git-config)
