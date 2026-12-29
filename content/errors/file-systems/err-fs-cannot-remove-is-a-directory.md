---
slug: err-fs-cannot-remove-is-a-directory
title: "rm: cannot remove '<x>': Is a directory"
tool: rm
category: file-systems
platforms: [unix]
difficulty: beginner
signatures:
- "rm: cannot remove '<x>': Is a directory"
- "rm: <x>: is a directory"
alsoSeenAs:
- rm cannot remove is a directory
- how to delete a folder in linux terminal
- cannot delete directory with rm command
- difference between rm and rmdir
commands: [rm, rmdir, ls]
relatedTasks: [how-create-symbolic-link, how-delete-files-and-folders-safely, how-find-and-delete-old-logs-safely]
relatedErrors: [err-fs-directory-not-empty, err-fs-cannot-stat-not-a-directory]
status: draft
---

## What it means
By default, `rm` only removes regular files and symlinks—it refuses to delete directories unless you explicitly pass the recursive flag (`-r`).

## Likely causes
1. You ran `rm foldername` without `-r` (or tried `rm *` inside a folder that contains subdirectories).
2. You meant to remove an empty directory using `rmdir` or `rm -d`.

## How to fix it

### 1. Inspect the directory contents first
```bash
ls -la myfolder
```
> Shows whether `myfolder` is empty or contains files you still need.

### 2. Remove an empty directory safely with rmdir
```bash
rmdir myfolder
```
> Deletes `myfolder` only if it is completely empty (or use `rm -d myfolder`). If it contains files, `rmdir` refuses without losing data.

### 3. Remove a non-empty directory and its contents with rm -r (destructive)
```bash
ls -la myfolder
rm -r myfolder
```
> **Warning:** `rm -r` permanently deletes the directory and everything inside it without sending anything to the trash. Verify the exact path and contents with `ls -la myfolder` first.

### 4. Confirm the directory was removed
```bash
ls -ld myfolder
```
> Prints `No such file or directory`, confirming deletion succeeded.

## Platform notes
- **Linux vs macOS:** GNU `rm` prints `rm: cannot remove '<x>': Is a directory`; BSD/macOS `rm` prints `rm: <x>: is a directory`. The fix commands (`rmdir`, `rm -r`) are identical on both.

## Prevent it
- Use `rmdir` (or `rm -d`) when cleaning up directories you expect to be empty so you cannot accidentally wipe unexpected files.
- Always double-check directory paths before running `rm -r` (or use `rm -ri` to prompt before deleting each file).

## See also
- [rm](/command/rm)
- [rmdir](/command/rmdir)
- [ls](/command/ls)
