---
slug: how-check-and-repair-ext4-filesystem
question: How do I check and repair an unmounted ext4 filesystem safely with fsck?
alsoAsked:
  - run fsck on ext4 partition
  - repair corrupted ext4 filesystem
  - check ext4 disk errors safely
  - unmount and fsck ext4
  - fix ext4 filesystem inconsistency
category: file-systems
difficulty: advanced
platforms: [ unix ]
commands: [ fsck, umount, lsblk ]
relatedTasks: [ how-check-xfs-filesystem-health, how-create-filesystem-on-partition, how-configure-persistent-mount-in-fstab ]
status: draft
---

## Short answer
Confirm the target partition with `lsblk`, unmount it with `umount`, and run `sudo fsck -n /dev/sdXN` first for a read-only check before repairing with `sudo fsck -y /dev/sdXN`.

```bash
sudo umount /dev/sdXN && sudo fsck -n /dev/sdXN
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Identify the exact block device and mount point for the ext4 partition.

```bash
lsblk -f
```
> Displays block devices, filesystem types (`ext4`), UUIDs, and current `MOUNTPOINTS` so you target the right partition.

2. Unmount the filesystem cleanly before running repairs.

```bash
sudo umount /dev/sdXN
```
> Detaches the filesystem from its mount point and exits with status `0` once no processes hold open files on it.

3. Run a non-interactive read-only check first, then repair if needed.

```bash
sudo fsck -n /dev/sdXN
```
> Checks filesystem structures without writing changes (`-n`) and reports any errors or clean status; run `sudo fsck -y /dev/sdXN` only after reviewing the report.

#### Variations
- Force a full check even if the filesystem is marked clean: `sudo fsck -f -n /dev/sdXN`.
- Specify `ext4` explicitly when needed: `sudo fsck -t ext4 -n /dev/sdXN`.
- Use `findmnt /dev/sdXN` to verify whether a partition is still mounted before unmounting.

## How it works
`fsck` invokes `e2fsck` for `ext4` filesystems to verify superblocks, group descriptors, inode tables, directory entries, and block bitmaps. Running against an unmounted filesystem prevents concurrent kernel writes from corrupting metadata during inspection and repair.

## Common mistakes
- **Linux and macOS:** **Warning:** Running `fsck` with repair flags on a mounted read-write filesystem can cause severe filesystem corruption or data loss; always unmount first or run `-n` for read-only inspection.
- **Linux and macOS:** Targeting the wrong device node (such as `/dev/sda` instead of `/dev/sda1`) can write to the wrong structure; verify with `lsblk -f` first.
- **Linux and macOS:** Ignoring `umount: target is busy` by forcing unmounts while active processes are writing; stop services using the mount point first.

## See also
- [command](/command/fsck)
- [command](/command/umount)
- [command](/command/lsblk)
- [task](/how/how-check-xfs-filesystem-health)
- [task](/how/how-create-filesystem-on-partition)
