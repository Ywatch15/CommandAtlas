---
slug: how-list-disks-and-mount-usb-drive
question: How do I see attached drives and partitions, mount a USB or secondary disk, and unmount it safely?
alsoAsked:
  - list connected hard drives and usb sticks linux
  - mount usb drive in linux command line
  - lsblk show filesystem type and UUID
  - safely unmount external drive linux umount
  - mount secondary disk partition to /mnt folder
  - why does unmount say command not found linux
  - mount fat32 or exfat usb drive with write permissions for my user
category: file-systems
difficulty: intermediate
platforms: [ unix ]
commands: [ lsblk, mount, umount, mkdir, df ]
relatedTasks: [ how-fix-device-is-busy-when-unmounting, how-check-disk-space-left, how-write-iso-to-usb-safely ]
status: draft
---

## Short answer
Identify the exact partition with `lsblk -f`, mount it to an empty directory with `sudo mount /dev/<partition> /mnt/usb`, and always detach it cleanly with `sudo umount /mnt/usb` before unplugging.

```bash
lsblk -f && sudo mkdir -p /mnt/usb && sudo mount /dev/sdb1 /mnt/usb
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. List all attached block devices, partitions, filesystem types, labels, and current mount points:
   ```bash
   lsblk -f
   ```
   > Displays a tree of drives (such as `sda`, `nvme0n1`, `sdb`) and their partitions (`sdb1`) with `FSTYPE` (`ext4`, `vfat`, `exfat`, `ntfs`), `UUID`, and `MOUNTPOINTS` so you pick the exact unmounted partition.

2. Create a mount point directory and mount the target partition:
   ```bash
   sudo mkdir -p /mnt/usb && sudo mount /dev/sdb1 /mnt/usb
   ```
   > Attaches `/dev/sdb1` to `/mnt/usb` and prints no output on success.

3. Verify the drive is mounted and check its available space:
   ```bash
   df -h /mnt/usb
   ```
   > Prints `/dev/sdb1`, total capacity, used/available space, and mount point `/mnt/usb`.

4. Leave `/mnt/usb` and unmount it cleanly so all buffered writes flush to disk before unplugging:
   ```bash
   cd ~ && sudo umount /mnt/usb
   ```
   > Flushes dirty kernel page-cache buffers to the drive and detaches `/dev/sdb1`; wait for the prompt to return with no errors before physically removing the drive.

#### Variations
- Mount a FAT32 (`vfat`) or `exfat` USB stick so your regular user can write to it without `sudo` (since FAT/exFAT do not store Unix owners): `sudo mount -o uid="$(id -u)",gid="$(id -g)" /dev/sdb1 /mnt/usb`
- Mount a drive read-only for safe inspection or data recovery: `sudo mount -o ro /dev/sdb1 /mnt/usb`
- Mount by stable `UUID` (from `lsblk -f`) instead of `/dev/sdb1`, which can change across reboots: `sudo mount UUID="1234-ABCD" /mnt/usb`
- Mount and unmount as a non-root desktop user via `udisks2`: `udisksctl mount -b /dev/sdb1` and `udisksctl unmount -b /dev/sdb1 && udisksctl power-off -b /dev/sdb`

## How it works
Linux attaches filesystems into a single unified directory tree rather than assigning drive letters (`D:`, `E:`). `lsblk` reads kernel block-device topology from `sysfs` and `udev`, `mount` attaches a partition's filesystem onto a directory mount point, and `umount` flushes pending cached writes and cleanly closes the filesystem metadata.

## Common mistakes
- **Linux and macOS:** Mounting the whole raw disk (`/dev/sdb`) instead of its partition (`/dev/sdb1`), which fails with `wrong fs type, bad option, bad superblock`; always check `lsblk -f` to see the exact partition name (`sdb1`, `nvme1n1p1`).
- **Linux and macOS:** Typing `unmount` instead of `umount` (`umount` has no first `n`) or running `sudo umount /mnt/usb` while your shell's working directory is still inside `/mnt/usb`, triggering `target is busy`; run `cd ~` first.
- **Linux and macOS:** Unplugging a USB drive without running `sudo umount` first—**warning:** Linux caches disk writes in RAM, so pulling the drive before `umount` finishes can corrupt files or damage the filesystem. Always run `sudo umount` and wait for it to return cleanly.

## See also
- [lsblk](/command/lsblk)
- [mount](/command/mount)
- [umount](/command/umount)
- [Linux says "target is busy" when I try to unmount a drive—how do I see what is locking it and unmount safely?](/how/how-fix-device-is-busy-when-unmounting)
- [How do I inspect the exact target device and write a bootable ISO image to a USB stick without wiping my main drive?](/how/how-write-iso-to-usb-safely)
