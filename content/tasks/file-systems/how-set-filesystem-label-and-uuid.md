---
slug: how-set-filesystem-label-and-uuid
question: How do I inspect or assign a filesystem label on ext4 or vfat/exfat drives?
alsoAsked:
  - set filesystem label on ext4 or fat drive
  - check disk label and uuid in linux
  - change partition label with e2label
  - label exfat or vfat usb drive
  - view uuid and label of partition
category: file-systems
difficulty: intermediate
platforms: [ unix ]
commands: [ blkid ]
relatedTasks: [ how-create-filesystem-on-partition, how-configure-persistent-mount-in-fstab ]
status: draft
---

## Short answer
Inspect labels and UUIDs with `sudo blkid /dev/sdXN`, and set an `ext4` label with `sudo e2label /dev/sdXN <label>`.

```bash
sudo blkid /dev/sdXN && sudo e2label /dev/sdXN my-ext4-label
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Inspect the current label, UUID, and filesystem type of the target partition.

```bash
sudo blkid /dev/sdXN
```
> Prints `UUID`, `TYPE`, and any existing `LABEL` for `/dev/sdXN`.

2. Set or update the label on an `ext4` (or `ext2`/`ext3`) filesystem.

```bash
sudo e2label /dev/sdXN backup-disk
```
> Writes `backup-disk` into the `ext4` superblock label field and exits with status `0`.

3. Verify the updated label with `blkid`.

```bash
sudo blkid /dev/sdXN
```
> Displays `LABEL="backup-disk"` alongside the partition's `UUID` and `TYPE`.

#### Variations
- For `vfat` (FAT32) or `exfat` filesystems, use `fatlabel` (from `dosfstools`) or `exfatlabel` (from `exfatprogs`) when available—for example `sudo exfatlabel /dev/sdXN MEDIA_STICK`.
- Inspect all block devices and labels together with `lsblk -o NAME,FSTYPE,LABEL,UUID,MOUNTPOINT`.
- Keep `ext4` labels concise (typically up to 16 characters) so tools and `/dev/disk/by-label/` links handle them reliably.

## How it works
Filesystems store volume labels and UUIDs inside on-disk metadata headers (such as the `ext4` superblock or FAT/exFAT boot sector). `e2label` updates the `ext2`/`ext3`/`ext4` superblock label directly, while `blkid` reads and reports probes from device headers.

## Common mistakes
- **Linux and macOS:** **Warning:** Changing labels or UUIDs while a drive is actively mounted by `/dev/disk/by-label/...` or `/dev/disk/by-uuid/...` can break active mount references or `/etc/fstab` entries; update `/etc/fstab` and unmount first when modifying identifiers.
- **Linux and macOS:** Using `e2label` on `exfat` or `vfat` partitions instead of a FAT/exFAT label utility.
- **Linux and macOS:** Including spaces or slashes in labels without quoting or avoiding problematic characters in scripts and mount paths.

## See also
- [command](/command/e2label)
- [command](/command/blkid)
- [task](/how/how-create-filesystem-on-partition)
- [task](/how/how-configure-persistent-mount-in-fstab)
