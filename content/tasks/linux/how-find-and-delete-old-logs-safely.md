---
slug: how-find-and-delete-old-logs-safely
question: How do I find and preview log files older than 30 days before deleting them to free up space?
alsoAsked:
  - delete log files older than 30 days linux
  - find -mtime +30 preview before delete
  - safely clean up old logs with find -delete
  - free up disk space by removing old log files
  - find old files and remove them linux
  - difference between find -mtime +30 and -30
  - delete old compressed .gz logs safely
category: file-systems
difficulty: intermediate
platforms: [ unix ]
commands: [ find, rm, ls ]
relatedTasks: [ how-delete-files-and-folders-safely, how-find-biggest-folders-eating-disk, how-check-disk-space-left, how-fix-disk-full-but-du-shows-space ]
status: draft
---

## Short answer
Preview every matching file first with `find <log-dir> -type f -name "*.log*" -mtime +30 -ls`, then append `-delete` at the very end once you have verified the list.

```bash
find /var/log/myapp -type f -name "*.log" -mtime +30 -ls
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Preview every matching file with its size and modification timestamp before deleting anything:
   ```bash
   find /var/log/myapp -type f -name "*.log" -mtime +30 -ls
   ```
   > Lists all `.log` files inside `/var/log/myapp` last modified more than 30 full days ago without deleting a single file.

2. Check how many files matched and how much total disk space will be reclaimed:
   ```bash
   find /var/log/myapp -type f -name "*.log" -mtime +30 -print | wc -l
   ```
   > Prints the exact number of files that will be deleted so you catch overly broad paths before proceeding.

3. After verifying every path is safe to remove, replace `-ls` with `-delete` strictly at the end of the command:
   ```bash
   find /var/log/myapp -type f -name "*.log" -mtime +30 -delete
   ```
   > Unlinks only the verified matching files directly via `find` (no filename-escaping issues with spaces) and prints no output on success.

#### Variations
- Print each deleted filename while deleting (works on both Linux and macOS): `find /var/log/myapp -type f -name "*.log" -mtime +30 -print -delete`
- Target both plain `.log` and rotated `.log.gz` files: `find /var/log/myapp -type f \( -name "*.log" -o -name "*.log.gz" \) -mtime +30 -ls`
- Restrict deletion to the top directory only (do not recurse into subdirectories): `find /var/log/myapp -maxdepth 1 -type f -name "*.log" -mtime +30 -ls`
- Compress old logs instead of deleting them: `find /var/log/myapp -type f -name "*.log" -mtime +7 -exec gzip {} +`

## How it works
`find` evaluates tests strictly from left to right. `-type f` restricts matches to regular files, `-name "*.log"` restricts filenames, and `-mtime +30` matches files older than 30 full 24-hour periods (31+ days). Placing `-delete` at the very end runs the unlink syscall only on entries that passed every preceding filter.

## Common mistakes
- **Linux and macOS:** Putting `-delete` *before* `-name` or `-mtime` (writing `find /var/log/myapp -delete -name "*.log" -mtime +30`)—**warning:** `find` evaluates predicates left-to-right, so placing `-delete` first immediately deletes EVERY file in `/var/log/myapp` regardless of name or age! Always run a read-only `-ls` preview first and keep `-delete` as the final argument.
- **Linux and macOS:** Writing `-mtime -30` instead of `-mtime +30`—**warning:** `-30` deletes all your *newest* logs from the last 30 days instead of the oldest ones. Always check the timestamps in `-ls` preview output first.
- **Linux and macOS:** Deleting an actively written log file (`app.log`) while a daemon still holds it open; the filename disappears, but disk space stays consumed until the daemon restarts or reopens logs—prefer `logrotate` for recurring log cleanup.

## See also
- [find](/command/find)
- [rm](/command/rm)
- [How do I delete a file or a non-empty folder without accidentally wiping the wrong thing?](/how/how-delete-files-and-folders-safely)
- [df says my disk is 100% full, but du shows plenty of free space—how do I find deleted files still held open or exhausted inodes?](/how/how-fix-disk-full-but-du-shows-space)
