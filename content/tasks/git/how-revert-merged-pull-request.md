---
slug: how-revert-merged-pull-request
question: How do I safely undo an entire merge commit on main without breaking history for everyone else?
alsoAsked:
  - undo merged pull request on main git
  - git revert merge commit -m 1 explained
  - error commit is a merge but no -m option was given
  - roll back a merged branch safely without force push
  - reverse a merge commit on github main
  - revert PR merge commit and re-merge later
  - cancel a pushed merge commit safely
category: git
difficulty: advanced
platforms: [ any ]
commands: [ git-revert, git-log, git-show, git-push ]
relatedTasks: [ how-safely-undo-pushed-commit, how-merge-feature-into-main, how-cancel-messy-merge ]
status: draft
---

## Short answer
Identify the merge commit hash, verify that parent `1` is `main`, and run `git revert -m 1 <merge-commit-hash>` to create a new commit that cleanly undoes the entire merged branch.

```bash
git revert -m 1 <merge-commit-hash>
```

## Platforms

### Any shell

#### Steps
1. Locate the merge commit on `main`:
   ```bash
   git log --merges --first-parent --oneline -n 10
   ```
   > Lists recent merge commits directly on `main` (for example, `9d4e2a1 Merge pull request #84 from team/feat-billing`).

2. Inspect the merge commit's parents so you confirm parent `1` is the `main` line you want to keep:
   ```bash
   git show --summary 9d4e2a1
   ```
   > Prints a `Merge: <parent1> <parent2>` line where the first hash is `main` before the merge and the second hash is the merged feature branch tip.

3. Revert the merge commit relative to parent `1`:
   ```bash
   git revert -m 1 9d4e2a1
   ```
   > Applies the exact inverse of all changes introduced by the merged branch, opens your editor for the revert commit message, and records a new commit on `main`.

4. Review the resulting diff and push to `origin`:
   ```bash
   git show --stat HEAD && git push
   ```
   > Confirms only the merged PR's files were reversed and publishes the revert commit without rewriting history.

#### Variations
- Accept the default revert commit message without opening an editor: `git revert -m 1 --no-edit 9d4e2a1`
- Stage the reverse changes without committing yet so you can run tests before committing: `git revert -m 1 --no-commit 9d4e2a1`
- Cancel the revert cleanly if conflicts occur and you are not ready to resolve them: `git revert --abort`

## How it works
A merge commit has two parents: parent `1` is the branch you were checked out on when merging (`main`), and parent `2` is the branch that was merged in. Because Git cannot guess which side you want to keep, `-m 1` (`--mainline 1`) tells `git revert` to compute the diff from parent `1` to the merge commit and apply its exact inverse as a new commit on `main`.

## Common mistakes
- Passing `-m 2` instead of `-m 1` on a normal PR merge into `main`; `-m 2` keeps the feature branch and reverts all commits that happened on `main` since the branch diverged. Always check `git show --summary <merge-hash>` first.
- Trying to re-merge the fixed feature branch directly into `main` later without accounting for the revert—because the original feature commits are still in `main`'s ancestry, Git will silently ignore them on a second merge. To re-introduce the feature later, revert the *revert commit* (`git revert <revert-hash>`) and apply your fixes on top, or recreate the feature commits with new hashes.
- Using `git reset --hard` and `git push --force` to erase the merge from `main`—**warning:** rewriting `main` breaks every teammate's clone and CI tags. Always use `git revert -m 1` on shared branches.

## See also
- [git-revert](/command/git-revert)
- [git-log](/command/git-log)
- [git-show](/command/git-show)
- [I already pushed a bad commit to a shared branch—how do I undo it safely without rewriting history?](/how/how-safely-undo-pushed-commit)
- [How do I combine the finished work from my feature branch into main?](/how/how-merge-feature-into-main)
