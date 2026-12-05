---
slug: how-find-files-modified-recently
question: Something changed on the server in the last hour—how do I find all files modified recently?
alsoAsked:
  - find files modified in the last 60 minutes linux
  - list files changed today in directory
  - find -mmin vs -mtime explained
  - sort recently modified files newest first linux
  - check what files changed on server in last 24 hours
  - find files edited since a specific timestamp
  - audit recent file changes in /etc or project folder
category: file-systems
difficulty: intermediate
platforms: [ unix ]
commands: [ find, ls, sort ]
relatedTasks: [ how-find-files-by-name, how-find-and-delete-old-logs-safely, how-check-what-file-type-or-metadata ]
status: draft
---

## Short answer
Run `find <dir> -type f -mmin -60` to list every regular file modified within the last 60 minutes, or `-mtime -1` for the last 24 hours.

```bash
find /etc -type f -mmin -60 2>/dev/null
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Find all regular files in a directory modified within the last 60 minutes:
   ```bash
   find . -type f -mmin -60
   ```
   > Prints every file path under `.` whose contents were written within the past hour.

2. Display the recently modified files sorted newest-first with timestamps (portable across Linux and macOS):
   ```bash
   find . -type f -mmin -60 -exec ls -lt {} +
   ```
   > Lists matching files with permissions, sizes, and modification times ordered from most recent to oldest.

3. Check for changes across `/etc` or `/var/www` in the last 24 hours without crossing into other filesystems:
   ```bash
   sudo find /etc -xdev -type f -mtime -1 -exec ls -lt {} +
   ```
   > Lists system config files modified within the last 24 hours while skipping other mount points.

#### Variations
- Find files modified within a specific date/time range (modern GNU/Linux and macOS BSD `find`): `find . -type f -newermt "2026-11-30 09:00:00" ! -newermt "2026-11-30 12:00:00"`
- Sort large result sets strictly newest-first on GNU/Linux without `ls` argument-chunking limits: `find . -type f -mmin -60 -printf '%T@ %Tc %p\n' | sort -nr | head -n 20`
- Find files whose *metadata* (permissions or ownership, not just content) changed in the last hour: `find /etc -type f -cmin -60 2>/dev/null`
- Skip `.git` and `node_modules` while auditing a codebase: `find . \( -name .git -o -name node_modules \) -prune -o -type f -mmin -60 -print`

## How it works
`find` compares each file's modification timestamp (`mtime`) against the current clock. `-mmin -N` matches files modified fewer than `N` minutes ago, while `-mtime -N` matches files modified fewer than `N` full 24-hour periods ago.

## Common mistakes
- **Linux and macOS:** Dropping the minus sign (`find . -mmin 60` instead of `-mmin -60`), which matches only files modified *between 59 and 60 minutes ago* instead of *within the last 60 minutes*.
- **Linux and macOS:** Expecting `-mtime -1` to mean "since midnight today"; `-mtime -1` means within the last 24 hours from the current second—use `-newermt "today 00:00"` (or `-daystart -mtime 0` on GNU/Linux) for files changed since midnight.
- **Linux and macOS:** Relying on `-printf` on macOS; `-printf` is a GNU `find` extension not supported by macOS BSD `find`, so use `-exec ls -lt {} +` or `stat` for cross-OS scripts.

## See also
- [find](/command/find)
- [How do I search for a file by name or file extension?](/how/how-find-files-by-name)
- [How do I find and preview log files older than 30 days before deleting them to free up space?](/how/how-find-and-delete-old-logs-safely)
- [A file has no extension or looks corrupted—how do I check its real file type, size, and exact timestamps?](/how/how-check-what-file-type-or-metadata)
