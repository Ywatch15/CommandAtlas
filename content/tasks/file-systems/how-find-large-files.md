---
slug: how-find-large-files
question: "How do I find large files on Linux?"
alsoAsked:
  - "find big files"
  - "find biggest files in a directory"
  - "which files are taking up disk space"
  - "locate files larger than 100MB"
  - "check huge files on server"
  - "what is filling up my hard drive"
  - "list largest files recursively"
category: file-systems
difficulty: beginner
platforms: [ unix ]
commands: [ find, du, ls ]
relatedTasks: [ how-see-disk-space ]
status: draft
---

## Short answer
Use `find` with `-size` to list files above a size threshold, or `du` sorted with `sort` to rank the largest files and folders.

```bash
find /var -type f -size +100M -exec ls -lh {} +
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Pick the root path you want to inspect (for example `.` for the current directory or `/var` for system logs).
2. Run `find <path> -type f -size +100M -exec ls -lh {} +` to list regular files larger than 100 MB in human-readable units.
3. If you are unsure where space went first, summarize directory sizes with `du -sh /* 2>/dev/null | sort -hr | head -n 10`.

#### Variations
Sort the top 20 largest items inside the current tree using `du`:

```bash
du -ah . | sort -hr | head -n 20
```

Restrict `find` to the current filesystem so network mounts are skipped:

```bash
find / -xdev -type f -size +500M
```

## How it works
`find` walks the directory tree and filters entries matching `-type f` (files only, skipping directories) and `-size +100M` (strictly greater than 100 mebibytes). Passing matching paths via `{}+` batches arguments into `ls -lh`, printing sizes cleanly without spawning one process per file.

## Common mistakes
- **Linux and macOS:** Using `100m` (lowercase `m` fails on GNU `find`) instead of `100M` for megabytes or `1G` for gigabytes.
- **Linux and macOS:** Running `find /` without `2>/dev/null` or `sudo`, flooding output with permission-denied errors on `/proc`.
- **Linux and macOS:** Deleting an open log file while a daemon still holds a file descriptor — disk space is not freed until the process reloads or exits.

## See also
- Use `df` first to see which mounted partition is actually full before scanning the whole tree.
