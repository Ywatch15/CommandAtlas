---
slug: err-fs-file-exists
title: "mkdir: cannot create directory '<x>': File exists"
tool: mkdir
category: file-systems
platforms: [unix]
difficulty: beginner
signatures:
- "mkdir: cannot create directory '<x>': File exists"
- "mkdir: <x>: File exists"
- "ln: failed to create symbolic link '<x>': File exists"
alsoSeenAs:
- mkdir cannot create directory file exists
- cannot create folder because file with same name exists
- mkdir fails in bash script when directory already exists
- ln -s failed to create symbolic link file exists
commands: [mkdir, ls, rm]
relatedTasks: [how-create-nested-folders, how-create-symbolic-link, how-delete-files-and-folders-safely]
relatedErrors: [err-fs-directory-not-empty, err-fs-cannot-stat-not-a-directory]
status: draft
---

## What it means
You tried to create a directory (or symlink) at a path where a file, directory, or symlink with that exact name already exists. On Unix filesystems, a regular file and a directory cannot share the same name inside the same parent folder.

## Likely causes
1. A directory with that name was already created earlier (common when re-running setup scripts that omit `-p`).
2. A **regular file** or symlink already occupies that exact name, blocking `mkdir` even when `-p` is used.
3. On case-insensitive filesystems (like default macOS APFS), `mkdir Build` collides with an existing `build` file or folder.

## How to fix it

### 1. Check what already exists at that path
```bash
ls -ld mydir
```
> Look at the first character of the permissions column: `d` means a directory already exists, `-` means a regular file, and `l` means a symlink.

### 2. Use mkdir -p in scripts so existing directories are not an error
```bash
mkdir -p path/to/mydir
```
> Creates missing parent directories and exits `0` quietly if `mydir` is already a directory (note that `mkdir -p` still fails if a *regular file* exists at that path).

### 3. Rename or remove the conflicting file if it is not a directory
```bash
mv mydir mydir.bak && mkdir mydir
```
> Safely moves the conflicting file out of the way before creating the directory (or remove it with `rm mydir` only after confirming you no longer need it).

### 4. Update an existing symlink cleanly with ln -sfn
```bash
ln -sfn /new/target mylink
```
> Replaces an existing symlink without error (avoid using `-f` blindly if `mylink` could be a real directory with files inside).

## Platform notes
- **Linux vs macOS:** GNU `mkdir` prints `mkdir: cannot create directory '<x>': File exists`; BSD/macOS `mkdir` prints `mkdir: <x>: File exists`. `mkdir -p` works identically on both.

## Prevent it
- Always use `mkdir -p` in shell scripts, Makefiles, and CI pipelines so directory creation is idempotent on re-runs.

## See also
- [mkdir](/command/mkdir)
- [ls](/command/ls)
- [rm](/command/rm)
