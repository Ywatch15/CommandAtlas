---
slug: how-list-block-devices-and-partitions
question: How do I list all physical drives, partitions, sizes, and mount points cleanly?
alsoAsked:
  - list all hard drives SSDs and USB devices in linux
  - lsblk command custom columns explained
  - check whether drive is NVMe SATA or USB in linux
  - see disk model serial number and partition sizes lsblk
  - list block devices without loop snap clutter
  - inspect drives on macos diskutil vs linux lsblk
  - check if disk is SSD or HDD rotational lsblk
category: file-systems
difficulty: beginner
platforms: [ unix ]
commands: [ lsblk ]
relatedTasks: [ how-check-filesystem-type-of-device, how-mount-partition-or-usb-drive, how-inspect-disk-partition-table, how-write-iso-to-usb-safely ]
status: draft
---

## Short answer
Run `lsblk -o NAME,SIZE,TYPE,FSTYPE,TRAN,MODEL,MOUNTPOINTS` (adding `-e 7` to hide snap `loop` devices) to view a clean tree of physical drives, partitions, transport buses, models, and mount points.

```bash
lsblk -e 7 -o NAME,SIZE,TYPE,FSTYPE,TRAN,MODEL,MOUNTPOINTS
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. List physical disks and partitions while excluding major device `7` (`loop` devices used by snaps):
   ```bash
   lsblk -e 7 -o NAME,SIZE,TYPE,FSTYPE,TRAN,MODEL,MOUNTPOINTS
   ```
   > Prints a hierarchical tree showing each disk (`nvme0n1`, `sda`, `sdb`), its child partitions (`nvme0n1p1`, `sdb1`), capacity, filesystem type, bus transport (`nvme`, `sata`, `usb`), hardware model, and active mount points.

2. Check whether each drive is flash/SSD (`ROTA=0`) or spinning hard disk (`ROTA=1`):
   ```bash
   lsblk -d -e 7 -o NAME,SIZE,ROTA,TRAN,MODEL
   ```
   > Lists whole disks only (`-d`) with `0` for SSD/NVMe and `1` for mechanical HDDs.

3. Print full `/dev/...` device paths as a flat list when copying paths into commands:
   ```bash
   lsblk -p -e 7 -o NAME,SIZE,TYPE,FSTYPE,MOUNTPOINTS
   ```
   > Outputs full paths such as `/dev/nvme0n1p2` and `/dev/sdb1` instead of indented tree names.

#### Variations
- List all available `lsblk` column names you can pass to `-o`: `lsblk --help`
- Display exact byte sizes instead of rounded human-readable units: `lsblk -b -e 7 -o NAME,SIZE,TYPE,MOUNTPOINTS`
- List drives and partitions on macOS (macOS does not have Linux `lsblk`): `diskutil list`

## How it works
`lsblk` reads block-device topology directly from Linux `sysfs` (`/sys/block` and `/sys/dev/block`) plus `udev` metadata—so it works as an unprivileged user without needing `sudo` or spinning up sleeping drives.

## Common mistakes
- **Linux and macOS:** Running plain `lsblk` on Ubuntu systems with many Snap packages installed and drowning in `loop0` through `loop30` rows; pass `-e 7` (exclude loop major number `7`) to keep output focused on real storage devices.
- **Linux and macOS:** Assuming `/dev/sda` and `/dev/sdb` always stay assigned to the same physical drives across reboots; Linux enumerates SATA/USB disks in discovery order, so always check `MODEL`/`TRAN` (or `/dev/disk/by-id/` and `UUID`) before formatting or mounting.
- **Linux and macOS:** Running `lsblk` on macOS and getting `command not found`; use `diskutil list` on macOS.

## See also
- [lsblk](/command/lsblk)
- [How do I check the filesystem type (`ext4`, `xfs`, `btrfs`, `vfat`, `exfat`) and UUID of a partition?](/how/how-check-filesystem-type-of-device)
- [How do I mount a disk partition or USB drive onto a directory safely?](/how/how-mount-partition-or-usb-drive)
- [How do I inspect GPT/MBR partition layouts, sector sizes, and disk alignment on a drive?](/how/how-inspect-disk-partition-table)
