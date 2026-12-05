---
slug: how-transplant-branch-onto-new-base
question: I accidentally branched off a teammate's feature branch—how do I replay only my commits directly onto main?
alsoAsked:
  - git rebase onto new base branch
  - branched off wrong branch how to move only my commits to main
  - remove teammate commits from my branch git
  - transplant branch onto origin main
  - rebase stacked branch after parent branch was squashed
  - git rebase --onto explained with example
  - move subset of commits onto another branch
category: git
difficulty: advanced
platforms: [ any ]
commands: [ git-rebase, git-fetch, git-log, git-branch, git-push ]
relatedTasks: [ how-update-feature-branch-from-main, how-continue-or-abort-stuck-rebase, how-force-push-safely-after-rebase, how-copy-single-commit-to-branch ]
status: draft
---

## Short answer
Preview your exact commit range first, then run `git rebase --onto origin/main <old-base-branch> <your-branch>` to replay only your commits onto `origin/main` while dropping the accidental parent branch's commits.

```bash
git rebase --onto origin/main feat/teammate feat/my-work
```

## Platforms

### Any shell

#### Steps
1. Fetch the latest `origin/main` and list the exact commits that belong exclusively to your branch:
   ```bash
   git fetch origin && git log --oneline feat/teammate..feat/my-work
   ```
   > Updates `origin/main` and prints only the commits after `feat/teammate` up to `feat/my-work` so you confirm the exact commits that will move.

2. Save a temporary backup branch before rewriting history:
   ```bash
   git branch backup/my-work feat/my-work
   ```
   > Keeps a pointer to your original branch state in case you want to compare or revert afterward.

3. Transplant only your commits onto `origin/main`:
   ```bash
   git rebase --onto origin/main feat/teammate feat/my-work
   ```
   > Checks out `feat/my-work`, replays every commit in `feat/teammate..feat/my-work` onto `origin/main`, and excludes all commits from `feat/teammate`.

4. Verify your new commit history against `origin/main`:
   ```bash
   git log --oneline origin/main..HEAD
   ```
   > Shows only your commits stacked cleanly on top of `origin/main`.

5. If `feat/my-work` was already pushed to a remote PR, preview and update it safely:
   ```bash
   git push --dry-run --force-with-lease && git push --force-with-lease
   ```
   > Verifies the remote branch has no unexpected commits from others before updating your PR branch.

#### Variations
- Transplant using a specific commit hash as the old base (useful when your teammate's branch was already deleted or squash-merged into `main`): `git rebase --onto origin/main <last-teammate-commit-hash> feat/my-work`
- Omit the third argument if you are already checked out on `feat/my-work`: `git rebase --onto origin/main feat/teammate`
- Back out cleanly if unexpected conflicts appear mid-rebase: `git rebase --abort`
- Delete your temporary safety branch once verified: `git branch -D backup/my-work`

## How it works
A standard `git rebase origin/main` replays *every* commit reachable from your branch that is not in `origin/main`—which would accidentally carry over your teammate's commits too. `git rebase --onto <new-base> <old-base> <branch>` separates the destination (`<new-base>`) from the cut point (`<old-base>`), replaying strictly the range `<old-base>..branch` onto `<new-base>`.

## Common mistakes
- Mixing up the argument order in `git rebase --onto <new-base> <old-base> <branch>`; the destination always comes right after `--onto`, followed by the exclusive starting commit/branch to leave behind, followed by the branch to move. Always verify the range with `git log --oneline <old-base>..<branch>` first.
- Running plain `git rebase origin/main` instead of `--onto` after a parent PR was squash-merged into `main`, which replays all of the parent branch's old commits and triggers duplicate conflicts.
- Force-pushing with `--force` instead of `--force-with-lease` after transplanting a pushed branch—**warning:** `--force` can overwrite commits pushed by a collaborator or CI bot. Always preview with `git push --dry-run --force-with-lease` first.

## See also
- [git-rebase](/command/git-rebase)
- [git-fetch](/command/git-fetch)
- [My feature branch is behind main—how do I bring in the new changes by rebasing or merging?](/how/how-update-feature-branch-from-main)
- [I hit conflicts halfway through a rebase—how do I resume after fixing them or back out completely?](/how/how-continue-or-abort-stuck-rebase)
