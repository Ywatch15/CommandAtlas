---
slug: how-update-feature-branch-from-main
question: My feature branch is behind main—how do I bring in the new changes by rebasing or merging?
alsoAsked:
  - sync feature branch with latest main
  - update my branch with changes from origin main
  - rebase feature branch onto main
  - merge main into my feature branch
  - bring new main commits into current branch
  - catch up outdated branch with main git
  - rebase vs merge when updating feature branch
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-fetch, git-rebase, git-merge, git-status ]
relatedTasks: [ how-continue-or-abort-stuck-rebase, how-force-push-safely-after-rebase, how-compare-two-branches, how-merge-feature-into-main ]
status: draft
---

## Short answer
Fetch `origin` first, then run `git rebase origin/main` on a private feature branch for linear history—or `git merge origin/main` on a shared branch to avoid rewriting commits.

```bash
git fetch origin && git rebase origin/main
```

## Platforms

### Any shell

#### Steps
1. Verify you are on your feature branch and have no uncommitted edits:
   ```bash
   git status
   ```
   > Confirms your active branch name and that the working tree is clean (commit or `git stash` changes first if needed).

2. Download the latest commits from `origin` without altering your local branches:
   ```bash
   git fetch origin
   ```
   > Updates `origin/main` to the remote's newest commit.

3. Option A — Replay your private feature commits cleanly on top of `origin/main` (rewrites commit hashes):
   ```bash
   git rebase origin/main
   ```
   > Applies each of your branch's commits onto the latest `origin/main` and prints `Successfully rebased and updated refs/heads/<branch>`.

4. Option B — Bring `origin/main` in via a merge commit (safe when teammates share your feature branch):
   ```bash
   git merge origin/main
   ```
   > Creates a merge commit combining `origin/main` into your branch without changing existing commit hashes.

#### Variations
- Automatically stash and reapply uncommitted edits during a rebase: `git rebase --autostash origin/main`
- Back out cleanly if a rebase hits conflicts you do not want to resolve right now: `git rebase --abort`
- Back out cleanly if a merge hits conflicts: `git merge --abort`
- Push your rebased private branch safely afterward: `git push --force-with-lease`

## How it works
`git fetch origin` updates your remote-tracking ref `origin/main`. `git rebase origin/main` replays each commit unique to your branch on top of `origin/main`, creating new commit hashes and a linear history; `git merge origin/main` preserves all original commit hashes and adds a two-parent merge commit joining both histories.

## Common mistakes
- Rebasing a feature branch that teammates have also checked out and pushed commits to—**warning:** rebasing rewrites commit hashes and forces teammates into painful conflicts when they pull. Use `git merge origin/main` on shared branches instead.
- Running `git rebase main` without fetching or updating your local `main` branch first, which rebases onto an outdated snapshot; always `git fetch origin` and target `origin/main` directly.
- Running `git push --force` blindly after rebasing; always preview with `git push --dry-run --force-with-lease` and push using `--force-with-lease` instead.

## See also
- [git-fetch](/command/git-fetch)
- [git-rebase](/command/git-rebase)
- [git-merge](/command/git-merge)
- [I hit conflicts halfway through a rebase—how do I resume after fixing them or back out completely?](/how/how-continue-or-abort-stuck-rebase)
- [Git rejected my push after a rebase—how do I force push without accidentally overwriting a teammate's commits?](/how/how-force-push-safely-after-rebase)
