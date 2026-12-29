---
slug: err-git-merge-conflict
title: "CONFLICT (content): Merge conflict in <x>"
tool: git
category: git
platforms: [any]
difficulty: beginner
signatures:
- "CONFLICT (content): Merge conflict in <x>"
- "Automatic merge failed; fix conflicts and then commit the result."
- "CONFLICT (modify/delete): <x> deleted in <x> and modified in <x>."
- "CONFLICT (add/add): Merge conflict in <x>"
alsoSeenAs:
- git merge conflict automatic merge failed
- git pull caused merge conflict markers in file
- both modified in git status
- how to fix git conflict markers <<<<<<< ======= >>>>>>>
- git rebase stopped because of conflict
commands: [git-merge, git-status, git-diff, git-add, git-commit, git-rebase]
relatedTasks: [how-continue-or-abort-stuck-rebase, how-stage-parts-of-a-file, how-fix-last-commit-message-or-forgotten-file]
relatedErrors: [err-git-divergent-branches, err-git-failed-to-push-some-refs, err-git-local-changes-overwritten-by-merge]
status: draft
---

## What it means
Git tried to combine two branches, but both branches edited the same lines of a file (or one deleted a file the other edited). Git paused the merge and wrote conflict markers into the affected files so you can choose the final code manually.

## Likely causes
1. Two branches modified overlapping lines in the same file since they diverged.
2. One branch renamed or deleted a file that the other branch edited.
3. A `git pull` or `git rebase` applied incoming commits onto local commits that touched the same region.

## How to fix it

### 1. List every unmerged file
```bash
git status
```
> Shows conflicting files under `Unmerged paths:` marked as `both modified:` (or `deleted by us:` / `deleted by them:`).

### 2. Inspect and edit the conflict markers
```bash
git diff --check
```
> Points to every `<<<<<<< HEAD`, `=======`, and `>>>>>>>` marker left in your working tree. Open each listed file, keep the code you want, and delete all three marker lines.

### 3. Stage the resolved files and finish the merge
```bash
git add path/to/file && git commit
```
> Marks the conflict resolved and opens the default merge commit message (if you were rebasing instead of merging, run `git rebase --continue` instead of `git commit`).

### 4. Abort the merge cleanly if you are not ready to resolve it
```bash
git merge --abort
```
> Restores your branch to its exact pre-merge state (use `git rebase --abort` during a rebase).

## Platform notes
- **Linux, macOS, PowerShell, and cmd:** Conflict markers and resolution commands are identical across all platforms. If entire files show as conflicting with no visible edits, check line endings (`CRLF` vs `LF`) with `git diff -w`.

## Prevent it
- Keep feature branches short-lived and pull/sync from `main` frequently.
- Add a `.gitattributes` file with `* text=auto` so Windows and Unix contributors do not create line-ending conflicts.

## See also
- [git-merge](/command/git-merge)
- [git-status](/command/git-status)
- [git-diff](/command/git-diff)
- [git-add](/command/git-add)
- [git-commit](/command/git-commit)
