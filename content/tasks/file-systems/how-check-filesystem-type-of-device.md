---
slug: how-check-filesystem-type-of-device
question: How do I check the filesystem type (`ext4`, `xfs`, `btrfs`, `vfat`, `exfat`) and UUID of a partition?
alsoAsked:
  - check filesystem type of partition in linux
  - blkid command show UUID and PARTUUID
  - lsblk -f check FSTYPE and label of drive
  - find out if USB drive is formatted as exfat ntfs or ext4
  - get partition UUID for /etc/fstab linux
  - why is blkid returning empty output without sudo
  - check filesystem type of unmounted disk partition
category: file-systems
difficulty: beginner
platforms: [ unix ]
commands: [ blkid, lsblk ]
relatedTasks: [ how-list-block-devices-and-partitions, how-check-mounted-filesystems, how-configure-persistent-mount-in-fstab, how-set-filesystem-label-and-uuid ]
status: draft
---

## Short answer
Run `lsblk -f` for a visual tree of all drives with their `FSTYPE`, `LABEL`, and `UUID`—or run `sudo blkid /dev/<partition>` to probe a specific partition's superblock directly.

```bash
lsblk -f
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Display all disks and partitions alongside their filesystem types, labels, UUIDs, and mount points:
   ```bash
   lsblk -f
   ```
   > Prints `NAME`, `FSTYPE` (`ext4`, `xfs`, `btrfs`, `vfat`, `exfat`, `ntfs`, `swap`), `FSVER`, `LABEL`, `UUID`, `FSAVAIL`, `FSUSE%`, and `MOUNTPOINTS`.

2. Probe a specific partition's superblock directly with `blkid` (essential for newly created or unmounted partitions whose udev cache has not refreshed yet):
   ```bash
   sudo blkid /dev/sdb1
   ```
   > Outputs `/dev/sdb1: LABEL="BACKUP" UUID="8a3f-12c9" BLOCK_SIZE="512" TYPE="exfat" PARTUUID="..."`.

3. Print only the raw `UUID` or `TYPE` string cleanly for scripting or `/etc/fstab`:
   ```bash
   sudo blkid -s UUID -o value /dev/sdb1
   ```
   > Outputs just the bare UUID string (for example, `8a3f-12c9`) with no quotes or field labels.

#### Variations
- List all partitions in clean `KEY="VALUE"` format across every block device: `sudo blkid`
- Filter `blkid` to find every partition formatted with a specific filesystem type (such as `ext4` or `exfat`): `sudo blkid -t TYPE=ext4`
- Output JSON from `lsblk` for structured parsing: `lsblk -f -J`

## How it works
`lsblk -f` reads cached block-device attributes populated by `udev` rules under `/run/udev/data/`. `sudo blkid` uses `libblkid` to read magic signatures directly from the raw block device's superblock, detecting filesystem format, UUID, and label even on unmounted drives.

## Common mistakes
- **Linux and macOS:** Running `blkid` without `sudo` and seeing either stale cached values or empty output on a newly formatted partition; unprivileged `blkid` reads only from cache, whereas `sudo blkid` probes the live device directly.
- **Linux and macOS:** Checking the whole-disk device (`/dev/sdb`) instead of the partition (`/dev/sdb1`) and seeing an empty `FSTYPE`; unless the drive was formatted without a partition table, filesystems live on partitions (`sdb1`, `nvme0n1p2`).
- **Linux and macOS:** Confusing `UUID` (the *filesystem* identifier, which changes if you reformat the partition) with `PARTUUID` (the *GPT partition table* identifier, which stays fixed even after reformatting).

## See also
- [blkid](/command/blkid)
- [lsblk](/command/lsblk)
- [How do I list all physical drives, partitions, sizes, and mount points cleanly?](/how/how-list-block-devices-and-partitions)
- [How do I add a persistent mount entry to `/etc/fstab` by UUID and test it safely without risking a boot hang?](/how/how-configure-persistent-mount-in-fstab)
- [How do I inspect or assign a filesystem label on `ext4` or `vfat`/`exfat` drives?](/how/how-set-filesystem-label-and-uuid)
