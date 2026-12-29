---
slug: err-fs-device-or-resource-busy
title: "mount: <x>: <x> already mounted or mount point busy."
tool: mount
category: file-systems
platforms: [unix]
difficulty: intermediate
signatures:
- "mount: <x>: <x> already mounted or mount point busy."
- "mount: <x>: already mounted on <x>."
- "Device or resource busy"
alsoSeenAs:
- linux mount already mounted or mount point busy
- device or resource busy when mounting or formatting disk
- cannot format partition device or resource busy
- lvm or raid holding block device busy
commands: [mount, umount, lsof, lsblk, blkid]
relatedTasks: [how-list-disks-and-mount-usb-drive, how-check-and-repair-ext4-filesystem, how-check-filesystem-type-of-device]
relatedErrors: [err-fs-target-is-busy, err-fs-wrong-fs-type-bad-superblock, err-fs-read-only-file-system]
status: draft
---

## What it means
The kernel refused to mount, unmount, format, or modify the block device or mount directory because it is already mounted elsewhere, actively in use by another process, or claimed by a kernel subsystem (such as LVM, RAID, swap, or device-mapper).

## Likely causes
1. The partition is already mounted at another directory (for example, auto-mounted under `/media/...` by your desktop environment).
2. A process has its working directory (`cwd`) or an open file inside the mount-point directory.
3. A kernel layer—swap, LVM volume group, `mdadm` RAID, LUKS/dm-crypt, or a loop device—currently holds the underlying block device open.
4. You ran `mkfs`, `fdisk`, or `fsck` on a partition that is still mounted.

## How to fix it

### 1. Check whether the device is already mounted or claimed by a subsystem
```bash
lsblk -f
```
> Shows every disk, partition, filesystem type, and active `MOUNTPOINTS` entry (including `[SWAP]`, `lvm`, or `crypt`) so you can see immediately where the device is attached.

### 2. Inspect processes holding the mount point or device open
```bash
sudo lsof +f -- /mnt/target
```
> Lists any process blocking the mount point (use `sudo lsof /dev/sdb1` if checking a block device directly). Close those apps or `cd ~` out of `/mnt/target`.

### 3. Unmount the existing mount point first before remounting or formatting
```bash
sudo umount /dev/sdb1
```
> Detaches the existing mount cleanly (for active swap, run `sudo swapoff /dev/sdb1`). Confirm `MOUNTPOINTS` is empty in `lsblk` before retrying `mount` or `mkfs`.

### 4. Mount at your intended directory cleanly
```bash
sudo mount /dev/sdb1 /mnt/data && findmnt /mnt/data
```
> Attaches the partition and verifies its active mount options and source device.

## Platform notes
- **Linux desktops:** Removable USB drives often auto-mount under `/run/media/$USER/` or `/media/$USER/`. Unmount from the file manager or `sudo umount /dev/sdb1` before mounting it manually under `/mnt`.

## Prevent it
- Always run `lsblk -f` before running `mount`, `mkfs`, or partitioning commands so you never target a mounted or active system device.

## See also
- [mount](/command/mount)
- [umount](/command/umount)
- [lsof](/command/lsof)
- [lsblk](/command/lsblk)
- [blkid](/command/blkid)
