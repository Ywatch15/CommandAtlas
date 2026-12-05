---
slug: how-unstage-file-keep-edits
question: "I accidentally ran git add on the wrong file—how do I unstage it without losing my changes?"
alsoAsked:
  - "undo git add without deleting my work"
  - "remove file from staging area git"
  - "unstage everything I just added"
  - "take file out of git commit before committing"
  - "git restore staged file"
  - "git reset head file keep changes"
  - "reverse git add dot safely"
category: git
difficulty: beginner
platforms: [ any ]
commands: [ git-restore, git-reset, git-status, git-rm ]
relatedTasks: [ how-discard-unsaved-file-changes, how-undo-last-git-commit, how-fix-last-commit-message-or-forgotten-file ]
status: draft
---

## Short answer
Run `git restore --staged <file>` to remove the file from the staging area while keeping all of your edits intact on disk.

```bash
git restore --staged path/to/file
```

## Platforms

### Any shell

#### Steps
1. Verify which files are currently staged:
   ```bash
   git status
   ```
   > Lists staged paths under `Changes to be committed`.

2. Unstage the target file while leaving your working copy untouched:
   ```bash
   git restore --staged path/to/file
   ```
   > Resets the file's entry in the staging index back to `HEAD` and prints no output on success.

3. Confirm the file moved back to unstaged or untracked status:
   ```bash
   git status
   ```
   > Shows the file under `Changes not staged for commit` (or `Untracked files` for a brand-new file) with your edits still present.

#### Variations
- Unstage every staged file across the repository at once: `git restore --staged .`
- Use the older equivalent on Git versions before 2.23: `git reset HEAD -- path/to/file` (or `git reset` to unstage all files)
- Unstage a file in a brand-new repository that has zero commits yet (where `HEAD` does not exist): `git rm --cached path/to/file`

## How it works
`git restore --staged` copies the file's state from `HEAD` back into the staging index without touching your working directory. If the file was brand new and did not exist in `HEAD`, Git removes it from the index and leaves it on disk as an untracked file.

## Common mistakes
- Omitting `--staged` and running `git restore path/to/file` by accident—**warning:** without `--staged`, `git restore` overwrites your working directory file and permanently discards unstaged edits. Check `git status` and double-check the `--staged` flag before pressing Enter.
- Running `git reset --hard` instead of plain `git reset`—**warning:** `--hard` permanently destroys all staged and unstaged changes in tracked files. Use `git restore --staged` or inspect changes with `git diff --staged` first.
- Running `git restore --staged` before the repository's very first commit, which fails with `fatal: could not resolve HEAD`; use `git rm --cached <file>` on an unborn branch.

## See also
- [git-restore](/command/git-restore)
- [git-reset](/command/git-reset)
- [I broke a file while experimenting and want to throw away my local edits back to the last commit](/how/how-discard-unsaved-file-changes)
- [How do I undo the last Git commit?](/how/how-undo-last-git-commit)
