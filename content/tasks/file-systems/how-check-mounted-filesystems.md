---
slug: how-check-mounted-filesystems
question: How do I see all mounted filesystems, mount points, and filesystem types on my machine?
alsoAsked:
  - list all mounted drives and partitions in linux
  - mount command explained with examples
  - check what filesystem type is mounted at /var or /mnt
  - see mount options ro rw noexec on mounted partition
  - mount vs mount vs df -T linux
  - view real block device mounts without virtual tmpfs clutter
  - check if network share NFS or CIFS is currently mounted
category: file-systems
difficulty: beginner
platforms: [ unix ]
commands: [ mount, mount, df ]
relatedTasks: [ how-check-free-disk-space-and-inodes, how-list-block-devices-and-partitions, how-mount-partition-or-usb-drive, how-configure-persistent-mount-in-fstab ]
status: draft
---

## Short answer
Run `mount --real` on Linux (or `mount` on macOS) to display a clean tree of physical and network filesystems with their source devices, mount points, filesystem types (`ext4`, `xfs`, `vfat`), and active mount options.

```bash
mount --real
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Display a tree view of real mounted filesystems without virtual kernel pseudo-filesystems (`/proc`, `/sys`, `cgroup2`):
   ```bash
   mount --real
   ```
   > Prints `TARGET`, `SOURCE`, `FSTYPE`, and `OPTIONS` for every real disk and network mount on Linux.

2. Check the exact mount source, filesystem type, and options for one specific path or mount point:
   ```bash
   mount -T /var/log
   ```
   > Identifies whichever mounted filesystem backs `/var/log`, even when `/var/log` is a subdirectory rather than a top-level mount point.

3. Filter mounts by filesystem type (such as `ext4`, `xfs`, `vfat`, or `nfs`):
   ```bash
   mount -t ext4,xfs,vfat
   ```
   > Lists only mounts matching those filesystem types.

#### Variations
- Display a flat table instead of a tree on Linux: `mount -l --real`
- Inspect mounts with filesystem types on both Linux and macOS: `df -hT` on Linux (`mount` on macOS, where `mount` is not installed)
- Verify whether any mount has switched read-only (`ro`) after a disk error: `mount -O ro --real`
- Output JSON for scripting on Linux: `mount --json --real`

## How it works
`mount` (part of `util-linux`) reads `/proc/self/mountinfo` from the Linux kernel and formats the active mount hierarchy into a readable tree or table. Unlike legacy `mount` output, `mount` separates columns cleanly and resolves which mount point owns any arbitrary subdirectory via `-T`.

## Common mistakes
- **Linux and macOS:** Running plain `mount` without filters on a modern Linux server and getting buried in dozens of `cgroup`, `nsfs`, `proc`, and `tmpfs` lines; use `mount --real` or `mount -t ext4,xfs,btrfs,vfat` to stay focused on storage devices.
- **Linux and macOS:** Checking `/etc/fstab` assuming it reflects what is *currently* mounted; `/etc/fstab` only lists *configured* boot mounts—always check `mount` or `mount` for the live kernel mount state.
- **Linux and macOS:** Running `mount` on macOS and getting `command not found`; `mount` is Linux-specific, so run `mount` or `df -lh` on macOS.

## See also
- [mount](/command/mount)
- [mount](/command/mount)
- [df](/command/df)
- [How do I check available disk blocks and free inodes on every mounted filesystem?](/how/how-check-free-disk-space-and-inodes)
- [How do I list all physical drives, partitions, sizes, and mount points cleanly?](/how/how-list-block-devices-and-partitions)
- [How do I mount a disk partition or USB drive onto a directory safely?](/how/how-mount-partition-or-usb-drive)
