---
slug: how-diff-only-staged-changes
question: Why is git diff empty after I staged my files, and how do I view what is staged?
alsoAsked:
  - git diff shows nothing after git add
  - view staged changes before committing
  - check what is in git staging area
  - git diff cached vs staged
  - see diff of added files in git
  - why did git diff return blank output
  - inspect changes ready to be committed
category: git
difficulty: beginner
platforms: [ any ]
commands: [ git-diff, git-status ]
relatedTasks: [ how-unstage-file-keep-edits ]
status: draft
---

## Short answer
Plain `git diff` only compares unstaged edits against the staging area, so it appears empty once files are staged; run `git diff --staged` to view what is queued for your next commit.

```bash
git diff --staged
```

## Platforms

### Any shell

#### Steps
1. Confirm that your changes are in the staging area:
   ```bash
   git status
   ```
   > Lists your staged files under `Changes to be committed`.

2. View the exact line-by-line changes currently staged for commit:
   ```bash
   git diff --staged
   ```
   > Prints unified diff hunks for all staged additions (`+`) and deletions (`-`) compared against the last commit (`HEAD`).

3. View a compact list of staged filenames and line counts only:
   ```bash
   git diff --staged --stat
   ```
   > Prints each staged file path with insertion/deletion counts and a single summary line.

#### Variations
- Use the older synonym that behaves identically to `--staged`: `git diff --cached`
- Inspect staged changes for a single file only: `git diff --staged -- src/auth.js`
- View staged and unstaged changes combined against the last commit: `git diff HEAD`
- Print only the list of staged file paths (useful in scripts or linters): `git diff --staged --name-only`

## How it works
Git tracks changes across three layers: `HEAD` (last commit), the index (staging area), and the working directory. Plain `git diff` compares the working directory to the index; after `git add`, both match, so the diff is empty. Passing `--staged` (or its synonym `--cached`) shifts the comparison to the index versus `HEAD`.

## Common mistakes
- Assuming your edits disappeared because `git diff` printed nothing after `git add`; check `git status` and run `git diff --staged` to confirm they are staged.
- Editing a file again after staging it and assuming `git diff --staged` shows the newest edits; `--staged` only shows the snapshot captured by your last `git add`, while plain `git diff` shows the newer unstaged edits.
- Getting stuck in the pager when reviewing a large staged diff; press `q` to return to the shell, or run `git --no-pager diff --staged`.

## See also
- [git-diff](/command/git-diff)
- [git-status](/command/git-status)
- [I accidentally ran git add on the wrong file—how do I unstage it without losing my changes?](/how/how-unstage-file-keep-edits)
