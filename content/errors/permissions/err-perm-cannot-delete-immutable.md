---
slug: err-perm-cannot-delete-immutable
title: "rm: cannot remove '<x>': Operation not permitted"
tool: chattr
category: permissions
platforms: [unix]
difficulty: intermediate
signatures:
- "rm: cannot remove '<x>': Operation not permitted"
- "mv: cannot move '<x>': Operation not permitted"
- "rm: <x>: Operation not permitted"
alsoSeenAs:
- cannot delete file even with sudo rm -rf
- linux immutable file operation not permitted
- lsattr chattr -i cannot remove file
- macos locked file chflags nouchg cannot delete
commands: [lsattr, chattr, chflags, chmod]
relatedTasks: [how-make-file-read-only, how-make-file-writable-again, how-allow-group-collaborate-in-shared-folder]
relatedErrors: [err-perm-operation-not-permitted, err-perm-chmod-changing-permissions-operation-not-permitted, err-fs-read-only-file-system]
status: draft
---

## What it means
Standard Unix permissions (`rwx`) allow deletion, yet even `root` (`sudo rm`) was blocked with `Operation not permitted`. On Linux, this most commonly means the **immutable** (`i`) or **append-only** (`a`) attribute is set on the file or its parent directory—or on macOS, the file is locked with `uchg`/`schg`.

## Likely causes
1. The file (or its parent directory) has the Linux immutable flag (`i`) or append-only flag (`a`) set via `chattr` (common on hardened `/etc/resolv.conf`, logs, or compromised servers).
2. On macOS, the file or folder is locked (`uchg` user immutable or `schg` system immutable) via Finder's "Locked" checkbox or `chflags`.
3. The parent directory has the sticky bit (`+t`, like `/tmp`) and you do not own the file.
4. The file resides on a read-only filesystem or immutable snapshot.

## How to fix it

### 1. Check for Linux immutable or append-only flags on both file and parent directory
```bash
lsattr path/to/file
lsattr -d path/to
```
> Look for `i` (immutable) or `a` (append-only) in the flags string (for example, `----i---------e-------`).

### 2. Clear the immutable or append-only flag on Linux
```bash
sudo chattr -i path/to/file
```
> Removes the immutable lock (use `-a` if `a` was set, and clear the flag on the parent directory too if `lsattr -d` showed `i`).

### 3. Check and clear macOS lock flags instead
```bash
ls -lO path/to/file
chflags nouchg path/to/file
```
> If `ls -lO` shows `uchg`, `chflags nouchg` unlocks it (for `schg`, use `sudo chflags noschg` when not blocked by SIP).

### 4. Remove the file once unlocked and verify
```bash
rm path/to/file && ls -l path/to/file
```
> Prints `No such file or directory`, confirming the file has been deleted cleanly.

## Platform notes
- **Linux:** `chattr` and `lsattr` work on ext2/ext3/ext4, XFS, and Btrfs (not FAT32/exFAT/NTFS or most FUSE mounts).
- **macOS:** Use `ls -lO` and `chflags`—macOS does not ship `lsattr` or `chattr`.

## Prevent it
- Document any `chattr +i` locks you apply in your team runbooks so future admins do not waste time debugging why `sudo rm` fails.

## See also
- [lsattr](/command/lsattr)
- [chattr](/command/chattr)
- [chflags](/command/chflags)
- [chmod](/command/chmod)
