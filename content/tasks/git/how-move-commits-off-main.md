---
slug: how-move-commits-off-main
question: I accidentally made two commits directly on main—how do I move them to a new branch and reset main back?
alsoAsked:
  - committed to main by mistake how to move to new branch
  - move last two commits from main to feature branch
  - undo accidental commits on main and keep them on another branch
  - git branch reset switch move commits off main
  - transfer local commits on main to a fresh branch
  - made commits on master instead of feature branch
  - separate my local commits from main cleanly
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-branch, git-reset, git-switch, git-log, git-status ]
relatedTasks: [ how-move-uncommitted-changes-to-new-branch, how-undo-last-commit-keep-code, how-copy-single-commit-to-branch, how-recover-lost-commits-after-reset ]
status: draft
---

## Short answer
Create a new branch at the current tip of `main`, reset `main` back two commits, and switch onto the new branch.

```bash
git branch feat/moved-work && git reset --hard HEAD~2 && git switch feat/moved-work
```

## Platforms

### Any shell

#### Steps
1. Verify you are on `main`, confirm your working tree is clean, and inspect the exact commits you want to move:
   ```bash
   git status && git log --oneline -n 4
   ```
   > Shows `On branch main`, confirms no uncommitted edits will be overwritten, and lists the top commits so you verify how many commits to move (here, 2) and that they are not yet pushed.

2. Create the new feature branch pointing at `main`'s current tip without switching yet:
   ```bash
   git branch feat/moved-work
   ```
   > Anchors both commits safely onto `feat/moved-work` and prints no output on success.

3. Move `main` back two commits to where it started:
   ```bash
   git reset --hard HEAD~2
   ```
   > Rewinds `main` and tracked working-tree files by two commits and prints `HEAD is now at <hash> <subject>`.

4. Switch to the new feature branch containing your two commits:
   ```bash
   git switch feat/moved-work
   ```
   > Moves `HEAD` and your working directory onto `feat/moved-work` with both commits intact and prints `Switched to branch 'feat/moved-work'`.

#### Variations
- Reset `main` directly to match `origin/main` instead of counting commits manually: `git branch feat/moved-work && git reset --hard origin/main && git switch feat/moved-work`
- Keep uncommitted edits intact while rewinding `main` (avoiding `--hard` loss): `git stash push -u && git branch feat/moved-work && git reset --hard HEAD~2 && git switch feat/moved-work && git stash pop`
- Move the commits onto an *existing* branch instead of a new one: switch to the target branch and run `git cherry-pick main~2..main`, then reset `main` afterward.

## How it works
Because branches in Git are movable pointers to commits, creating `feat/moved-work` first ensures those two commits stay reachable when `main` is rewound. Rewinding `main` with `git reset` moves only the `main` pointer back to `HEAD~2`, leaving `feat/moved-work` pointing to your two commits.

## Common mistakes
- Running `git reset --hard HEAD~2` *before* creating the new branch—**warning:** this leaves the two commits orphaned and destroys any uncommitted tracked edits. Always run `git branch <new-branch>` first (if you already reset early, recover the commit hash from `git reflog`).
- Using `git reset --hard` when you also have uncommitted working-tree changes—**warning:** `--hard` permanently discards uncommitted edits in tracked files. Check `git status` and run `git stash push -u` first if the working tree is dirty.
- Running this workflow after you already pushed those two commits to a shared `origin/main`; rewriting a shared `main` branch breaks teammates, so use `git revert` on `main` and cherry-pick the commits onto your feature branch instead.

## See also
- [git-branch](/command/git-branch)
- [git-reset](/command/git-reset)
- [git-switch](/command/git-switch)
- [I started editing files on main by mistake—how do I move those uncommitted changes to a fresh branch?](/how/how-move-uncommitted-changes-to-new-branch)
- [I committed a bug fix on the wrong branch—how do I copy just that commit onto another branch?](/how/how-copy-single-commit-to-branch)
