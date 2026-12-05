---
slug: how-cancel-messy-merge
question: I started a merge and ran into conflicts I am not ready to resolve—how do I cancel it cleanly?
alsoAsked:
  - abort git merge with conflicts
  - undo merge in progress git
  - stop broken git merge and go back
  - cancel git pull merge conflict
  - exit conflicted merge safely
  - how to back out of a bad merge before committing
  - git merge abort command
category: git
difficulty: beginner
platforms: [ any ]
commands: [ git-merge, git-status, git-reset ]
relatedTasks: [ how-merge-feature-into-main, how-continue-or-abort-stuck-rebase ]
status: draft
---

## Short answer
Run `git merge --abort` to stop the in-progress merge and restore your working directory and index to the state before the merge started.

```bash
git merge --abort
```

## Platforms

### Any shell

#### Steps
1. Confirm that a merge is currently in progress:
   ```bash
   git status
   ```
   > Displays `You have unmerged paths` and lists the conflicted files along with a reminder that you can run `git merge --abort`.

2. Abort the merge and reconstruct your pre-merge working tree:
   ```bash
   git merge --abort
   ```
   > Removes `.git/MERGE_HEAD`, resets conflicted files back to `HEAD`, and prints no output on success.

3. Verify your repository is back to a clean state:
   ```bash
   git status
   ```
   > Confirms you are back on your original branch with no unmerged paths remaining.

#### Variations
- Cancel a merge on older Git versions or when `--abort` is unavailable: `git reset --merge`
- Clear only the merge state (`MERGE_HEAD`) while keeping the current working-tree edits intact: `git merge --quit`
- If a rebase is stuck instead of a merge (check `git status` first): `git rebase --abort`

## How it works
When a merge pauses due to conflicts, Git writes the incoming branch's commit hash to `.git/MERGE_HEAD` and records conflict markers in your working tree. `git merge --abort` removes `MERGE_HEAD` and replays the equivalent of `git reset --merge` to restore tracked files to `HEAD` without discarding unrelated pre-existing uncommitted work when possible.

## Common mistakes
- Running `git merge --abort` after you already finished and committed the merge; once committed, `MERGE_HEAD` no longer exists, so you must undo the merge commit with `git reset` (if unpushed) or `git revert -m 1 <merge-hash>` (if pushed).
- Starting a merge while you have uncommitted local edits in overlapping files; if conflicts occur, `git merge --abort` may fail to reliably reconstruct your pre-merge uncommitted changes. Commit or run `git stash` before merging.
- Running `git reset --hard HEAD` to escape a merge without checking `git status` first—**warning:** `--hard` also permanently destroys any unrelated uncommitted local changes you had before starting the merge. Prefer `git merge --abort` first.

## See also
- [git-merge](/command/git-merge)
- [git-status](/command/git-status)
- [How do I combine the finished work from my feature branch into main?](/how/how-merge-feature-into-main)
- [I hit conflicts halfway through a rebase—how do I resume after fixing them or back out completely?](/how/how-continue-or-abort-stuck-rebase)
