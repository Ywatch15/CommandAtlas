---
slug: how-wipe-untracked-junk-files
question: My workspace is cluttered with build artifacts and untracked files—how do I preview and delete them safely?
alsoAsked:
  - remove all untracked files in git
  - git clean dry run preview
  - delete untracked files and folders git
  - clean up junk files in git working directory
  - wipe build artifacts with git clean
  - git clean -fd vs -fdx
  - clear untracked files safely in git
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-clean, git-status ]
relatedTasks: [ how-discard-unsaved-file-changes, how-stash-untracked-new-files, how-reset-local-branch-to-match-remote ]
status: draft
---

## Short answer
Always preview deletions first with `git clean -nd`, then run `git clean -fd` to permanently remove those untracked files and directories.

```bash
git clean -nd && git clean -fd
```

## Platforms

### Any shell

#### Steps
1. Review your repository state so you know which untracked files exist:
   ```bash
   git status -uall
   ```
   > Lists every individual untracked file, including files nested inside untracked directories.

2. Run a dry run to preview every file and directory that would be deleted:
   ```bash
   git clean -nd
   ```
   > Prints lines prefixed with `Would remove ...` without deleting anything from disk.

3. After verifying every listed path is safe to erase, run the actual clean:
   ```bash
   git clean -fd
   ```
   > Permanently deletes the listed untracked files and directories and prints `Removing ...` for each item.

4. Or use interactive mode if you want to keep some untracked files while deleting others:
   ```bash
   git clean -id
   ```
   > Lists candidates and opens an interactive menu where you can filter or select individual files to delete.

#### Variations
- Preview cleaning only inside a specific subdirectory: `git clean -nd -- build/`
- Preview removing both untracked AND `.gitignore`d build artifacts (such as `dist/` or `node_modules/`): `git clean -ndx`
- Preview removing ONLY `.gitignore`d artifacts while preserving brand-new untracked source files: `git clean -ndX`

## How it works
`git clean` scans the working directory for files that are not tracked in the Git index and deletes them from disk. Git requires `-f` (`--force`) to prevent accidental deletion (unless `clean.requireForce` is disabled), `-d` to include untracked directories, and `-n` (`--dry-run`) to simulate without touching the filesystem.

## Common mistakes
- Running `git clean -fd` without previewing first—**warning:** untracked files were never stored in Git's object database, so `git clean` permanently deletes them and `git reflog` cannot recover them. Always run `git clean -nd` first, or use `git clean -id` interactively.
- Running `git clean -fdx` blindly—**warning:** `-x` deletes ignored files too, including local `.env` secrets, SQLite databases, and `node_modules/`. Always inspect with `git clean -ndx` first and exclude sensitive files (`git clean -ndx -e .env`).
- Expecting `git clean -fd` to discard edits to tracked files; `git clean` only removes untracked files, whereas tracked modifications require `git restore`.

## See also
- [git-clean](/command/git-clean)
- [git-status](/command/git-status)
- [I broke a file while experimenting and want to throw away my local edits back to the last commit](/how/how-discard-unsaved-file-changes)
- [Stashing ignored the brand-new files I created—how do I include untracked files in a stash?](/how/how-stash-untracked-new-files)
