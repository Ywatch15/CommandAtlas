---
slug: mount-a-new-disk
title: Add and Mount a New Disk
category: file-systems
difficulty: advanced
tags: [storage, partitioning, ext4, mount, fstab]
estimatedTime: 15 minutes
prerequisites: []
steps:
  - command: lsblk
    note: Identify the exact new unformatted block device so you never touch an existing drive.
  - command: fdisk
    note: Create a new GPT partition table and partition on the verified target disk.
  - command: mkfs
    note: Format the new partition with an ext4 filesystem.
  - command: mount
    note: Attach the formatted partition to an empty mount point and verify read/write access.
  - command: blkid
    note: Retrieve the partition's UUID to configure a safe persistent mount in /etc/fstab.
relatedWorkflows: [check-and-repair-a-filesystem, free-up-disk-space, find-large-files]
status: draft
---

## Overview
Attaching a brand-new physical drive or cloud block volume to a Linux host makes the raw disk visible to the kernel, but you cannot store files on it until it is partitioned, formatted, and mounted. This workflow verifies the target device first, prepares an `ext4` partition safely, mounts it, and records its UUID for persistent boots. Targets Linux shells; requires `sudo` (root) privileges.

## Workflow Execution

### Step 1: Identify the exact new disk with `lsblk`
```bash
lsblk -e 7 -o NAME,SIZE,TYPE,FSTYPE,TRAN,MODEL,MOUNTPOINTS
```
Displays every physical disk and partition while hiding snap `loop` devices (`-e 7`). Locate your newly attached disk—it will show `TYPE=disk` with no child partitions, no `FSTYPE`, and no `MOUNTPOINTS` (for example, `sdb` or `nvme1n1`).

Always run `lsblk` first and double-check both `SIZE` and `MODEL`. Device letters like `/dev/sda` and `/dev/sdb` can shift between boots, and confirming the exact unpartitioned disk here is what prevents wiping your OS or data drive in Steps 2 and 3.

### Step 2: Create a partition table and partition with `fdisk`
```bash
sudo fdisk /dev/sdb
```
**Warning:** `fdisk` modifies the disk's partition table and can destroy existing data if aimed at the wrong device. Verify `/dev/sdb` matches the blank disk from Step 1 before proceeding.

Inside `fdisk`, press `p` to confirm the disk has no existing partitions, press `g` to create a new GPT partition table, press `n` (accepting defaults for partition 1 and full size), press `p` to review the planned layout, and press `w` to write changes and exit (`q` aborts without writing).

### Step 3: Format the new partition with `mkfs`
```bash
sudo mkfs.ext4 -L data-disk /dev/sdb1
```
**Warning:** `mkfs.ext4` permanently erases any existing filesystem on the target partition. Double-check that you are formatting the *partition* (`/dev/sdb1`), not the whole disk (`/dev/sdb`) and not an existing OS partition.

Creates an `ext4` filesystem labeled `data-disk`, printing its block size, inode count, and newly generated UUID. Formatting writes the superblocks and journal structures required before Linux can mount the partition.

### Step 4: Mount the partition onto a directory with `mount`
```bash
sudo mkdir -p /mnt/data && sudo mount /dev/sdb1 /mnt/data && df -hT /mnt/data
```
Creates an empty mount point at `/mnt/data`, attaches `/dev/sdb1`, and confirms `ext4` is mounted with the expected available space.

Testing the mount manually before touching `/etc/fstab` proves the partition and filesystem work cleanly right now. If you plan to let a regular user write to `/mnt/data`, adjust ownership afterward with `sudo chown "$USER":"$(id -gn)" /mnt/data`.

### Step 5: Get the persistent UUID with `blkid`
```bash
sudo blkid -s UUID -o value /dev/sdb1
```
Prints the bare filesystem UUID (for example, `9f4c2a1b-8e34-4b10-9a77-123456789abc`). To persist the mount across reboots, add `UUID=<that-uuid> /mnt/data ext4 defaults,nofail 0 2` to `/etc/fstab` and test it immediately with `sudo mount -a` (or `sudo findmnt --verify`) before rebooting.

Using the UUID from `blkid`—instead of `/dev/sdb1`—ensures the right disk mounts even if hardware enumeration order changes, and `nofail` prevents a missing external drive from halting boot.

## References
- [lsblk command reference](/command/lsblk)
- [fdisk command reference](/command/fdisk)
- [mkfs command reference](/command/mkfs)
- [mount command reference](/command/mount)
- [blkid command reference](/command/blkid)
