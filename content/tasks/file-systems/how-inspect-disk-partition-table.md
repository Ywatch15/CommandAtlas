---
slug: how-inspect-disk-partition-table
question: How do I inspect GPT/MBR partition layouts, sector sizes, and disk alignment on a drive?
alsoAsked:
  - check gpt or mbr partition table in linux
  - view disk sector size and partition layout
  - fdisk -l inspect partitions
  - check partition alignment and start sector
  - list partition table type linux
category: file-systems
difficulty: advanced
platforms: [ unix ]
commands: [ lsblk ]
relatedTasks: [ how-check-disk-io-bottlenecks, how-create-filesystem-on-partition, how-check-btrfs-or-lvm-layout ]
status: draft
---

## Short answer
Inspect the partition table type, sector sizes, and start/end sectors with `sudo fdisk -l /dev/sdX`, and view block device topology with `lsblk -t`.

```bash
sudo fdisk -l /dev/sdX && lsblk -t
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Display partition table type (`gpt` or `dos`/MBR), sector sizes, and partition start/end sectors.

```bash
sudo fdisk -l /dev/sdX
```
> Prints the disk label type (`gpt` or `dos`), logical and physical sector sizes (for example `512 bytes / 4096 bytes`), start/end sectors, and partition types.

2. Check block device topology, alignment offset, and I/O sizes with `lsblk -t`.

```bash
lsblk -t
```
> Shows `ALIGNMENT`, `MIN-IO`, `OPT-IO`, `PHY-SEC`, and `LOG-SEC` values across disks and partitions.

3. Check partition alignment details inside `fdisk` if needed.

```bash
sudo fdisk /dev/sdX
```
> Opens the interactive `fdisk` prompt; type `p` to print the partition table or `i` (on GPT) to inspect partition details, and type `q` to quit without saving changes.

#### Variations
- List partition layout across all detected block devices at once: `sudo fdisk -l`.
- Show partition UUIDs and filesystems alongside block names: `lsblk -o NAME,FSTYPE,PARTUUID,UUID,SIZE,MOUNTPOINT`.
- On GPT disks, `parted -l` is another common utility for viewing partition table labels and boundaries.

## How it works
`fdisk` reads the protective MBR / GPT headers or legacy MBR partition table from the block device and reports partition boundaries in sectors along with logical/physical sector sizes. `lsblk -t` queries sysfs/block topology attributes to report alignment offsets and optimal I/O sizes.

## Common mistakes
- **Linux and macOS:** **Warning:** Inside interactive `sudo fdisk /dev/sdX`, typing `w` writes partition table changes to disk—always use `q` to quit without writing when only inspecting.
- **Linux and macOS:** Confusing logical sector size (often `512` bytes) with physical sector size (`4096` bytes / 4K Advanced Format) when calculating alignment.
- **Linux and macOS:** Targeting a partition (`/dev/sda1`) instead of the parent disk (`/dev/sda`) when checking the disk's overall partition table.

## See also
- [command](/command/lsblk)
- [task](/how/how-check-disk-io-bottlenecks)
- [task](/how/how-create-filesystem-on-partition)
