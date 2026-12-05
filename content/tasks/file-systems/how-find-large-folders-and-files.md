---
slug: how-find-large-folders-and-files
question: How do I find which directories and files are consuming the most disk space?
alsoAsked:
  - find biggest directories and files eating disk space
  - du -xh -d 1 sort human readable sizes
  - locate files larger than 500MB on one filesystem
  - check disk usage of current folder without crossing mounts
  - difference between apparent size and actual disk blocks du
  - rank top 15 largest folders in /var or /home
  - find large files on macos and linux terminal
category: file-systems
difficulty: beginner
platforms: [ unix ]
commands: [ du, sort, find ]
relatedTasks: [ how-check-free-disk-space-and-inodes, how-find-files-by-size-and-type, how-reclaim-space-from-deleted-open-files ]
status: draft
---

## Short answer
Run `du -xh -d 1 <dir> | sort -hr | head -n 15` to rank the 15 largest immediate subdirectories on the same filesystem without crossing into other mounts.

```bash
du -xh -d 1 . | sort -hr | head -n 15
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Rank the immediate subdirectories inside a target path (staying on one filesystem with `-x`):
   ```bash
   sudo du -xh -d 1 /var 2>/dev/null | sort -hr | head -n 15
   ```
   > Sums allocated disk blocks one level deep inside `/var` (`-d 1` works on both Linux and macOS) and prints the 15 largest folders descending (`G`, `M`, `K`).

2. Drill down into the largest subfolder from Step 1 to narrow down the exact directory:
   ```bash
   sudo du -xh -d 1 /var/log 2>/dev/null | sort -hr | head -n 15
   ```
   > Lists the largest directories inside `/var/log`.

3. Find individual files larger than 500 MB on that same filesystem (`-xdev`):
   ```bash
   sudo find /var -xdev -type f -size +500M -exec ls -lh {} + 2>/dev/null | sort -k5 -hr | head -n 15
   ```
   > Prints the 15 largest single files over 500 MB along with their exact human-readable sizes, owners, and timestamps.

#### Variations
- Measure total size of one directory (including hidden dotfiles inside it): `du -sh ./project`
- Rank both hidden dotfiles/folders and visible items in the current directory: `du -sh .[!.]* * 2>/dev/null | sort -hr | head -n 20`
- Check logical *apparent* byte size instead of allocated disk blocks on GNU/Linux (useful for spotting sparse VM disk images): `du -sh --apparent-size vm-disk.img`

## How it works
`du` traverses directory trees and sums the filesystem blocks allocated to each file (`st_blocks * 512` bytes), which accurately reflects sparse files and block-size overhead. Passing `-x` (`--one-file-system`) prevents `du` from crossing into virtual filesystems (`/proc`, `/sys`) or separately mounted drives.

## Common mistakes
- **Linux and macOS:** Running `du -h -d 1 /` without `-x`, which scans `/proc`, `/sys`, and mounted USB/network drives and inflates root directory totals.
- **Linux and macOS:** Piping `du -h` into `sort -nr` instead of `sort -hr`; `-n` ignores `K`/`M`/`G` suffixes and sorts `900K` above `20G`.
- **Linux and macOS:** Expecting `du` totals to match `df -h` when a running daemon still holds a deleted large file open; run `sudo lsof -nP +L1` if `df` shows far more used space than `du`.

## See also
- [du](/command/du)
- [sort](/command/sort)
- [find](/command/find)
- [How do I check available disk blocks and free inodes on every mounted filesystem?](/how/how-check-free-disk-space-and-inodes)
- [How do I find files larger than a specific size (such as `+500M`) on a single filesystem?](/how/how-find-files-by-size-and-type)
- [df shows full disk space even after deleting big files—how do I find open unlinked files and free the space?](/how/how-reclaim-space-from-deleted-open-files)
