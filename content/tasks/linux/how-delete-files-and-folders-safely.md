---
slug: how-delete-files-and-folders-safely
question: How do I delete a file or a non-empty folder without accidentally wiping the wrong thing?
alsoAsked:
  - remove non empty directory in linux
  - rm cannot remove directory is a directory fix
  - delete files safely in linux terminal
  - how to preview wildcard before running rm
  - rm -rf safe alternative dry run
  - remove file starting with hyphen linux
  - permanently delete folder command line linux
category: file-systems
difficulty: beginner
platforms: [ unix ]
commands: [ rm, ls ]
relatedTasks: [ how-find-and-delete-old-logs-safely, how-find-and-remove-broken-symlinks, how-move-or-rename-files ]
status: draft
---

## Short answer
Preview matching paths with `ls -ld` first, then run `rm -i <file>` for files or `rm -rI <folder>` to delete a non-empty folder with a single confirmation prompt.

```bash
ls -ld ./old-build && rm -rI ./old-build
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Preview the exact paths that match your target or wildcard before deleting anything:
   ```bash
   ls -ld ./old-build
   ```
   > Prints the exact path that will be passed to `rm` so you can catch typos or stray spaces before deleting.

2. Delete a single file with an interactive confirmation prompt:
   ```bash
   rm -iv ./temp-notes.txt
   ```
   > Asks `remove regular file './temp-notes.txt'?` (type `y` to confirm) and prints the deleted filename.

3. Delete a non-empty directory safely with a prompt:
   ```bash
   rm -rIv ./old-build
   ```
   > Asks once before recursively removing the folder and prints each removed path (on macOS, `-I` is not available in older BSD builds—use `rm -riv ./old-build` or confirm via `ls -la ./old-build` first).

#### Variations
- Remove only an *empty* directory safely (fails immediately if any files are inside): `rmdir empty-folder`
- Delete a file whose name starts with a dash (`-`): `rm -i -- -weird-file.txt`
- Delete a stubborn non-empty directory containing read-only files (only after verifying the path with `ls -ld`): `ls -ld ./dist && rm -rf ./dist`

## How it works
`rm` unlinks directory entries directly from the filesystem rather than moving them to a desktop trash bin. Once unlinked and closed by all processes, the file's data blocks are immediately marked reusable and cannot be recovered with an undo command. Passing `-r` recursively deletes directory trees, `-i` prompts for every file, and `-I` (GNU/Linux) prompts once before deleting recursively or deleting more than three files.

## Common mistakes
- **Linux and macOS:** Running `rm -rf` or `sudo rm -rf` with a stray space or unexpanded variable (for example, `rm -rf /tmp/$DIR` when `$DIR` is empty, or `rm -rf ./ build/` with a space after `./`)—**warning:** `rm -rf` permanently destroys files and directories without confirmation. Always preview the exact target with `ls -ld` (or `echo`) first, quote variables (`"$DIR"`), and avoid `-f` unless strictly needed.
- **Linux and macOS:** Expecting deleted files to appear in a Trash or Recycle Bin; terminal `rm` bypasses desktop trash permanently.
- **Linux and macOS:** Using `rm -rf folder/*` expecting hidden dotfiles inside `folder` to be removed; `*` skips dotfiles, leaving files like `.env` behind unless you remove the directory itself or match them explicitly.

## See also
- [rm](/command/rm)
- [ls](/command/ls)
- [How do I find and preview log files older than 30 days before deleting them to free up space?](/how/how-find-and-delete-old-logs-safely)
- [How do I locate broken symbolic links in a directory tree and preview them before removing them?](/how/how-find-and-remove-broken-symlinks)
