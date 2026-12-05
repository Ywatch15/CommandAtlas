---
slug: how-find-files-by-size-and-type
question: How do I find files larger than a specific size (such as `+500M`) on a single filesystem?
alsoAsked:
  - find files larger than 500MB in linux
  - find -type f -size +500M explained
  - locate big files on one partition without crossing mounts
  - find empty files or files smaller than 10KB linux
  - sort large files found by find by size
  - check exact size of large files found in terminal
  - find -size units c k M G explained
category: file-systems
difficulty: beginner
platforms: [ unix ]
commands: [ find, du ]
relatedTasks: [ how-find-large-folders-and-files, how-run-action-safely-on-found-files, how-check-free-disk-space-and-inodes ]
status: draft
---

## Short answer
Run `find <path> -xdev -type f -size +500M -exec ls -lh {} +` on GNU/Linux to locate regular files over 500 MiB on a single filesystem and list them with human-readable sizes.

```bash
find . -xdev -type f -size +500M -exec ls -lh {} +
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Search a directory (or mount point) without crossing into other filesystems (`-xdev`) for regular files (`-type f`) larger than 500 MiB (`+500M`):
   ```bash
   find . -xdev -type f -size +500M -exec ls -lh {} + 2>/dev/null
   ```
   > Prints each matching file's permissions, link count, owner, group, size, timestamp, and path (on macOS/BSD `find`, use lowercase `-size +500m` and `-exec ls -lh {} +`).

2. Sort the matching large files from biggest to smallest so you spot the heaviest files first:
   ```bash
   find . -xdev -type f -size +500M -exec ls -lh {} + 2>/dev/null | sort -k5 -hr
   ```
   > Orders the matched files descending by their human-readable size column.

3. Check actual allocated disk blocks (`du`) on any large file found to see if it is a sparse file using fewer blocks than its apparent size:
   ```bash
   du -sh --apparent-size -h <large-file> 2>/dev/null || du -sh <large-file>
   ```
   > Compares allocated disk space against logical file size.

#### Variations
- Find empty 0-byte regular files in a folder: `find . -xdev -type f -empty -ls`
- Find files strictly larger than 1 GiB across `/var` while hiding permission errors: `sudo find /var -xdev -type f -size +1G -exec ls -lh {} + 2>/dev/null | sort -k5 -hr`
- Find files smaller than 100 KiB on GNU/Linux: `find . -xdev -type f -size -100k -ls`

## How it works
`find` evaluates `-type f` (regular files only, excluding directories, sockets, and device nodes) and `-size +N` against each file's inode size in 512-byte blocks or explicit unit suffixes (`c` for bytes, `k` for 1024-byte kibibytes on GNU `find`, `M` for 1024^2 mebibytes on GNU `find`, `G` for 1024^3 gibibytes on GNU `find`). The `-` prefix means strictly smaller than, `+` means strictly larger than, and no sign means rounded up to that unit.

## Common mistakes
- **Linux and macOS:** Using uppercase `+500M` on macOS/BSD `find`; BSD `find` expects lowercase `M` (`+500m`) for megabytes (`1024 * 1024` bytes) and `G` (`+1g`) for gigabytes.
- **Linux and macOS:** Omitting `-xdev` when scanning `/` or `/var`, causing `find` to report files sitting on other mounted drives or virtual filesystems instead of isolating the target filesystem.
- **Linux and macOS:** Piping `find` results directly into `rm` without checking paths—**warning:** deleting unfamiliar large files can break databases, logs, or virtual machine images. Always inspect `ls -lh` output first before removing anything.

## See also
- [find](/command/find)
- [du](/command/du)
- [How do I find which directories and files are consuming the most disk space?](/how/how-find-large-folders-and-files)
- [How do I pass filenames with spaces or special characters from `find` into commands safely?](/how/how-run-action-safely-on-found-files)
