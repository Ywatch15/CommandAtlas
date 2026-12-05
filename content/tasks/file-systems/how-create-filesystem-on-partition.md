---
slug: how-create-filesystem-on-partition
question: How do I format a new partition with ext4 or exfat after verifying the target device?
alsoAsked:
  - format partition as ext4 or exfat in linux
  - mkfs.ext4 and mkfs.exfat on partition
  - create filesystem on new disk partition
  - format usb or partition with exfat
  - mkfs new partition safely
category: file-systems
difficulty: advanced
platforms: [ unix ]
commands: [ mkfs, lsblk, blkid ]
relatedTasks: [ how-set-filesystem-label-and-uuid, how-configure-persistent-mount-in-fstab, how-check-and-repair-ext4-filesystem ]
status: draft
---

## Short answer
Inspect `lsblk` to confirm the exact partition and ensure it is unmounted, then format it with `sudo mkfs.ext4 /dev/sdXN` or `sudo mkfs.exfat /dev/sdXN` and verify with `blkid`.

```bash
lsblk -f && sudo mkfs.ext4 /dev/sdXN && sudo blkid /dev/sdXN
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. List all block devices and partitions to confirm the target partition name and size.

```bash
lsblk -o NAME,SIZE,FSTYPE,MOUNTPOINT,MODEL
```
> Shows device hierarchy, sizes, existing filesystems, and mount points so you can verify you have selected the intended partition rather than another disk.

2. Format the unmounted partition as `ext4` or `exfat`.

```bash
sudo mkfs.ext4 /dev/sdXN
```
> Initializes an `ext4` filesystem on `/dev/sdXN`, writes block groups and superblocks, and prints filesystem summary details upon completion.

3. Verify the new filesystem type and UUID.

```bash
sudo blkid /dev/sdXN
```
> Outputs the partition's new `UUID` and `TYPE="ext4"` (or `TYPE="exfat"`).

#### Variations
- Format as `exfat` for cross-platform external drives (when `mkfs.exfat` / exfatprogs is installed): `sudo mkfs.exfat -n "DATA_DRIVE" /dev/sdXN`.
- Assign an `ext4` volume label at creation time: `sudo mkfs.ext4 -L "app_data" /dev/sdXN`.
- Invoke via the `mkfs` wrapper frontend: `sudo mkfs -t ext4 /dev/sdXN`.

## How it works
`mkfs.<fstype>` writes fresh filesystem structures—such as superblocks, allocation bitmaps, and root directory entries—onto the target block device or partition. `lsblk` and `blkid` query the kernel block layer and `libblkid` cache/headers to confirm the resulting filesystem metadata.

## Common mistakes
- **Linux and macOS:** **Warning:** Formatting a partition erases its filesystem metadata and makes existing data inaccessible—double-check `lsblk -o NAME,SIZE,FSTYPE,MOUNTPOINT,MODEL` and unmount any active mount first.
- **Linux and macOS:** Passing a whole disk (`/dev/sda`) instead of a partition (`/dev/sda1`) when you intended to format only a single partition.
- **Linux and macOS:** Running `mkfs.exfat` on a system where `exfatprogs` (`mkfs.exfat`) is not installed yet.

## See also
- [command](/command/mkfs)
- [command](/command/lsblk)
- [command](/command/blkid)
- [task](/how/how-set-filesystem-label-and-uuid)
- [task](/how/how-configure-persistent-mount-in-fstab)
