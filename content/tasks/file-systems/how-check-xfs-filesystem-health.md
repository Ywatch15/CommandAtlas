---
slug: how-check-xfs-filesystem-health
question: How do I check and repair an xfs filesystem safely?
alsoAsked:
  - repair xfs filesystem in linux
  - xfs_repair dry run check
  - fix corrupted xfs partition
  - check xfs filesystem errors
  - unmount and run xfs_repair
category: file-systems
difficulty: advanced
platforms: [ unix ]
commands: [ fsck, umount, blkid ]
relatedTasks: [ how-check-and-repair-ext4-filesystem, how-create-filesystem-on-partition, how-configure-persistent-mount-in-fstab ]
status: draft
---

## Short answer
Identify the XFS device with `blkid`, unmount it with `umount`, run a read-only check with `sudo xfs_repair -n /dev/sdXN`, and run `sudo xfs_repair /dev/sdXN` if repairs are required.

```bash
sudo umount /dev/sdXN && sudo xfs_repair -n /dev/sdXN
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Verify the device path and confirm the filesystem type is `xfs`.

```bash
blkid /dev/sdXN
```
> Prints the device's `UUID`, `TYPE="xfs"`, and partition/filesystem identifiers.

2. Unmount the XFS filesystem cleanly.

```bash
sudo umount /dev/sdXN
```
> Unmounts the target device and exits with status `0` once no active handles remain.

3. Perform a dry-run check (`-n`) before modifying the filesystem.

```bash
sudo xfs_repair -n /dev/sdXN
```
> Scans the XFS filesystem and logs any corruption or required fixes without modifying disk metadata; if clean or ready, run `sudo xfs_repair /dev/sdXN`.

#### Variations
- Mount and unmount once after `xfs_repair` completes so XFS replays/cleans any remaining log state cleanly.
- Use `lsblk -f` alongside `blkid` to inspect mount points and partition hierarchy before unmounting.
- Avoid using `-L` (zero log) unless you understand that discarding an unrecovered journal log can lose recent metadata updates.

## How it works
`xfs_repair` scans XFS allocation groups, inodes, extent trees, and directory structures to rebuild damaged metadata and relink unreferenced inodes into `lost+found`. A `-n` run leaves the filesystem untouched so you can gauge the scope of damage before committing changes.

## Common mistakes
- **Linux and macOS:** **Warning:** Never run `xfs_repair` (with or without `-n` for active writes) on a mounted read-write XFS filesystem—it can corrupt live data; unmount first.
- **Linux and macOS:** Running `xfs_repair` on a non-XFS filesystem (`ext4`, `exfat`, `vfat`) will fail or misinterpret structures; verify `TYPE="xfs"` with `blkid` first.
- **Linux and macOS:** Leaving the filesystem unmounted after repair and forgetting to remount or update `/etc/fstab` if mount paths changed.

## See also
- [command](/command/xfs_repair)
- [command](/command/umount)
- [command](/command/blkid)
- [task](/how/how-check-and-repair-ext4-filesystem)
- [task](/how/how-configure-persistent-mount-in-fstab)
