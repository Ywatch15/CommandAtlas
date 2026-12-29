---
slug: err-fs-read-only-file-system
title: "Read-only file system"
tool: mount
category: file-systems
platforms: [unix]
difficulty: beginner
signatures:
- "Read-only file system"
- "cannot create <x>: Read-only file system"
- "rm: cannot remove '<x>': Read-only file system"
- "mkdir: cannot create directory '<x>': Read-only file system"
alsoSeenAs:
- linux read-only file system error
- ubuntu or raspberry pi filesystem turned read-only
- cannot write or delete files read-only file system
- external drive or usb mounted read-only
- macos read-only file system
commands: [mount, lsblk, fsck, df]
relatedTasks: [how-check-mounted-filesystems, how-list-disks-and-mount-usb-drive, how-check-and-repair-ext4-filesystem]
relatedErrors: [err-fs-wrong-fs-type-bad-superblock, err-fs-target-is-busy, err-fs-device-or-resource-busy]
status: draft
---

## What it means
The Linux or Unix kernel refused a write, create, delete, or permission change because the target filesystem is mounted read-only (`ro`). Either it was mounted that way intentionally, a dirty/corrupted filesystem caused the kernel to remount it read-only to prevent data loss, or the storage device itself has failed.

## Likely causes
1. Kernel I/O errors or filesystem corruption triggered the `errors=remount-ro` safeguard on an ext4/XFS partition.
2. An external USB/SD drive or NTFS/exFAT partition was left unclean (for example, Windows Fast Startup or improper unplugging), so Linux mounted it read-only.
3. The path lives on an intentionally read-only mount (such as a squashfs snap, ISO image, read-only Docker volume, or macOS System Integrity Protection root volume).
4. An SD card, USB flash drive, or SSD has locked itself into read-only mode due to a physical lock switch or worn-out flash memory.

## How to fix it

### 1. Check whether the filesystem is mounted ro or rw
```bash
findmnt -no OPTIONS /path/to/dir || mount | grep " $(df -P /path/to/dir | awk 'NR==2{print $6}') "
```
> Prints mount options including `ro` (read-only) or `rw` (read-write) so you can confirm the exact mount point and device (for example, `/dev/sdb1`).

### 2. Check recent kernel disk or filesystem errors
```bash
sudo dmesg -T | grep -iE 'ext4|xfs|i/o error|read-only' | tail -n 20
```
> Reveals whether the kernel forced read-only mode due to corruption or hardware I/O errors. If you see hardware/I/O errors, **back up your data immediately** before attempting repairs.

### 3. Try remounting read-write (only if no hardware errors exist)
```bash
sudo mount -o remount,rw /mount/point
```
> Switches a clean filesystem back to read-write mode. If it immediately drops back to `ro` or fails with `cannot remount ... read-write, is write-protected`, check the physical write-protect switch or run `fsck` while unmounted.

### 4. Repair an unmounted filesystem with fsck
```bash
sudo umount /dev/sdb1
sudo fsck -y /dev/sdb1
```
> **Warning:** Never run `fsck` on a mounted read-write filesystem—doing so can cause severe corruption. Always unmount the partition first (for the root `/` filesystem, reboot into recovery mode or a live USB), then repair and remount with `sudo mount /dev/sdb1 /mount/point`.

## Platform notes
- **Windows dual-boot (NTFS):** If an NTFS partition mounts read-only, boot into Windows and disable Fast Startup (or shut down fully instead of hibernating), because Linux mounts hibernated NTFS volumes read-only to protect data.
- **macOS:** Modern macOS protects system directories on a signed read-only system volume; store writable files under `/Users/`, `/tmp/`, or `/usr/local/` (or `/opt/homebrew/`).

## Prevent it
- Always unmount removable drives cleanly with `umount` (or Safely Remove) before unplugging them.
- Monitor drive health with SMART (`smartctl`) so failing SSDs or SD cards are replaced before they lock into read-only mode.

## See also
- [mount](/command/mount)
- [lsblk](/command/lsblk)
- [fsck](/command/fsck)
- [df](/command/df)
