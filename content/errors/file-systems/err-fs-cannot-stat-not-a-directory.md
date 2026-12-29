---
slug: err-fs-cannot-stat-not-a-directory
title: "Not a directory"
tool: ls
category: file-systems
platforms: [unix]
difficulty: beginner
signatures:
- "Not a directory"
- "ls: cannot access '<x>': Not a directory"
- "cd: <x>: Not a directory"
- "cp: cannot create regular file '<x>': Not a directory"
- "mv: target '<x>': Not a directory"
alsoSeenAs:
- linux bash not a directory error
- cd file not a directory
- cp or mv multiple files target is not a directory
- path component is a regular file not a directory
commands: [ls, mkdir, rm, mv, cp]
relatedTasks: [how-copy-files-and-folders, how-create-nested-folders, how-create-symbolic-link]
relatedErrors: [err-fs-no-such-file-or-directory, err-fs-file-exists, err-fs-too-many-levels-of-symbolic-links]
status: draft
---

## What it means
A command expected a directory, either at the end of the path (such as `cd foo` or copying multiple files into `dest/`) or at an intermediate segment (`a/b/c` where `a/b` is a regular file), and found a regular file instead.

## Likely causes
1. You ran `cd` on a regular file (for example, `cd app.log`) instead of its parent folder.
2. You ran `cp` or `mv` with multiple source files into a destination name that does not exist or is a regular file (so `cp a.txt b.txt missing_dir` fails with `target 'missing_dir' is not a directory`).
3. You added a trailing slash to a regular file path (`ls report.txt/`).
4. An intermediate path component in `foo/bar/baz` is a regular file instead of a directory.

## How to fix it

### 1. Inspect the path type directly
```bash
ls -ld path/to/target
```
> Shows `-` for a regular file, `d` for a directory, or `l` for a symlink so you can confirm which component is not a directory.

### 2. Remove the trailing slash when working with a file
```bash
ls -l report.txt
```
> Works cleanly on regular files without asking the OS to traverse `report.txt/` as a directory.

### 3. Create the destination directory before copying or moving multiple files
```bash
mkdir -p backup && cp a.txt b.txt backup/
```
> Ensures `backup/` exists as a real directory before passing multiple source files to `cp` or `mv`.

### 4. Remove or rename a conflicting regular file blocking a directory path
```bash
mv foo/bar foo/bar.bak && mkdir -p foo/bar/baz
```
> Moves the blocking file aside safely so the directory hierarchy can be created cleanly.

## Platform notes
- **Linux and macOS:** Error messages and commands are identical across Unix-like systems.

## Prevent it
- Always add a trailing slash on destination directories (`cp a.txt b.txt dest/`) and create target directories first with `mkdir -p`.

## See also
- [ls](/command/ls)
- [mkdir](/command/mkdir)
- [cp](/command/cp)
- [mv](/command/mv)
