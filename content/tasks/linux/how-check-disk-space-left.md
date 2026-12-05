---
slug: how-check-disk-space-left
question: My disk is full—how do I check how much free space is left on each drive?
alsoAsked:
  - check free disk space linux terminal
  - df -h command explained
  - how much storage is left on my linux server
  - check which partition is 100 percent full
  - no space left on device check disk usage
  - check available inodes on linux drive
  - view mounted filesystems free space
category: file-systems
difficulty: beginner
platforms: [ unix ]
commands: [ df ]
relatedTasks: [ how-find-biggest-folders-eating-disk, how-fix-disk-full-but-du-shows-space, how-list-disks-and-mount-usb-drive, how-find-and-delete-old-logs-safely ]
status: draft
---

## Short answer
Run `df -h` to display total size, used space, available space, and percentage full for every mounted filesystem in human-readable units.

```bash
df -h
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Check human-readable disk usage across all mounted filesystems:
   ```bash
   df -h
   ```
   > Prints columns for `Filesystem`, `Size`, `Used`, `Avail`, `Use%`, and `Mounted on` across every mounted drive and partition.

2. Check free space specifically for the partition holding your current directory (or `/`):
   ```bash
   df -h .
   ```
   > Prints a single row for whichever filesystem contains your working directory.

3. Check inode usage in case the disk reports "No space left on device" despite showing free gigabytes:
   ```bash
   df -ih
   ```
   > Displays `Inodes`, `IUsed`, `IFree`, and `IUse%`; a partition at `100%` `IUse%` cannot create new files even with free disk blocks.

#### Variations
- Include the filesystem type (`ext4`, `xfs`, `tmpfs`) and hide noisy pseudo-filesystems on GNU/Linux: `df -hT -x tmpfs -x devtmpfs -x squashfs`
- Check disk space on macOS without GNU-only `-T` (on macOS/BSD, `-T` filters by filesystem type rather than printing it): `df -h -Y` or `df -lh`
- Print a grand total row across all listed filesystems (GNU/Linux only): `df -h --total`

## How it works
`df` (disk free) queries each mounted filesystem's superblock metadata via the `statvfs` system call to report total blocks, used blocks, available blocks, and inode counts. Because it reads filesystem counters directly rather than scanning directories, it completes instantly.

## Common mistakes
- **Linux and macOS:** Running `df -hT` on macOS expecting a Type column; BSD `df` interprets `-T` as a type filter argument and errors out—use `df -h` (or `df -lh` for local disks only) on macOS.
- **Linux and macOS:** Seeing `Used + Avail` add up to less than `Size` on an `ext4` partition and thinking storage is missing; `ext4` reserves 5% of blocks for `root` by default so system daemons stay functional when user space hits 100%.
- **Linux and macOS:** Seeing `Use%` below 100% while apps still throw `No space left on device`; always check `df -ih` to rule out 100% inode exhaustion from millions of tiny cache or session files.

## See also
- [df](/command/df)
- [My disk is full and I do not know why—how do I find which folders and files are taking up the most space?](/how/how-find-biggest-folders-eating-disk)
- [df says my disk is 100% full, but du shows plenty of free space—how do I find deleted files still held open or exhausted inodes?](/how/how-fix-disk-full-but-du-shows-space)
- [How do I see attached drives and partitions, mount a USB or secondary disk, and unmount it safely?](/how/how-list-disks-and-mount-usb-drive)
