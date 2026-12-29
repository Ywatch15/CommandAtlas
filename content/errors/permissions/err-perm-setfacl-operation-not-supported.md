---
slug: err-perm-setfacl-operation-not-supported
title: "setfacl: <x>: Operation not supported"
tool: setfacl
category: permissions
platforms: [unix]
difficulty: intermediate
signatures:
- "setfacl: <x>: Operation not supported"
alsoSeenAs:
- setfacl operation not supported linux
- cannot set posix acl on filesystem
- setfacl fails on nfs exfat ntfs or docker volume
- linux acl mount option missing setfacl
commands: [setfacl, getfacl, chmod]
relatedTasks: [how-copy-permissions-from-another-file, how-grant-one-user-folder-access, how-make-new-files-inherit-acl-rules]
relatedErrors: [err-perm-operation-not-permitted, err-fs-read-only-file-system]
status: draft
---

## What it means
The filesystem hosting the target file or directory does not support POSIX Access Control Lists (ACLs), or ACL support is disabled by its current mount options.

## Likely causes
1. The path lives on a filesystem that lacks POSIX ACL support (such as `vfat`, `exfat`, `ntfs`, `tmpfs` without ACLs, or certain `sshfs`/FUSE/overlay mounts).
2. On older ext3/ext4 configurations, the partition was mounted without the `acl` option.
3. The path is on an **NFSv4** share, which uses NFSv4 ACLs (`nfs4_setfacl`) rather than POSIX `setfacl`.
4. You targeted a symlink whose underlying filesystem does not support ACLs.

## How to fix it

### 1. Check the filesystem type and mount options
```bash
findmnt -no FSTYPE,OPTIONS /path/to/file
```
> Shows whether the mount is `ext4`, `xfs`, `nfs4`, `vfat`, `exfat`, or `fuse.*`, and whether `noacl` is set.

### 2. Enable ACLs on ext3/ext4 if mounted with noacl
```bash
sudo mount -o remount,acl /mount/point
```
> Re-enables POSIX ACL support on the mount (make it permanent by adding `acl` to the options column in `/etc/fstab`). Modern ext4 and XFS enable ACLs by default unless `noacl` is explicitly configured.

### 3. Verify ACL support with getfacl and retry setfacl
```bash
setfacl -m u:alice:rw path/to/file && getfacl path/to/file
```
> `getfacl` prints the updated `user:alice:rw-` entry once the filesystem supports POSIX ACLs.

### 4. Fall back to standard group permissions on non-ACL filesystems
```bash
sudo chgrp developers path/to/file && sudo chmod 660 path/to/file
```
> Grants shared read/write access via standard Unix groups when the filesystem (such as FAT32/exFAT or basic FUSE) cannot store POSIX ACLs.

## Platform notes
- **Linux (NFSv4):** Use `nfs4_getfacl` / `nfs4_setfacl` from the `nfs4-acl-tools` package instead of POSIX `setfacl`.
- **macOS:** macOS does not ship Linux `setfacl`; use `chmod +a` and `ls -le` for macOS ACLs.

## Prevent it
- Check `findmnt -no FSTYPE,OPTIONS <path>` before automating `setfacl` inside deployment scripts or shared network mounts.

## See also
- [setfacl](/command/setfacl)
- [getfacl](/command/getfacl)
- [chmod](/command/chmod)
