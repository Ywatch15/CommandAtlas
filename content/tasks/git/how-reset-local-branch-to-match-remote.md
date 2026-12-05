---
slug: how-reset-local-branch-to-match-remote
question: Everything is tangled locally—how do I throw away my local commits and match origin/main exactly?
alsoAsked:
  - reset local branch to origin main
  - overwrite local git branch with remote
  - throw away local commits and match github
  - force pull from remote overwriting local changes
  - git fetch and reset hard origin main
  - start fresh from origin main in git
  - discard all local commits and edits to match remote
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-fetch, git-reset, git-status, git-log, git-branch, git-reflog ]
relatedTasks: [ how-recover-lost-commits-after-reset, how-wipe-untracked-junk-files, how-fetch-updates-without-merging ]
status: draft
---

## Short answer
Fetch the latest remote state, verify what local work will be discarded (or save a backup branch), and run `git reset --hard origin/main`.

```bash
git fetch origin && git reset --hard origin/main
```

## Platforms

### Any shell

#### Steps
1. Download the latest commits from `origin` without touching your working tree:
   ```bash
   git fetch origin
   ```
   > Updates `origin/main` to the remote server's current tip commit.

2. Inspect the exact local commits and uncommitted edits that will be wiped:
   ```bash
   git log --oneline origin/main..HEAD && git status
   ```
   > Lists every local-only commit and any staged, unstaged, or untracked files so nothing important is lost by surprise.

3. Optionally create a safety backup branch pointing to your current state before resetting:
   ```bash
   git branch backup/pre-reset
   ```
   > Saves a branch pointer to your current local commits so you can still inspect or cherry-pick from them later.

4. Reset your current branch, index, and tracked working-tree files to match `origin/main`:
   ```bash
   git reset --hard origin/main
   ```
   > Moves your local branch pointer to `origin/main`, overwrites tracked files to match, and prints `HEAD is now at <hash> <subject>`.

5. Confirm your branch is synchronized:
   ```bash
   git status
   ```
   > Displays `Your branch is up to date with 'origin/main'` and `nothing to commit, working tree clean` (unless untracked files remain).

#### Variations
- Reset the current branch to its own configured upstream branch without typing the branch name (quote `'@{u}'` in Windows PowerShell): `git fetch && git reset --hard "@{u}"`
- Match a different remote branch name (such as `develop`): `git fetch origin && git reset --hard origin/develop`
- Also preview any leftover untracked files afterward (since `git reset --hard` leaves untracked files alone): `git clean -nd`

## How it works
`git fetch origin` refreshes the remote-tracking reference `origin/main`. `git reset --hard origin/main` then rewrites the current local branch ref to point to the same commit as `origin/main` and resets both the staging area and every tracked file in your working tree to match that commit.

## Common mistakes
- Running `git reset --hard origin/main` without checking `git status` first—**warning:** `--hard` permanently destroys all uncommitted edits to tracked files (which cannot be recovered via `git reflog`). Always inspect with `git status` and `git log --oneline origin/main..HEAD` first, or save a backup branch with `git branch backup/pre-reset`.
- Running `git reset --hard origin/main` while checked out on a feature branch instead of `main`, which wipes your feature branch and points it to `origin/main`; verify your active branch with `git status` first, or recover the old branch tip via `git reflog`.
- Forgetting to run `git fetch origin` before `git reset --hard origin/main`, which resets you to an outdated cached `origin/main` instead of the server's latest commit.

## See also
- [git-fetch](/command/git-fetch)
- [git-reset](/command/git-reset)
- [I ran a hard reset or deleted a branch and lost my work—how do I go back to before I broke it?](/how/how-recover-lost-commits-after-reset)
- [My workspace is cluttered with build artifacts and untracked files—how do I preview and delete them safely?](/how/how-wipe-untracked-junk-files)
