---
slug: how-check-btrfs-or-lvm-layout
question: How do I inspect logical volumes, volume groups, or subvolumes on a Linux storage stack?
alsoAsked:
  - check lvm logical volumes and volume groups
  - list btrfs subvolumes in linux
  - inspect lvs vgs and lsblk
  - view linux volume stack layout
  - show lvm and btrfs storage structure
category: file-systems
difficulty: advanced
platforms: [ unix ]
commands: [ lsblk, df ]
relatedTasks: [ how-check-disk-io-bottlenecks, how-inspect-disk-partition-table ]
status: draft
---

## Short answer
Inspect LVM volume groups and logical volumes with `sudo vgs` and `sudo lvs -a`, list Btrfs subvolumes with `sudo btrfs subvolume list /mount/point`, and view the full device stack with `lsblk -f`.

```bash
lsblk -f && sudo vgs && sudo lvs -a
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. View the overall block device hierarchy, LVM mapping, and mount points.

```bash
lsblk -f
```
> Displays physical partitions, LVM logical volumes (`lvm2_member` -> `dm-*` mapper devices), filesystems, and mount points.

2. Inspect LVM volume groups (`vgs`) and logical volumes (`lvs`).

```bash
sudo vgs && sudo lvs -a
```
> Lists volume group names, physical/free extents/sizes (`vgs`), and logical volume names, VGs, attributes, and sizes (`lvs -a`).

3. List Btrfs subvolumes on a Btrfs mount point (if using Btrfs).

```bash
sudo btrfs subvolume list /
```
> Prints subvolume IDs, parent IDs, and paths for Btrfs subvolumes under `/` (replace `/` with your Btrfs mount path).

#### Variations
- Show detailed LVM logical volume attributes and paths: `sudo lvs -o +lv_path,lv_size,vg_name`.
- Show the default Btrfs subvolume ID for a mounted filesystem: `sudo btrfs subvolume get-default /mount/point`.
- Check Btrfs filesystem space and device allocation: `sudo btrfs filesystem usage /mount/point`.

## How it works
LVM layers Logical Volumes (LVs) inside Volume Groups (VGs) built from Physical Volumes (PVs), exposing LVs as device-mapper block devices. Btrfs manages subvolumes as separate filesystem trees within a Btrfs filesystem or pool, allowing independent snapshots and mount paths.

## Common mistakes
- **Linux and macOS:** **Warning:** Never run LVM modification or Btrfs subvolume deletion (`btrfs subvolume delete`) commands on active volumes or snapshots without verifying volume names and mount points first—start with read-only inspection commands (`lsblk -f`, `vgs`, `lvs`, `btrfs subvolume list`).
- **Linux and macOS:** Running `btrfs subvolume list` on a non-Btrfs mount point (such as `ext4` or `xfs`), which fails because the path is not a Btrfs filesystem.
- **Linux and macOS:** Running `vgs` or `lvs` without sufficient privileges in locked-down environments where LVM metadata scanning requires root permissions.

## See also
- [command](/command/lsblk)
- [command](/command/df)
- [task](/how/how-inspect-disk-partition-table)
