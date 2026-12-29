---
slug: err-fs-too-many-levels-of-symbolic-links
title: "Too many levels of symbolic links"
tool: ls
category: file-systems
platforms: [unix]
difficulty: intermediate
signatures:
- "Too many levels of symbolic links"
- "ls: cannot access '<x>': Too many levels of symbolic links"
- "cat: <x>: Too many levels of symbolic links"
- "cd: <x>: Too many levels of symbolic links"
alsoSeenAs:
- linux too many levels of symbolic links
- symlink loop circular symbolic link error
- created relative ln -s symlink in wrong directory
- docker or nginx too many levels of symbolic links
commands: [ls, find, rm]
relatedTasks: [how-find-and-delete-old-logs-safely, how-create-symbolic-link, how-delete-files-and-folders-safely]
relatedErrors: [err-fs-no-such-file-or-directory, err-fs-cannot-stat-not-a-directory]
status: draft
---

## What it means
When resolving a path, the kernel followed symbolic links repeatedly past its maximum hop limit (commonly 40 on Linux) without reaching a real file or directory. Almost always, a symlink points to itself directly or forms a cycle (`a -> b -> a`).

## Likely causes
1. You created a **relative** symlink using the target name relative to your current directory instead of relative to the *link's* directory (for example, `ln -s foo.conf /etc/app/foo.conf` created `/etc/app/foo.conf -> foo.conf`, pointing to itself).
2. Two symlinks point to each other (`a -> b` and `b -> a`), creating an infinite loop.
3. A directory symlink points back to one of its own parent directories (for example, `ln -s .. loop`).

## How to fix it

### 1. Inspect the symlink target directly without following it
```bash
ls -ld path/to/link
```
> Shows the exact arrow target (`link -> link` or `a -> b`). Because `ls -ld` does not dereference the final link, it reveals the loop immediately.

### 2. Trace the full symlink chain to spot the cycle
```bash
namei -l path/to/link
```
> Walks each component of the path step by step so you can see exactly where the loop repeats (if `namei` is unavailable, inspect each target manually with `readlink path/to/link`).

### 3. Remove the circular symlink (safe—does not delete real target files)
```bash
rm path/to/link
```
> Deletes only the broken symlink itself, never a target directory. Never add a trailing slash (`rm path/to/link/`).

### 4. Recreate the symlink using an absolute path
```bash
ln -s /full/absolute/path/to/target /full/path/to/link && ls -l /full/path/to/link
```
> Using an absolute target path eliminates relative-directory confusion so the link resolves cleanly from anywhere.

## Platform notes
- **Linux and macOS:** Error wording is identical. `namei` is provided by `util-linux` on Linux; on macOS, use `ls -l` or `readlink` to inspect each link in the chain.

## Prevent it
- Always pass an **absolute path** as the target when running `ln -s` across different directories, and test the new link immediately with `ls -lL /path/to/link`.

## See also
- [ls](/command/ls)
- [find](/command/find)
- [rm](/command/rm)
