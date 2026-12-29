---
slug: err-git-remote-origin-already-exists
title: "error: remote <x> already exists."
tool: git
category: git
platforms: [any]
difficulty: beginner
signatures:
- "error: remote <x> already exists."
- "fatal: remote <x> already exists."
alsoSeenAs:
- git remote add origin says remote origin already exists
- how to change git remote url
- cannot add github origin because it already exists
- replace existing git remote origin
commands: [git-remote, git-fetch, git-push]
relatedTasks: [how-check-or-change-remote-url, how-connect-local-repo-to-remote, how-delete-remote-branch]
relatedErrors: [err-git-repository-not-found, err-git-failed-to-push-some-refs]
status: draft
---

## What it means
You ran `git remote add origin <url>` (or another remote name), but a remote with that exact name is already configured in `.git/config`.

## Likely causes
1. You cloned the repository (which automatically creates `origin`) and later ran `git remote add origin` again.
2. You moved the repository to a new URL (or switched from HTTPS to SSH) and tried `add` instead of `set-url`.
3. You intended to add a second remote (such as `upstream` for a fork) but reused the name `origin`.

## How to fix it

### 1. Check the currently configured remotes
```bash
git remote -v
```
> Prints each remote name and its fetch/push URLs so you can see where `origin` currently points.

### 2. Update the existing remote URL in place
```bash
git remote set-url origin git@github.com:user/new-repo.git && git remote -v
```
> Replaces the URL for `origin` without deleting tracking branches, then confirms the updated fetch and push URLs.

### 3. Or add a second remote under a different name
```bash
git remote add upstream [https://github.com/original-org/repo.git](https://github.com/original-org/repo.git) && git remote -v
```
> Keeps `origin` intact and registers the second repository as `upstream`.

### 4. Remove an unused remote if you want to start fresh
```bash
git remote remove origin
```
> Deletes the `origin` entry cleanly so you can re-add it if needed.

## Platform notes
- **Linux, macOS, PowerShell, and cmd:** Older Git versions printed `fatal: remote origin already exists.`; newer versions print `error: remote origin already exists.`. The fix commands are identical across all platforms.

## Prevent it
- Run `git remote -v` before adding a remote, and use `git remote set-url` whenever updating an existing remote address.

## See also
- [git-remote](/command/git-remote)
- [git-fetch](/command/git-fetch)
- [git-push](/command/git-push)
