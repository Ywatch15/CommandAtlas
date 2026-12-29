---
slug: err-git-refusing-to-merge-unrelated-histories
title: "fatal: refusing to merge unrelated histories"
tool: git
category: git
platforms: [any]
difficulty: intermediate
signatures:
- "fatal: refusing to merge unrelated histories"
alsoSeenAs:
- git pull says refusing to merge unrelated histories
- git merge refusing to merge unrelated histories
- cannot pull github repo after git init locally
- git refuses to combine two repositories
commands: [git-pull, git-merge, git-fetch, git-log]
relatedTasks: [how-fetch-updates-without-merging, how-compare-two-branches, how-extract-subfolder-into-new-repo]
relatedErrors: [err-git-failed-to-push-some-refs, err-git-merge-conflict, err-git-divergent-branches]
status: draft
---

## What it means
Git refused to merge two branches because they do not share a common root commit. Since Git 2.9, combining two separate commit histories is blocked by default to prevent accidentally merging unrelated repositories.

## Likely causes
1. You ran `git init` and committed locally, then added a new GitHub/GitLab remote that was initialized with its own `README`, `.gitignore`, or `LICENSE` commit.
2. You are intentionally combining two separate projects or branches created with `git checkout --orphan`.
3. A `.git` directory was recreated from scratch inside an existing project folder and connected to an older remote.

## How to fix it

### 1. Confirm both branches are truly for the same repository
```bash
git fetch origin && git log --oneline -n 5 && git log --oneline origin/main -n 5
```
> Prints the top commits on your local branch and `origin/main`. Verify you connected to the right remote repository before merging the two histories.

### 2. Allow the unrelated history merge once
```bash
git pull origin main --allow-unrelated-histories
```
> Combines the remote history with your local commits into a single merge commit. If both sides created the same file (such as `README.md`), resolve the conflict markers, then run `git add . && git commit`.

### 3. Push the unified history back to the remote
```bash
git push -u origin main
```
> Uploads the merged history so future `git pull` and `git push` commands share a common ancestor and work normally.

## Platform notes
- **Linux, macOS, PowerShell, and cmd:** Flag name and error wording are identical across all platforms.

## Prevent it
- Create empty remote repositories (without a template `README` or `.gitignore`) when pushing an existing local Git repo, or `git clone` the initialized remote first and copy your files into it.

## See also
- [git-pull](/command/git-pull)
- [git-merge](/command/git-merge)
- [git-fetch](/command/git-fetch)
- [git-log](/command/git-log)
