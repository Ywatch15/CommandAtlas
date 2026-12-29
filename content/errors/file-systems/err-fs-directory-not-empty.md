---
slug: err-fs-directory-not-empty
title: "rmdir: failed to remove '<x>': Directory not empty"
tool: rmdir
category: file-systems
platforms: [unix]
difficulty: beginner
signatures:
- "rmdir: failed to remove '<x>': Directory not empty"
- "rm: cannot remove '<x>': Directory not empty"
- "mv: cannot move '<x>' to '<x>': Directory not empty"
alsoSeenAs:
- rmdir failed to remove directory not empty
- cannot delete folder because hidden files are inside
- rm -rf directory not empty nfs or macos ds_store
- directory looks empty in ls but rmdir says not empty
commands: [rmdir, ls, rm, find]
relatedTasks: [how-find-and-delete-old-logs-safely, how-create-symbolic-link, how-delete-files-and-folders-safely]
relatedErrors: [err-fs-cannot-remove-is-a-directory, err-fs-no-such-file-or-directory]
status: draft
---

## What it means
You tried to remove a directory with `rmdir` (which only deletes completely empty directories), and at least one file, hidden dotfile, or subdirectory still exists inside it.

## Likely causes
1. The folder looks empty under plain `ls`, but contains hidden dotfiles (such as `.DS_Store`, `.gitignore`, `.env`, or `.gitkeep`).
2. One or more nested subdirectories remain inside the folder.
3. On NFS or network shares, a process is holding an open deleted file, causing the server to keep a temporary `.nfs*` lock file in the directory.

## How to fix it

### 1. List all contents including hidden dotfiles
```bash
ls -la mydir
```
> Shows every regular file, hidden dotfile (`.env`, `.DS_Store`), and nested subdirectory inside `mydir`.

### 2. Preview all nested files before deleting anything
```bash
find mydir -maxdepth 3
```
> Prints the contents recursively so you can verify nothing important is still inside `mydir`.

### 3. Remove the directory and its contents recursively (destructive)
```bash
rm -r mydir
```
> **Warning:** `rm -r` permanently deletes `mydir` and every file inside it with no trash/recycle bin recovery. Always check the output of `find mydir` or `ls -la mydir` first, and avoid adding `-f` unless you intentionally want to suppress prompts.

### 4. Verify the directory is gone
```bash
ls -ld mydir
```
> Prints `No such file or directory`, confirming `mydir` has been removed cleanly.

## Platform notes
- **Linux and macOS:** Error messages and commands are identical. On macOS, Finder frequently drops invisible `.DS_Store` files inside otherwise empty folders.
- **NFS shares:** If `rm -r` itself reports `Directory not empty` because of a `.nfs*` file, find the process keeping it open with `lsof +D mydir` and stop it before removing the folder.

## Prevent it
- Use `ls -la` when checking whether a directory is truly empty before running `rmdir`.
- When you specifically want to remove nested *empty* directories only, use `find mydir -type d -empty -delete`.

## See also
- [rmdir](/command/rmdir)
- [ls](/command/ls)
- [rm](/command/rm)
- [find](/command/find)
