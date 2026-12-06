---
slug: check-and-repair-a-filesystem
title: Check and Repair a Filesystem
category: file-systems
difficulty: advanced
tags: [fsck, ext4, storage, recovery, maintenance]
estimatedTime: 15 minutes
prerequisites: []
steps:
  - command: lsblk
    note: Identify the exact partition device name, filesystem type, and current mount point.
  - command: umount
    note: Unmount the target partition cleanly before running any repair tool.
  - command: fsck
    note: Run a read-only check first to preview errors, then repair the unmounted filesystem.
  - command: mount
    note: Remount the repaired partition and verify files are readable.
relatedWorkflows: [mount-a-new-disk, free-up-disk-space, troubleshoot-slow-server]
status: draft
---

## Overview
Unexpected power loss, bad sectors, or abruptly unplugged drives can leave a Linux filesystem with inconsistent metadata or force it into read-only mode. This workflow identifies the exact partition, unmounts it safely, previews and repairs filesystem errors with `fsck`, and remounts it cleanly. Targets Linux shells (`ext2`, `ext3`, and `ext4` partitions; `xfs` requires `xfs_repair` instead); requires `sudo` privileges.

## Workflow Execution

### Step 1: Identify the target partition and filesystem type with `lsblk`
```bash
lsblk -f
```
Lists every block device alongside its `FSTYPE`, `LABEL`, `UUID`, and `MOUNTPOINTS`. Note the exact partition path (for example, `/dev/sdb1`) and confirm it is an `ext4` (or `ext2`/`ext3`) filesystem rather than a root `/` partition currently running the OS.

Running `lsblk -f` first prevents targeting the wrong partition or running `fsck` on a filesystem type like `xfs` or `btrfs` that uses its own dedicated repair tools. If the damaged partition is your live root filesystem (`/`), boot into a Linux live USB or recovery environment before continuing.

### Step 2: Unmount the partition cleanly with `umount`
```bash
cd ~ && sudo umount /dev/sdb1 && lsblk -f /dev/sdb1
```
Moves your shell out of the mount point, detaches `/dev/sdb1`, and confirms its `MOUNTPOINTS` column is now empty. If `umount` reports `target is busy`, close any processes holding files on that mount before proceeding.

**Warning:** Never run `fsck` in repair mode on a mounted read-write filesystem. While mounted, the kernel caches metadata in memory and can overwrite `fsck`'s fixes mid-repair, causing severe data corruption.

### Step 3: Preview errors and repair the filesystem with `fsck`
```bash
sudo fsck -n /dev/sdb1
```
Runs a non-destructive read-only check (`-n`) that reports inode, block, or superblock inconsistencies without writing any changes to disk. Review the reported errors first; once you are ready to repair (and have backed up critical data if the drive is failing), run `sudo fsck /dev/sdb1` to approve each fix interactively, or `sudo fsck -y /dev/sdb1` if there are thousands of prompts.

Starting with `-n` gives you a safe dry run so you know the extent of the damage before modifying on-disk structures. If `fsck` recovers orphaned files without directory entries, it places them inside the partition's `lost+found` directory.

### Step 4: Remount and verify the filesystem with `mount`
```bash
sudo mount /dev/sdb1 /mnt/data && ls -la /mnt/data
```
Reattaches `/dev/sdb1` to `/mnt/data` and lists top-level files so you can confirm the filesystem mounts read-write without kernel errors. Check `/mnt/data/lost+found` if Step 3 reported unlinked inodes.

Remounting immediately confirms the superblock and journal are clean and ready for normal use. If the mount still fails or drops back to read-only, check `sudo dmesg -T | tail -n 30` for underlying hardware I/O failures.

## References
- [lsblk command reference](/command/lsblk)
- [umount command reference](/command/umount)
- [fsck command reference](/command/fsck)
- [mount command reference](/command/mount)
