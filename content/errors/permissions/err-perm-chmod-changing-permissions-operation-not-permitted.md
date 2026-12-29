---
slug: err-perm-chmod-changing-permissions-operation-not-permitted
title: "chmod: changing permissions of '<x>': Operation not permitted"
tool: chmod
category: permissions
platforms: [unix]
difficulty: beginner
signatures:
- "chmod: changing permissions of '<x>': Operation not permitted"
- "chmod: Unable to change file mode on <x>: Operation not permitted"
alsoSeenAs:
- chmod changing permissions operation not permitted
- cannot chmod file owned by root or another user
- chmod operation not permitted even with sudo
- docker or wsl chmod operation not permitted
commands: [chmod, chown, lsattr, chattr]
relatedTasks: [how-copy-permissions-from-another-file, how-make-file-read-only, how-make-file-writable-again]
relatedErrors: [err-perm-operation-not-permitted, err-perm-cannot-delete-immutable, err-perm-chown-invalid-user]
status: draft
---

## What it means
Only a file's owner or `root` can change its permission bits with `chmod`. You ran `chmod` on a file or directory owned by another user (often `root` or a container UID), on an immutable file, or on a filesystem that ignores Unix permissions.

## Likely causes
1. The file or directory is owned by `root` or another user (common inside shared folders, web roots, or files created by Docker containers).
2. On Linux, the file has the immutable (`i`) or append-only (`a`) attribute set via `chattr`, blocking `chmod` even for `root`.
3. The file lives on a FAT32, exFAT, NTFS, or read-only mount that does not support changing POSIX mode bits.
4. On macOS, a system file is protected by SIP or a user/system flag (`uchg` / `schg`).

## How to fix it

### 1. Check the file owner and your current user
```bash
ls -ld path/to/file && id
```
> Shows who owns the file alongside your active username and UID. If you are not the owner, use `sudo` (or transfer ownership to yourself if it lives in your own project folder).

### 2. Run chmod with sudo—or reclaim ownership if it is your project file
```bash
sudo chmod 644 path/to/file
```
> Updates the permissions cleanly (if the file belongs inside your home directory or repo, reclaim it with `sudo chown "$USER":"$(id -gn)" path/to/file` so you do not need `sudo` repeatedly).

### 3. Check for Linux immutable attributes if even sudo fails
```bash
lsattr path/to/file
```
> If `i` appears in the attribute column, clear it with `sudo chattr -i path/to/file` before re-running `chmod`.

### 4. Verify the filesystem supports Unix mode bits
```bash
findmnt -no FSTYPE /path/to/file
```
> If the filesystem is `vfat`, `exfat`, or `ntfs`, POSIX `chmod` is unsupported—adjust permissions at mount time using `umask=`/`fmask=`/`dmask=` options instead.

## Platform notes
- **macOS:** BSD `chmod` prints `chmod: Unable to change file mode on <x>: Operation not permitted`. Check for `uchg`/`schg` flags with `ls -lO path/to/file` (clear with `chflags nouchg path/to/file`).
- **WSL:** Changing permissions under `/mnt/c/...` requires `metadata` enabled in `/etc/wsl.conf` under `[automount]`.

## Prevent it
- Avoid running builds, package installs, or Git commands with `sudo` inside your personal workspace so files stay owned by your normal user.

## See also
- [chmod](/command/chmod)
- [chown](/command/chown)
- [lsattr](/command/lsattr)
- [chattr](/command/chattr)
