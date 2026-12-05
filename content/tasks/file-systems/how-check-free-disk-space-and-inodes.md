---
slug: how-check-free-disk-space-and-inodes
question: How do I check available disk blocks and free inodes on every mounted filesystem?
alsoAsked:
  - check free disk space and inodes in linux
  - df -h and df -ih explained
  - no space left on device even though df -h shows free GB
  - check filesystem type and disk usage together df -hT
  - see available storage on specific directory or partition
  - why does df Used plus Avail not equal Size
  - check inode usage percentage on ext4 partition
category: file-systems
difficulty: beginner
platforms: [ unix ]
commands: [ df ]
relatedTasks: [ how-check-mounted-filesystems, how-find-large-folders-and-files, how-reclaim-space-from-deleted-open-files, how-inspect-inode-and-file-metadata ]
status: draft
---

## Short answer
Run `df -hT` to inspect human-readable block space and filesystem types, and `df -ih` to verify that free inodes have not hit 100% exhaustion.

```bash
df -hT && df -ih
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Check total, used, and available disk space along with filesystem type on Linux:
   ```bash
   df -hT -x tmpfs -x devtmpfs -x squashfs
   ```
   > Prints `Filesystem`, `Type`, `Size`, `Used`, `Avail`, `Use%`, and `Mounted on` for real storage partitions while hiding virtual memory and snap mounts (on macOS, run `df -lh` because BSD `df` uses `-T` differently).

2. Check free space and inodes specifically for the filesystem holding your current directory:
   ```bash
   df -h . && df -ih .
   ```
   > Outputs a single row each for block space and inode usage on whichever filesystem contains `.`.

3. Inspect inode utilization across all filesystems when `No space left on device` occurs despite free gigabytes:
   ```bash
   df -ih
   ```
   > Displays `Inodes`, `IUsed`, `IFree`, and `IUse%`; a filesystem at `100%` `IUse%` cannot allocate new files or directories until small files are cleaned up.

#### Variations
- Display sizes in powers of 1000 (`GB`/`MB`) instead of powers of 1024 (`Gi`/`Mi`): `df -HT` on Linux (`df -H` on macOS)
- Print a combined grand-total summary row at the bottom (GNU/Linux `df` only): `df -h --total -x tmpfs -x devtmpfs`
- Output specific columns only on GNU/Linux: `df -h --output=source,fstype,size,used,avail,pcent,ipcent,target`

## How it works
`df` issues a `statvfs` system call against each mounted filesystem's superblock to read total blocks, free blocks, blocks available to non-root users, and inode counters. Because it queries superblock totals directly rather than walking directory trees, it returns instantaneously.

## Common mistakes
- **Linux and macOS:** Running `df -hT` on macOS expecting a filesystem Type column; macOS BSD `df` treats `-T` as a filesystem-type filter flag (`-T apfs`) and fails—use `df -lh` on macOS.
- **Linux and macOS:** Seeing `Used + Avail < Size` on `ext4` drives and thinking disk blocks vanished; `ext4` reserves 5% of blocks for `root` by default so system services continue writing when user space hits 100%.
- **Linux and macOS:** Checking only `df -h` and overlooking `df -ih` when millions of tiny session, cache, or queue files consume every inode on an `ext4` partition.

## See also
- [df](/command/df)
- [How do I see all mounted filesystems, mount points, and filesystem types on my machine?](/how/how-check-mounted-filesystems)
- [How do I find which directories and files are consuming the most disk space?](/how/how-find-large-folders-and-files)
- [df shows full disk space even after deleting big files—how do I find open unlinked files and free the space?](/how/how-reclaim-space-from-deleted-open-files)
