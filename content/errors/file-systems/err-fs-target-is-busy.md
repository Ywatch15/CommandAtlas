---
slug: err-fs-target-is-busy
title: "umount: <x>: target is busy."
tool: umount
category: file-systems
platforms: [unix]
difficulty: beginner
signatures:
- "umount: <x>: target is busy."
- "umount: <x>: device is busy."
alsoSeenAs:
- linux umount target is busy
- cannot unmount usb drive or nfs share target is busy
- umount device is busy find what is using it
- umount failed even after closing terminal
commands: [umount, lsof, lsblk, df]
relatedTasks: [how-list-disks-and-mount-usb-drive, how-check-and-repair-ext4-filesystem, how-check-btrfs-or-lvm-layout]
relatedErrors: [err-fs-device-or-resource-busy, err-fs-read-only-file-system]
status: draft
---

## What it means
The kernel refused to unmount the filesystem because at least one running process still holds an open file handle, an active memory mapping, or its current working directory (`cwd`) inside that mount point.

## Likely causes
1. Your own terminal (or another shell/tmux pane) is currently `cd`'d inside the mounted directory.
2. An application, editor, file manager, database, or Docker container has an open file or log inside the mount.
3. A nested filesystem or bind mount is mounted underneath the directory you are trying to unmount.

## How to fix it

### 1. Move your shell out of the mounted directory first
```bash
cd ~
```
> Ensures your current shell is no longer holding the mount point as its working directory.

### 2. List every process holding files open on the mount
```bash
sudo lsof +f -- /mnt/usb
```
> Prints the `COMMAND`, `PID`, `USER`, and open file path for every process blocking unmount (you can also use `sudo fuser -vm /mnt/usb` on Linux).

### 3. Close the blocking app or stop the service cleanly
```bash
sudo lsof +f -- /mnt/usb
```
> Close the listed GUI app/editor or stop its service (for example, `sudo systemctl stop <service>`), then re-run `lsof` to confirm zero processes remain.

### 4. Unmount cleanly once no processes remain
```bash
sudo umount /mnt/usb && lsblk
```
> Prints no error on success; `lsblk` confirms the `MOUNTPOINTS` column for that partition is now empty.

## Platform notes
- **Linux (lazy unmount as last resort):** If an unreachable NFS/SMB share hangs indefinitely and cannot be stopped cleanly, `sudo umount -l /mnt/share` detaches it from the directory tree immediately (note that active local processes continue using the underlying mount until they exit, so avoid `-l` before unplugging a local USB drive with unwritten data).
- **macOS:** Use `sudo lsof +D /Volumes/MyDrive` to find blocking processes and `diskutil unmount /Volumes/MyDrive` to unmount cleanly.

## Prevent it
- Always `cd` out of a mount point and close file managers/terminals referencing it before unmounting or ejecting removable drives.

## See also
- [umount](/command/umount)
- [lsof](/command/lsof)
- [lsblk](/command/lsblk)
- [df](/command/df)
