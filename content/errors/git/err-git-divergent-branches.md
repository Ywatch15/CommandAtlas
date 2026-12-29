---
slug: err-git-divergent-branches
title: "fatal: Need to specify how to reconcile divergent branches."
tool: git
category: git
platforms: [any]
difficulty: intermediate
signatures:
- "fatal: Need to specify how to reconcile divergent branches."
- "hint: You have divergent branches and need to specify how to reconcile them."
- "fatal: Not possible to fast-forward, aborting."
alsoSeenAs:
- git pull says you have divergent branches
- git pull need to specify how to reconcile divergent branches
- git pull not possible to fast-forward aborting
- git pull stopped working after updating git
commands: [git-pull, git-merge, git-rebase, git-fetch, git-log, git-config]
relatedTasks: [how-fetch-updates-without-merging, how-pull-without-merge-commits, how-transplant-branch-onto-new-base]
relatedErrors: [err-git-failed-to-push-some-refs, err-git-merge-conflict, err-git-local-changes-overwritten-by-merge]
status: draft
---

## What it means
Your local branch and its remote tracking branch both have new commits the other does not have, so Git cannot simply fast-forward. Modern Git refuses to guess whether you want to merge or rebase and asks you to choose explicitly.

## Likely causes
1. You committed locally while a teammate pushed different commits to the same remote branch, and no default `pull.rebase` or `pull.ff` strategy is configured.
2. Your Git config has `pull.ff only` enabled, which intentionally aborts with `Not possible to fast-forward, aborting.` whenever branches diverge.
3. Someone force-pushed or rewrote the remote branch after you last pulled.

## How to fix it

### 1. Inspect commits on both sides before reconciling
```bash
git fetch origin && git log --oneline --graph --left-right HEAD...origin/main
```
> Displays `<` for your local commits and `>` for incoming remote commits so you can see exactly how the two histories diverged.

### 2. Reconcile this pull with rebase (linear history)
```bash
git pull --rebase
```
> Replays your local commits cleanly on top of the remote commits without creating an extra merge commit. Only use this when your local commits have not been pushed to a shared branch.

### 3. Or reconcile this pull with a merge commit
```bash
git pull --no-rebase
```
> Combines both histories with an explicit merge commit, preserving the exact branching record.

### 4. Set your preferred default strategy permanently
```bash
git config --global pull.rebase true
```
> Sets rebase as your default for future `git pull` commands (use `false` for merge commits, or `git config --global pull.ff only` if you prefer Git to stop and let you decide manually).

## Platform notes
- **Linux, macOS, PowerShell, and cmd:** Identical across all platforms starting in Git 2.33+, when diverging pulls without a configured strategy changed from a warning to a hard stop.

## Prevent it
- Set a deliberate global default once (`pull.rebase true`, `pull.rebase false`, or `pull.ff only`) so `git pull` behaves predictably across every repository.
- Run `git fetch` and check `git status` before pulling when working on busy shared branches.

## See also
- [git-pull](/command/git-pull)
- [git-rebase](/command/git-rebase)
- [git-merge](/command/git-merge)
- [git-config](/command/git-config)
