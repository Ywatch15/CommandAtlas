---
slug: how-copy-single-commit-to-branch
question: I committed a bug fix on the wrong branch—how do I copy just that commit onto another branch?
alsoAsked:
  - copy one commit from one branch to another git
  - git cherry-pick single commit
  - apply specific commit to main without merging whole branch
  - move one bugfix commit to another branch
  - pick a single commit from feature branch
  - port hotfix commit to release branch git
  - take only one commit from another branch
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-cherry-pick, git-switch, git-log, git-status ]
relatedTasks: [ how-move-commits-off-main, how-see-details-of-one-commit, how-transplant-branch-onto-new-base ]
status: draft
---

## Short answer
Switch to the destination branch and run `git cherry-pick <commit-hash>` to replay that single commit's changes as a new commit there.

```bash
git cherry-pick a1b2c3d
```

## Platforms

### Any shell

#### Steps
1. Find the hash of the commit you want to copy:
   ```bash
   git log --oneline --all -n 15
   ```
   > Lists recent commits across branches so you can copy the exact commit hash.

2. Switch to the destination branch and confirm a clean working tree:
   ```bash
   git switch release/v1.2 && git status
   ```
   > Moves `HEAD` to the target branch and verifies there are no uncommitted edits.

3. Replay the target commit onto your current branch:
   ```bash
   git cherry-pick -x a1b2c3d
   ```
   > Applies the diff from `a1b2c3d` as a new commit on `release/v1.2`, appends `(cherry picked from commit ...)` to the message, and prints the new commit hash and diff summary.

#### Variations
- Copy multiple specific commits in order: `git cherry-pick a1b2c3d e4f5g6h`
- Copy a contiguous range of commits (inclusive of the starting commit; use `~1` rather than `^` in Windows `cmd.exe`): `git cherry-pick a1b2c3d~1..e4f5g6h`
- Apply the commit's changes into your working tree and staging area without creating a commit yet: `git cherry-pick --no-commit a1b2c3d`
- Cancel an in-progress cherry-pick if you hit conflicts you do not want to resolve: `git cherry-pick --abort`

## How it works
`git cherry-pick` calculates the diff between the target commit and its parent, then applies that patch onto your currently checked-out branch as a brand-new commit with a new SHA-1 hash. It leaves the original branch and commit completely untouched.

## Common mistakes
- Running `git cherry-pick` on a merge commit without `-m`, which fails with `error: commit ... is a merge but no -m option was given`; pass `-m 1` (`git cherry-pick -m 1 <merge-hash>`) to select the mainline parent.
- Forgetting that cherry-picking creates a copy rather than removing the commit from the original wrong branch; if you need to remove it from the original unpushed branch afterward, switch back and reset it cleanly.
- Cherry-picking commits that depend on earlier commits you skipped, which causes unexpected merge conflicts; inspect the commit's surrounding changes with `git show a1b2c3d` first.

## See also
- [git-cherry-pick](/command/git-cherry-pick)
- [git-switch](/command/git-switch)
- [I accidentally made two commits directly on main—how do I move them to a new branch and reset main back?](/how/how-move-commits-off-main)
- [How do I view the exact changes and metadata inside one specific commit?](/how/how-see-details-of-one-commit)
