---
slug: how-unmount-drive-safely
question: How do I safely flush writes and unmount a drive or mount point?
alsoAsked:
  - safely unmount USB drive or partition in linux
  - umount command vs unmount typo
  - flush disk write cache before unplugging USB drive
  - check if drive is still mounted after umount
  - unmount by mount point or device path linux
  - why does umount take a few seconds before returning
  - safely eject external drive in linux terminal
category: file-systems
difficulty: beginner
platforms: [ unix ]
commands: [ umount, umount ]
relatedTasks: [ how-mount-partition-or-usb-drive, how-find-what-process-locks-mount, how-list-block-devices-and-partitions ]
status: draft
---

## Short answer
Leave the mounted folder first (`cd ~`), run `sudo umount /mnt/usb` (and wait until the prompt returns), then run `umount` before physically unplugging the drive.

```bash
cd ~ && sudo umount /mnt/usb && umount
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Ensure your terminal's current working directory is outside the mount point:
   ```bash
   cd ~
   ```
   > Moves your shell back to your home directory so your own shell session does not block `umount` with `target is busy`.

2. Unmount the filesystem by specifying its mount point (or `/dev/<partition>`):
   ```bash
   sudo umount /mnt/usb
   ```
   > Flushes buffered file writes to the storage device, closes filesystem journal metadata, and detaches `/mnt/usb`; wait until the command finishes and returns your prompt.

3. Flush any remaining kernel block buffers and confirm the device is no longer mounted:
   ```bash
   umount && mount /mnt/usb || echo "Unmounted cleanly"
   ```
   > Forces any remaining dirty buffers to disk and confirms `/mnt/usb` is no longer in the active mount table.

#### Variations
- Unmount by device path instead of mount point: `sudo umount /dev/sdb1`
- Unmount and power down a USB drive cleanly as a non-root user on desktop Linux systems with `udisks2`: `udisksctl unmount -b /dev/sdb1 && udisksctl power-off -b /dev/sdb`
- Unmount on macOS from the terminal: `diskutil unmount /Volumes/MY_USB` (or `diskutil eject /dev/disk4`)

## How it works
Linux caches disk writes in RAM (`page cache`) to improve throughput and writes them asynchronously in the background. `umount` atomically flushes all dirty pages belonging to that mounted filesystem to the underlying block device, replays/closes journal state, and removes the mount point from the kernel's mount namespace.

## Common mistakes
- **Linux and macOS:** Unplugging a USB stick or external drive immediately without running `umount`—**warning:** buffered writes still sitting in RAM never reach the drive, causing silent file truncation or filesystem corruption. Always wait for `sudo umount` to exit cleanly before disconnecting hardware.
- **Linux and macOS:** Typing `unmount` instead of `umount` (the Unix command is spelled `umount`, with no `n` after `u`).
- **Linux and macOS:** Using `sudo umount -l` (lazy unmount) as a shortcut when `target is busy` and immediately pulling the USB cable—**warning:** `-l` detaches the path from the directory tree while background processes keep writing to the device; always inspect and close locking processes first.

## See also
- [umount](/command/umount)
- [umount](/command/umount)
- [How do I mount a disk partition or USB drive onto a directory safely?](/how/how-mount-partition-or-usb-drive)
- [Linux says "target is busy" when unmounting—how do I find what process is using the mount and release it?](/how/how-find-what-process-locks-mount)
