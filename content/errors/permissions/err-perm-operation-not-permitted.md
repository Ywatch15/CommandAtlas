---
slug: err-perm-operation-not-permitted
title: "Operation not permitted"
tool: chmod
category: permissions
platforms: [unix]
difficulty: beginner
signatures:
- "Operation not permitted"
- "chown: changing ownership of '<x>': Operation not permitted"
alsoSeenAs:
- linux operation not permitted even with sudo
- macos operation not permitted terminal full disk access
- cannot chmod or chown file operation not permitted
- immutable flag causes operation not permitted
commands: [chmod, chown, lsattr, chattr, chflags]
relatedTasks: [how-copy-permissions-from-another-file, how-make-file-read-only, how-make-file-writable-again]
relatedErrors: [err-perm-chmod-changing-permissions-operation-not-permitted, err-perm-cannot-delete-immutable, err-permission-denied]
status: draft
---

## What it means
The kernel returned `EPERM` ("Operation not permitted"), meaning your process lacks the privilege or ownership required for the action—or a filesystem protection flag (such as Linux `immutable` or macOS Full Disk Access / SIP) is blocking even `root`.

## Likely causes
1. You tried to change ownership (`chown`), modify permissions (`chmod`), or delete a file owned by another user (typically `root`) without `sudo`.
2. On Linux, the file has the immutable (`i`) or append-only (`a`) attribute set via `chattr`, which blocks edits even for `root`.
3. On macOS, your terminal app lacks **Full Disk Access** for protected folders (`Desktop`, `Documents`, `Downloads`), or the file has the `uchg`/`schg` flag or is protected by System Integrity Protection (SIP).
4. The file resides on a FAT32, exFAT, or NTFS mount that does not support Unix `chmod`/`chown` operations.

## How to fix it

### 1. Check file ownership, permissions, and current user
```bash
ls -ld path/to/file && id
```
> Shows the owner, group, and mode bits alongside your active UID and groups. If the file is owned by `root` or another user, prefix your command with `sudo`.

### 2. Check for Linux immutable or append-only attributes
```bash
lsattr path/to/file
```
> Look for `i` (immutable) or `a` (append-only) in the flags column. If present and you intentionally want to unlock the file, run `sudo chattr -i path/to/file` (or `-a`) before retrying.

### 3. Check macOS file flags and Full Disk Access
```bash
ls -lO path/to/file
```
> On macOS, look for `uchg` or `schg` (clear with `chflags nouchg path/to/file`). If the error happens inside `~/Desktop`, `~/Documents`, or `~/Downloads`, grant your terminal Full Disk Access under System Settings > Privacy & Security > Full Disk Access.

### 4. Verify the filesystem type supports Unix permissions
```bash
findmnt -no FSTYPE /path/to/file
```
> If the filesystem is `vfat`, `exfat`, or `ntfs`, Unix `chown`/`chmod` will fail—change ownership at mount time using `uid=`/`gid=`/`umask=` options instead.

## Platform notes
- **macOS:** System directories such as `/System`, `/usr` (except `/usr/local`), and `/bin` are protected by System Integrity Protection (SIP) and return `Operation not permitted` even with `sudo`.
- **WSL:** Changing permissions on `/mnt/c/...` Windows files may fail unless `metadata` is enabled in `/etc/wsl.conf` under `[automount]`.

## Prevent it
- Avoid editing or creating files in your home directory using `sudo`, which leaves root-owned files that trigger `Operation not permitted` later.
- Only set immutable flags (`chattr +i`) when documented, so teammates know why standard `sudo` commands fail.

## See also
- [chmod](/command/chmod)
- [chown](/command/chown)
- [lsattr](/command/lsattr)
- [chattr](/command/chattr)
- [chflags](/command/chflags)
