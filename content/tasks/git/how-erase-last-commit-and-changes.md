---
slug: how-erase-last-commit-and-changes
question: How do I completely delete my last local commit and discard its code changes?
alsoAsked:
  - delete last git commit and all its changes
  - git reset hard head 1
  - completely remove my most recent commit locally
  - wipe last commit and throw away code edits
  - erase accidental commit before pushing
  - undo last commit and revert files to previous commit
  - nuke latest local commit in git
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-reset, git-show, git-status, git-reflog ]
relatedTasks: [ how-undo-last-commit-keep-code, how-recover-lost-commits-after-reset, how-safely-undo-pushed-commit, how-reset-local-branch-to-match-remote ]
status: draft
---

## Short answer
Inspect the commit and working tree first, then run `git reset --hard HEAD~1` to remove the last local commit and discard its tracked file changes.

```bash
git reset --hard HEAD~1
```

## Platforms

### Any shell

#### Steps
1. Verify what is inside the commit you are about to erase and check for uncommitted edits:
   ```bash
   git show --stat HEAD && git status
   ```
   > Prints the latest commit's message and changed files, followed by any uncommitted working-tree changes that `--hard` would also destroy.

2. Optionally save a safety branch pointer in case you change your mind:
   ```bash
   git branch backup/erased-commit
   ```
   > Keeps a local reference to the commit before moving your current branch backward; prints no output on success.

3. Move your current branch back one commit and overwrite tracked files to match:
   ```bash
   git reset --hard HEAD~1
   ```
   > Moves `HEAD` to the parent commit, resets the staging area and tracked files, and prints `HEAD is now at <hash> <subject>`.

4. Confirm your branch tip and working tree state:
   ```bash
   git log --oneline -n 3 && git status
   ```
   > Shows the previous commit as the new `HEAD` and confirms the working tree has no tracked modifications.

#### Variations
- Erase the last 3 local commits and their tracked changes: `git reset --hard HEAD~3`
- Undo the last commit while keeping all of its code changes staged instead of deleting them: `git reset --soft HEAD~1`
- Undo a commit that was already pushed to a shared branch without rewriting history: `git revert HEAD`
- On Windows Command Prompt (`cmd.exe`), use `HEAD~1` rather than `HEAD^`, because `cmd.exe` treats unquoted `^` as an escape character.

## How it works
`git reset --hard HEAD~1` moves the current branch pointer one parent back and resets both the staging index and all tracked working-tree files to match that earlier commit. The erased commit becomes unreachable from the branch, though Git retains it locally in `git reflog` until garbage collection runs; any uncommitted edits in tracked files, however, are permanently overwritten.

## Common mistakes
- Running `git reset --hard HEAD~1` while you have uncommitted edits in your working tree—**warning:** `--hard` permanently destroys uncommitted changes to tracked files and `git reflog` cannot recover them. Check `git status` and `git diff` first, or run `git stash` before resetting.
- Using `git reset --hard` on a commit already pushed to a shared branch (`main` or a team branch), which forces history divergence for everyone else; use `git revert HEAD` instead.
- Expecting `git reset --hard HEAD~1` to delete untracked files that were never committed; untracked files stay on disk and must be previewed with `git clean -nd` if you also want them removed.

## See also
- [git-reset](/command/git-reset)
- [git-reflog](/command/git-reflog)
- [How do I undo my last local commit while keeping all my code changes so I can edit them?](/how/how-undo-last-commit-keep-code)
- [I ran a hard reset or deleted a branch and lost my work—how do I go back to before I broke it?](/how/how-recover-lost-commits-after-reset)
