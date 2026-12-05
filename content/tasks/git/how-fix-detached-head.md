---
slug: how-fix-detached-head
question: Git says I am in a detached HEAD state—how do I keep the commits I made and attach them to a real branch?
alsoAsked:
  - get out of detached HEAD state git
  - save commits made in detached HEAD
  - git head detached at commit fix
  - attach detached head commits to new branch
  - why does git say you are in detached head state
  - keep work from detached head git
  - recover from detached head without losing commits
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-switch, git-branch, git-status, git-log ]
relatedTasks: [ how-switch-to-existing-branch, how-create-and-switch-branch, how-recover-lost-commits-after-reset ]
status: draft
---

## Short answer
Run `git switch -c <new-branch-name>` directly from the detached `HEAD` state to create a real branch pointing to your commits and attach `HEAD` to it.

```bash
git switch -c feat/saved-detached-work
```

## Platforms

### Any shell

#### Steps
1. Check your detached state and confirm which commits you made:
   ```bash
   git status && git log --oneline -n 5
   ```
   > Displays `HEAD detached at/from <hash>` and lists any commits sitting on your detached `HEAD`.

2. Create a new branch right at the current `HEAD` and switch onto it:
   ```bash
   git switch -c feat/saved-detached-work
   ```
   > Anchors all commits reachable from `HEAD` onto `feat/saved-detached-work` and prints `Switched to a new branch 'feat/saved-detached-work'`.

3. Confirm `HEAD` is now attached to a named branch:
   ```bash
   git status
   ```
   > Displays `On branch feat/saved-detached-work`.

#### Variations
- Use the older command on Git versions before 2.23: `git checkout -b feat/saved-detached-work`
- If you made no commits and only wanted to leave detached `HEAD` and return to `main`: `git switch main`
- Return directly to whichever branch you were on before entering detached `HEAD`: `git switch -`
- If you already switched back to `main` and left detached commits behind, find their hash in `git reflog` and attach a branch: `git branch feat/saved-detached-work <commit-hash>`

## How it works
Normally `HEAD` points symbolically to a branch name (like `refs/heads/main`), so each new commit advances that branch. When you check out a raw commit hash, tag, or remote-tracking ref (`origin/main`), `HEAD` points directly to a commit SHA instead. Running `git switch -c <branch>` creates a branch pointer at that exact commit and reattaches `HEAD` to it, keeping all commits safe from garbage collection.

## Common mistakes
- Switching straight back to `main` (`git switch main`) after making commits in detached `HEAD` without creating a branch first; those commits become orphaned and hidden from `git log` until you rescue their hash from `git reflog`.
- Triggering detached `HEAD` repeatedly by running `git checkout origin/feature` instead of `git switch feature` (which automatically creates a local tracking branch).
- Assuming uncommitted working-tree edits are lost when you see the detached `HEAD` warning; your uncommitted files stay intact and move cleanly onto the new branch when you run `git switch -c <new-branch>`.

## See also
- [git-switch](/command/git-switch)
- [git-branch](/command/git-branch)
- [How do I move over to another existing branch?](/how/how-switch-to-existing-branch)
- [I ran a hard reset or deleted a branch and lost my work—how do I go back to before I broke it?](/how/how-recover-lost-commits-after-reset)
