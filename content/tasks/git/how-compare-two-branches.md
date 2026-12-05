---
slug: how-compare-two-branches
question: How do I see which commits and file changes differ between my feature branch and main?
alsoAsked:
  - compare two git branches diff
  - list commits in feature branch not in main
  - git diff between branch and main
  - check what changed on my branch before opening PR
  - git diff two dots vs three dots
  - see files modified between two branches
  - compare my branch with origin main
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-diff, git-log, git-fetch ]
relatedTasks: [ how-fetch-updates-without-merging, how-update-feature-branch-from-main, how-merge-feature-into-main ]
status: draft
---

## Short answer
Use `git log --oneline main..feature` to list commits unique to your feature branch, and `git diff main...feature` (three dots) to see the file changes your branch introduces since diverging from `main`.

```bash
git diff main...feat/user-login
```

## Platforms

### Any shell

#### Steps
1. Fetch the latest remote refs if you want to compare against `origin/main`:
   ```bash
   git fetch origin
   ```
   > Updates `origin/main` without modifying your local branches or working directory.

2. List commits on your feature branch that are not yet in `main`:
   ```bash
   git log --oneline main..feat/user-login
   ```
   > Prints each commit reachable from `feat/user-login` that is absent from `main`.

3. View a compact summary of changed files introduced by your feature branch:
   ```bash
   git diff --stat main...feat/user-login
   ```
   > Lists every file modified on `feat/user-login` since its common ancestor with `main`, matching what a pull request diff shows.

4. Inspect the full line-by-line diff introduced by your branch:
   ```bash
   git diff main...feat/user-login
   ```
   > Opens a pager showing exact additions and deletions introduced by `feat/user-login` (press `q` to quit).

#### Variations
- See only filenames and change status (`A`, `M`, `D`, `R`) introduced by your branch: `git diff --name-status main...feat/user-login`
- Compare both sides' unique commits side by side: `git log --oneline --left-right --cherry-pick main...feat/user-login`
- Compare the exact current snapshots (tips) of two branches rather than since divergence: `git diff main..feat/user-login`
- Compare your current branch (`HEAD`) directly against `origin/main`: `git diff origin/main...HEAD`

## How it works
Two-dot and three-dot ranges work differently in `git diff` versus `git log`. In `git diff`, `main...feature` (three dots) diffs from the merge-base (common ancestor) to `feature`, isolating only what `feature` changed; `main..feature` (two dots) diffs the exact tips of both branches, which also mixes in unrelated edits made on `main` since you branched. In `git log`, `main..feature` (two dots) lists commits in `feature` not in `main`, while `main...feature` (three dots) lists unique commits from both sides.

## Common mistakes
- Using two dots (`git diff main..feature`) when reviewing a feature branch and getting confused by unrelated commits made on `main` showing up as deletions; use three dots (`git diff main...feature`) to view only your branch's changes.
- Reversing the branch order in `git log main..feature` (`git log feature..main`), which shows commits on `main` missing from `feature` instead of your feature's commits.
- Comparing against a stale local `main` branch instead of running `git fetch origin` and comparing against `origin/main`.

## See also
- [git-diff](/command/git-diff)
- [git-log](/command/git-log)
- [My feature branch is behind main—how do I bring in the new changes by rebasing or merging?](/how/how-update-feature-branch-from-main)
