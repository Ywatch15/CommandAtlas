---
slug: how-find-biggest-folders-eating-disk
question: My disk is full and I do not know why—how do I find which folders and files are taking up the most space?
alsoAsked:
  - find largest directories in linux
  - what is eating up all my disk space linux
  - du sort top 10 biggest folders
  - check size of each folder in current directory
  - find huge files taking up storage linux
  - du -sh sort human readable sizes
  - locate big log or cache directories on server
category: file-systems
difficulty: beginner
platforms: [ unix ]
commands: [ du, sort, head, find ]
relatedTasks: [ how-check-disk-space-left, how-fix-disk-full-but-du-shows-space, how-find-and-delete-old-logs-safely, how-delete-files-and-folders-safely ]
status: draft
---

## Short answer
Run `du -h -d 1 . | sort -hr | head -n 15` to list the 15 largest subdirectories in your current folder sorted from biggest to smallest.

```bash
du -h -d 1 . | sort -hr | head -n 15
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Rank the immediate subfolders inside your current directory (or a target path like `/var`) by size:
   ```bash
   du -h -d 1 /var 2>/dev/null | sort -hr | head -n 15
   ```
   > Prints the 15 largest first-level folders inside `/var` with sizes like `4.2G`, `810M`, and `120M` while hiding permission warnings (prefix with `sudo` when auditing root-owned system directories like `/var`).

2. Drill down into whichever folder topped the list to pinpoint the exact culprit subdirectory:
   ```bash
   du -h -d 1 /var/log 2>/dev/null | sort -hr | head -n 15
   ```
   > Narrows the search down to the largest subdirectories inside `/var/log`.

3. Find individual files larger than 100 MB inside that path:
   ```bash
   find /var -xdev -type f -size +100M -exec ls -lh {} + 2>/dev/null | sort -k5 -hr | head -n 15
   ```
   > Lists the 15 largest single files over 100 MB on the same filesystem without crossing into other mounts.

#### Variations
- Stay strictly on the current filesystem when auditing `/` (avoids scanning `/proc`, `/sys`, or mounted external/network drives): `sudo du -xh -d 1 / | sort -hr | head -n 15`
- Check the total size of one specific folder only: `du -sh ./node_modules`
- Include hidden dotfiles and folders when summarizing items in the current directory: `du -sh .[!.]* * 2>/dev/null | sort -hr | head -n 20`
- Note GNU vs macOS/BSD flags: `-d 1` works on both Linux and macOS, whereas `--max-depth=1` works on GNU/Linux only.

## How it works
`du` (disk usage) recursively sums the actual disk blocks allocated to every file inside each directory. `-d 1` limits summary output to one level deep, `-h` formats sizes in K/M/G, and `sort -hr` parses those human-readable unit suffixes (`G > M > K`) in reverse order so the biggest consumers appear at the top.

## Common mistakes
- **Linux and macOS:** Running `du -h -d 1 /` without `-x` (`--one-file-system`), which wastes time crawling virtual filesystems like `/proc` and mounted USB or network shares and mixes their sizes into `/` totals.
- **Linux and macOS:** Using plain `sort -nr` instead of `sort -hr` after `du -h`; numeric `-n` ignores unit letters, sorting `900K` above `12G`. Always pair `du -h` with `sort -hr`.
- **Linux and macOS:** Seeing `du` report much less space used than `df -h` shows; that usually means a running process is still holding a deleted large log file open—check with `sudo lsof +L1`.

## See also
- [du](/command/du)
- [sort](/command/sort)
- [head](/command/head)
- [My disk is full—how do I check how much free space is left on each drive?](/how/how-check-disk-space-left)
- [df says my disk is 100% full, but du shows plenty of free space—how do I find deleted files still held open or exhausted inodes?](/how/how-fix-disk-full-but-du-shows-space)
