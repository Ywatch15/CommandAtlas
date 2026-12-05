---
slug: how-recover-lost-commits-after-reset
question: I ran a hard reset or deleted a branch and lost my work—how do I go back to before I broke it?
alsoAsked:
  - undo git reset hard recover commits
  - restore deleted git branch commits
  - go back to before I broke my git repo
  - git reflog restore lost commit
  - recover commits after bad rebase
  - find vanished commits in git
  - undo accidental git branch -D
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-reflog, git-reset, git-switch, git-show ]
relatedTasks: [ how-erase-last-commit-and-changes, how-reset-local-branch-to-match-remote, how-delete-local-branch, how-fix-detached-head ]
status: draft
---

## Short answer
Find the commit hash from before the mistake in `git reflog`, inspect it with `git show`, and attach a new recovery branch to it with `git switch -c`.

```bash
git reflog -n 15 && git switch -c recover/my-work <commit-hash>
```

## Platforms

### Any shell

#### Steps
1. List recent movements of `HEAD` across resets, checkouts, rebases, and commits:
   ```bash
   git reflog -n 20
   ```
   > Prints timestamped entries such as `a1b2c3d HEAD@{2}: commit: Add payment webhook` showing the hashes before your reset or branch deletion.

2. Inspect the candidate commit to confirm it holds your missing work:
   ```bash
   git show --stat a1b2c3d
   ```
   > Prints the commit message and changed files without modifying your current branch.

3. Recover the commit non-destructively onto a new branch:
   ```bash
   git switch -c recover/my-work a1b2c3d
   ```
   > Creates and switches to `recover/my-work` pointing directly at your recovered commit and all of its ancestors.

4. Or, if you want to restore your existing branch in place (verify `git status` is clean first):
   ```bash
   git reset --hard a1b2c3d
   ```
   > Moves your current branch pointer back to `a1b2c3d` and restores tracked files to match.

#### Variations
- View the reflog for one specific branch instead of `HEAD`: `git reflog show main -n 15`
- Inspect a reflog entry by relative index (quote `"HEAD@{2}"` in Windows PowerShell so `{}` is not parsed as a script block): `git show --stat "HEAD@{2}"`
- Recover a deleted branch with its original name using the hash from reflog: `git branch feat/old-branch a1b2c3d`

## How it works
Every time `HEAD` or a branch tip changes locally (commits, resets, rebases, merges, branch switches), Git appends the previous and new commit hashes to a local log under `.git/logs/`. Because orphaned commits stay in `.git/objects` until Git's garbage collector prunes expired entries (typically 30 to 90 days by default), `git reflog` lets you jump straight back to them.

## Common mistakes
- Running `git reset --hard <hash>` to recover while you have new uncommitted edits in your working directory—**warning:** `--hard` overwrites uncommitted tracked edits. Prefer creating a new branch (`git switch -c recover/work <hash>`) first, or check `git status` before resetting.
- Expecting `git reflog` to recover uncommitted edits that were wiped by `git reset --hard` or `git restore`; reflog only tracks commits, never files that were never committed.
- Expecting `git reflog` to work on a fresh clone or another computer; reflogs are strictly local to the repository where the commands were run and are never pushed to remotes.

## See also
- [git-reflog](/command/git-reflog)
- [git-reset](/command/git-reset)
- [git-switch](/command/git-switch)
- [How do I completely delete my last local commit and discard its code changes?](/how/how-erase-last-commit-and-changes)
- [Everything is tangled locally—how do I throw away my local commits and match origin/main exactly?](/how/how-reset-local-branch-to-match-remote)
