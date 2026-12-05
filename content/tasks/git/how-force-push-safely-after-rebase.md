---
slug: how-force-push-safely-after-rebase
question: Git rejected my push after a rebase—how do I force push without accidentally overwriting a teammate's commits?
alsoAsked:
  - safe force push after git rebase
  - git push force-with-lease vs force
  - non-fast-forward error after amending or rebasing
  - push rebased branch without overwriting remote work
  - git rejected push updates were rejected tip of your current branch is behind
  - how to force push safely in git
  - force push pull request branch after squash
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-push, git-fetch, git-status ]
relatedTasks: [ how-update-feature-branch-from-main, how-squash-wip-commits, how-fix-last-commit-message-or-forgotten-file ]
status: draft
---

## Short answer
Preview the update with `--dry-run`, then run `git push --force-with-lease` so Git aborts the push if anyone else has pushed new commits to that remote branch.

```bash
git push --force-with-lease
```

## Platforms

### Any shell

#### Steps
1. Verify you are on your feature branch (never `main` or a shared release branch):
   ```bash
   git status
   ```
   > Displays your active branch name and confirms your working tree is clean.

2. Simulate the force push before changing anything on the remote server:
   ```bash
   git push --dry-run --force-with-lease
   ```
   > Checks whether the remote branch still matches your expected commit hash and prints `+ <old>...<new> <branch> -> <branch> (forced update)` without modifying the remote.

3. Execute the safe force push:
   ```bash
   git push --force-with-lease
   ```
   > Updates the remote branch if untouched by others, or rejects with `(stale info)` if new remote commits exist that you have not seen.

#### Variations
- Add an extra guard (Git 2.30+) that rejects the push if a background `git fetch` updated your remote-tracking ref without you integrating those commits: `git push --force-with-lease --force-if-includes`
- Specify the remote and branch explicitly if upstream tracking is not set: `git push --force-with-lease origin feat/user-login`
- Inspect what someone else pushed if `--force-with-lease` fails with `(stale info)`: `git fetch origin && git log --oneline HEAD..origin/feat/user-login`

## How it works
Rebasing, squashing, or amending replaces local commit hashes, so the remote branch no longer shares a fast-forward ancestor with your branch. Unlike plain `--force`, `--force-with-lease` checks that the remote branch currently points to the exact commit stored in your local remote-tracking ref (`origin/<branch>`); if someone else pushed new commits in the meantime, the lease check fails and protects their work.

## Common mistakes
- Running `git push --force` (`-f`) out of habit—**warning:** `--force` blindly overwrites the remote branch and erases any commits a teammate or CI bot pushed since your last pull. Always use `--force-with-lease` (and preview with `--dry-run` first).
- Running `git fetch` right before `git push --force-with-lease` without inspecting what was fetched; fetching updates your local `origin/<branch>` pointer, which can make `--force-with-lease` think you already saw incoming commits—add `--force-if-includes` to close that loophole.
- Force-pushing to `main` or another shared branch; avoid rewriting history on shared branches and use `git revert` instead.

## See also
- [git-push](/command/git-push)
- [git-fetch](/command/git-fetch)
- [My feature branch is behind main—how do I bring in the new changes by rebasing or merging?](/how/how-update-feature-branch-from-main)
- [I have five messy "wip" commits—how do I squash them into one clean commit before opening a PR?](/how/how-squash-wip-commits)
