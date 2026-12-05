---
slug: how-restore-file-from-older-commit
question: How do I grab an older version of a single file from a past commit or another branch?
alsoAsked:
  - restore single file from previous commit git
  - get one file from another branch without merging
  - git restore --source commit file
  - checkout one file from old commit hash
  - recover deleted file from git history
  - pull single file from main into my branch
  - revert one file back to an older commit
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-restore, git-checkout, git-log, git-show, git-diff ]
relatedTasks: [ how-discard-unsaved-file-changes, how-see-details-of-one-commit, how-search-history-for-deleted-code ]
status: draft
---

## Short answer
Run `git restore --source=<commit-or-branch> -- <path>` to overwrite your working copy of that single file with the version from the specified commit or branch.

```bash
git restore --source=a1b2c3d -- path/to/file
```

## Platforms

### Any shell

#### Steps
1. Find the commit hash or branch that contains the version of the file you want:
   ```bash
   git log --oneline -n 10 -- path/to/file
   ```
   > Lists the most recent commits that modified `path/to/file` along with their short hashes.

2. Preview the older file contents before overwriting your current copy:
   ```bash
   git show a1b2c3d:path/to/file
   ```
   > Prints the file exactly as it existed at commit `a1b2c3d` without modifying your working directory.

3. Restore that version of the file into your working directory:
   ```bash
   git restore --source=a1b2c3d -- path/to/file
   ```
   > Replaces `path/to/file` on disk with the version from `a1b2c3d` and prints no output on success.

4. Review the difference before staging and committing:
   ```bash
   git diff -- path/to/file
   ```
   > Shows the exact line changes between your previous working copy and the restored older version.

#### Variations
- Grab a single file from another branch (such as `main`): `git restore --source=main -- config/default.json`
- Restore a file that was deleted in a previous commit by pointing to its parent (`~1` works in POSIX shells and Windows `cmd.exe`): `git restore --source=a1b2c3d~1 -- path/to/deleted-file`
- Restore the file into both your working directory and the staging area at once: `git restore --source=a1b2c3d --staged --worktree -- path/to/file`
- Use the older syntax on Git versions before 2.23 (stages the restored file automatically): `git checkout a1b2c3d -- path/to/file`

## How it works
`git restore --source=<ref> -- <path>` reads the blob object for `<path>` from the tree of `<ref>` (a commit hash, tag, or branch name) and writes it into your working directory. By default it leaves the staging index untouched so you can inspect the diff before committing.

## Common mistakes
- Running `git restore --source=<ref> -- <path>` while you have unsaved edits in that file—**warning:** this immediately overwrites your local file on disk, and uncommitted edits cannot be recovered via `git reflog`. Inspect with `git diff -- <path>` or save them with `git stash push -- <path>` first.
- Running `git checkout <commit>` without `-- <path>`, which switches your entire repository into a detached `HEAD` state instead of restoring one file; always include `-- <path>` or prefer `git restore --source=...`.
- Forgetting that `git restore --source=a1b2c3d -- <path>` does not stage the file automatically, whereas legacy `git checkout a1b2c3d -- <path>` does; check `git status` before committing.

## See also
- [git-restore](/command/git-restore)
- [git-checkout](/command/git-checkout)
- [git-show](/command/git-show)
- [I broke a file while experimenting and want to throw away my local edits back to the last commit](/how/how-discard-unsaved-file-changes)
- [A function disappeared months ago—how do I search commit history to find when it was removed?](/how/how-search-history-for-deleted-code)
