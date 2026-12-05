---
slug: how-find-files-by-age-mtime-ctime
question: How do I find files created, modified, or metadata-changed within the last hour or older than N days?
alsoAsked:
  - find files older than 30 days or modified in last hour
  - find -mtime vs -mmin vs -ctime linux
  - list files changed in last 24 hours in directory
  - why does find -mtime +30 match 31 day old files
  - check file mtime and ctime with ls linux
  - find files modified today in bash
  - locate stale files not modified in 90 days
category: file-systems
difficulty: intermediate
platforms: [ unix ]
commands: [ find, ls ]
relatedTasks: [ how-inspect-inode-and-file-metadata, how-find-large-folders-and-files, how-run-action-safely-on-found-files ]
status: draft
---

## Short answer
Use `-mmin -60` for files modified in the last 60 minutes, `-mtime +30` for files last modified more than 30 days ago, and `-ctime` when tracking inode metadata changes (permissions, ownership, or link count).

```bash
find . -xdev -type f -mmin -60 -ls
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Find regular files whose contents were modified within the last 60 minutes:
   ```bash
   find . -xdev -type f -mmin -60 -ls
   ```
   > Lists all files with `mtime` less than 60 minutes ago along with timestamps and sizes.

2. Find regular files last modified more than 30 full days ago (preview before taking action):
   ```bash
   find /var/log/myapp -xdev -type f -mtime +30 -ls
   ```
   > Lists files older than 30 x 24-hour periods without modifying or deleting anything.

3. Check both content modification (`mtime`) and inode metadata change (`ctime`) on a specific file with `ls`:
   ```bash
   ls <file>
   ```
   > Shows `Modify` (`mtime`) and `Change` (`ctime`) side by side so you can tell whether file contents or permissions/ownership changed (use `ls -x <file>` on macOS).

#### Variations
- Find files modified after a specific date/time (modern GNU/Linux and macOS/BSD `find`): `find . -xdev -type f -newermt "2026-11-30 00:00:00" -ls`
- Find files whose permissions, owner, or links changed (`ctime`) within the last 24 hours: `find /etc -xdev -type f -ctime -1 -ls 2>/dev/null`
- Find files older than 90 days that have not been modified or touched recently: `find ./archive -xdev -type f -mtime +90 -ls`

## How it works
`find` compares each file's inode timestamp against the current time in 24-hour increments (`-mtime`, `-ctime`, `-atime`) or 1-minute increments (`-mmin`, `-cmin`, `-amin`). With `-mtime +N`, `find` rounds elapsed 24-hour periods down to an integer (`floor(age_hours / 24)`), so `+30` matches files at least `31 * 24` hours old (`> 30` full days).

## Common mistakes
- **Linux and macOS:** Confusing `-mtime -30` (modified *within* the last 30 days) with `-mtime +30` (modified *more than* 30 days ago)—**warning:** pairing `-mtime -30` with a delete action removes your *recent* files instead of old ones. Always run a read-only `-ls` check first.
- **Linux and macOS:** Omitting the sign (`-mmin 60`), which matches only files in the narrow 59–60 minute window rather than everything in the last hour (`-mmin -60`).
- **Linux and macOS:** Assuming `ctime` means "creation time"; `ctime` records the last *inode change* (such as `chmod` or `chown`), whereas birth/creation time (`btime`/`crtime`) is shown in `ls` where supported by the filesystem.

## See also
- [find](/command/find)
- [ls](/command/ls)
- [How do I inspect a file's inode number, exact byte size, link count, and access/modify/change timestamps?](/how/how-inspect-inode-and-file-metadata)
- [How do I find which directories and files are consuming the most disk space?](/how/how-find-large-folders-and-files)
