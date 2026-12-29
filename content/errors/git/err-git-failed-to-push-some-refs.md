---
slug: err-git-failed-to-push-some-refs
title: "error: failed to push some refs to '<x>'"
tool: git
category: git
platforms: [any]
difficulty: beginner
signatures:
- "error: failed to push some refs to '<x>'"
- "! [rejected] <x> -> <x> (fetch first)"
- "! [rejected] <x> -> <x> (non-fast-forward)"
- "! [rejected] <x> -> <x> (remote rejected)"
alsoSeenAs:
- git push rejected fetch first
- git push failed non-fast-forward
- git failed to push some refs to github
- updates were rejected because the remote contains work that you do not have locally
- cannot git push to main branch
commands: [git-push, git-pull, git-fetch, git-rebase, git-merge, git-log]
relatedTasks: [how-transplant-branch-onto-new-base, how-extract-subfolder-into-new-repo, how-fetch-updates-without-merging]
relatedErrors: [err-git-divergent-branches, err-git-merge-conflict, err-git-refusing-to-merge-unrelated-histories, err-git-no-upstream-branch]
status: draft
---

## What it means
The remote repository rejected your `git push` because the remote branch has commits your local branch does not have (or a server rule blocked the push). Git stopped to prevent overwriting someone else's commits.

## Likely causes
1. A teammate (or you from another machine, or a GitHub web edit) pushed new commits to the remote branch after your last pull.
2. You initialized a brand-new repository on GitHub with a `README` or `.gitignore` and tried to push local commits without pulling first.
3. You rebased or amended commits on a branch that was already pushed, changing its commit hashes.
4. A branch protection rule or pre-receive hook on the server blocked direct pushes to `main`.

## How to fix it

### 1. Fetch and inspect what changed on the remote
```bash
git fetch origin && git log --oneline --graph --decorate --all -n 10
```
> Shows how your local branch and `origin/<branch>` diverged before you combine them.

### 2. Integrate remote commits and push again
```bash
git pull --rebase origin main && git push origin main
```
> Replays your local commits cleanly on top of the remote commits (use `git pull --no-rebase origin main` if your team prefers merge commits) and pushes the updated branch.

### 3. Update a private feature branch after an intentional rebase
```bash
git push --force-with-lease origin feat/my-branch
```
> **Warning:** Force-pushing rewrites remote history and breaks collaborators if used on shared branches like `main`. Verify you are on your own feature branch with `git branch --show-current` first. `--force-with-lease` refuses to overwrite the remote if new commits arrived since your last `git fetch`.

### 4. Push to a new branch if main is protected
```bash
git switch -c fix/my-changes && git push -u origin fix/my-changes
```
> Creates a new branch and pushes it cleanly so you can open a pull request instead of pushing directly to a protected branch.

## Platform notes
- **Linux, macOS, PowerShell, and cmd:** Behavior and error wording are identical across all platforms.

## Prevent it
- Run `git pull` before starting new work on an existing branch.
- Work on feature branches instead of committing directly to `main`.

## See also
- [git-push](/command/git-push)
- [git-pull](/command/git-pull)
- [git-fetch](/command/git-fetch)
- [git-rebase](/command/git-rebase)
