---
slug: how-discard-unsaved-file-changes
question: "I broke a file while experimenting and want to throw away my local edits back to the last commit"
alsoAsked:
  - "revert single file to last commit git"
  - "undo all unstaged changes in a file"
  - "discard local modifications to one file"
  - "reset broken file back to original git"
  - "throw away my edits in git"
  - "git restore file to clean state"
  - "undo changes before committing git"
category: git
difficulty: beginner
platforms: [ any ]
commands: [ git-restore, git-checkout, git-diff, git-status, git-stash ]
relatedTasks: [ how-unstage-file-keep-edits, how-undo-last-git-commit ]
status: draft
---

## Short answer
Preview your edits with `git diff`, then run `git restore <file>` to discard unstaged modifications and restore the file to its last staged or committed state.

```bash
git restore path/to/file
```

## Platforms

### Any shell

#### Steps
1. Preview every line that will be permanently erased from the file:
   ```bash
   git diff -- path/to/file
   ```
   > Prints the exact unstaged additions and deletions in that file so you can confirm nothing important will be lost.

2. Discard the unstaged local edits in that file:
   ```bash
   git restore path/to/file
   ```
   > Overwrites the working-tree file with the clean version from the index (or `HEAD`) and prints no output on success.

3. Confirm the file is clean again:
   ```bash
   git status
   ```
   > Shows that the file no longer appears under `Changes not staged for commit`.

#### Variations
- Discard both staged and unstaged edits to one file and reset it directly to `HEAD`: `git restore --staged --worktree path/to/file`
- Use the older equivalent on Git versions before 2.23: `git checkout -- path/to/file`
- Save a reversible backup instead of permanently deleting your edits: `git stash push -m "experiment backup" -- path/to/file`
- Discard unstaged changes across all tracked files in the current directory and subdirectories (destructive—inspect with `git diff --stat` first): `git restore .`

## How it works
By default, `git restore <file>` operates on the working tree (`--worktree`) and overwrites the file on disk using the version stored in the staging area (which matches `HEAD` if nothing was staged). Because uncommitted edits were never stored in Git's object database, this replacement cannot be undone by Git once executed.

## Common mistakes
- Running `git restore <file>` or `git restore .` without inspecting changes first—**warning:** discarded uncommitted edits are permanently lost and cannot be recovered with `git reflog`. Always preview with `git diff` first, or run `git stash push -- path/to/file` if you might need the code later.
- Running `git restore <file>` after you already ran `git add` on that file; by default it restores from the staging index rather than `HEAD`, so pass `--staged --worktree` (or `--source=HEAD --staged --worktree`) to discard staged edits too.
- Expecting `git restore .` to delete newly created untracked files; `git restore` only touches tracked files, while untracked files require previewing with `git clean -n` first.

## See also
- [git-restore](/command/git-restore)
- [git-checkout](/command/git-checkout)
- [git-stash](/command/git-stash)
- [I accidentally ran git add on the wrong file—how do I unstage it without losing my changes?](/how/how-unstage-file-keep-edits)
- [How do I undo the last Git commit?](/how/how-undo-last-git-commit)
