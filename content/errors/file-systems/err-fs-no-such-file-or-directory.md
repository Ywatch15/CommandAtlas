---
slug: err-fs-no-such-file-or-directory
title: "ls: cannot access '<x>': No such file or directory"
tool: ls
category: file-systems
platforms: [unix]
difficulty: beginner
signatures:
- "ls: cannot access '<x>': No such file or directory"
- "ls: <x>: No such file or directory"
- "cat: <x>: No such file or directory"
- "cp: cannot stat '<x>': No such file or directory"
- "mv: cannot stat '<x>': No such file or directory"
alsoSeenAs:
- linux no such file or directory even though file exists
- cannot access file with spaces or wrong case
- broken symlink reports no such file or directory
- relative path fails no such file or directory
commands: [ls, find, locate, tree]
relatedTasks: [how-find-and-delete-old-logs-safely, how-find-duplicate-files-by-hash, how-find-files-by-age-mtime-ctime]
relatedErrors: [err-fs-cannot-stat-not-a-directory, err-fs-too-many-levels-of-symbolic-links]
status: draft
---

## What it means
The OS looked up the exact path you passed and found no file or directory there—either because of a typo, wrong working directory, wrong letter case, unquoted spaces, or a broken symbolic link whose target was moved or deleted.

## Likely causes
1. You ran a relative path from the wrong current directory.
2. There is a typo or capitalization mismatch on a case-sensitive Linux filesystem (`Report.pdf` vs `report.pdf`).
3. The filename contains spaces and was not wrapped in quotes (so `ls my file.txt` looked for two separate files named `my` and `file.txt`).
4. The entry exists as a **broken symlink**—`ls -l` shows it, but reading its target fails with `No such file or directory`.

## How to fix it

### 1. Check your current directory and exact filenames
```bash
pwd && ls -la
```
> Confirms your working directory and lists exact names (including hidden dotfiles and symlinks marked with `->`).

### 2. Search for the file by name (case-insensitive)
```bash
find . -maxdepth 3 -iname "*report*"
```
> Prints the exact relative path regardless of capitalization (for a system-wide index search, run `locate -i report`).

### 3. Quote paths that contain spaces or special characters
```bash
ls -l "my report file.txt"
```
> Treats the entire path as a single argument instead of splitting on spaces.

### 4. Check for a broken symlink if the name is visible in ls
```bash
ls -l path/to/file
```
> If output shows `file -> /missing/target` (often highlighted in red), the symlink itself exists while its target does not. Recreate the symlink with the correct target or remove the dangling link with `rm path/to/file`.

## Platform notes
- **Linux vs macOS:** Linux filesystems (ext4, XFS) are case-sensitive (`README.md` ≠ `readme.md`), whereas default macOS APFS is case-insensitive.
- **WSL:** Windows paths use `/mnt/c/...` (lowercase) inside WSL, not `C:\...`.

## Prevent it
- Use `Tab` completion in your shell so paths, spaces, and capitalization are filled accurately before running a command.
- Use `tree -L 2` to orient yourself quickly inside unfamiliar project folders.

## See also
- [ls](/command/ls)
- [find](/command/find)
- [locate](/command/locate)
- [tree](/command/tree)
