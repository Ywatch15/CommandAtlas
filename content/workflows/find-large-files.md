---
slug: find-large-files
title: Find the Largest Files and Folders
category: file-systems
difficulty: beginner
tags: [disk-usage, storage, files, auditing]
estimatedTime: 5 minutes
prerequisites: []
steps:
  - command: du
    note: Measure allocated disk usage per subdirectory on a single filesystem.
  - command: sort
    note: Rank directory sizes from largest to smallest using human-readable units.
  - command: head
    note: Limit the ranked output to the top consumers so you can scan them quickly.
  - command: find
    note: Locate individual oversized files above a chosen size threshold.
relatedWorkflows: [free-up-disk-space, archive-and-rotate-logs, troubleshoot-slow-server]
status: draft
---

## Overview
When storage fills up gradually, you need to tell whether space is being consumed by a single multi-gigabyte dump or by thousands of smaller files inside one directory. This read-only workflow ranks the biggest folders first and then surfaces the largest individual files without modifying anything on disk. Targets Linux and macOS shells; requires `sudo` only for directories your user cannot read.

## Workflow Execution

### Step 1: Measure subdirectory sizes with `du`
```bash
du -xh -d 1 /var 2>/dev/null
```
Walks `/var` one level deep (`-d 1`, portable across Linux and macOS), sums allocated disk blocks in human-readable units (`-h`), and stays strictly on the same filesystem (`-x`). Unsorted output prints each folder's size beside its path.

Starting with `du -x` gives you the complete directory breakdown without accidentally counting separate drives or virtual mounts like `/proc`.

### Step 2: Sort human-readable sizes descending with `sort`
```bash
du -xh -d 1 /var 2>/dev/null | sort -hr
```
Pipes `du`'s output into `sort -hr`, where `-h` understands `K`, `M`, `G`, and `T` size suffixes and `-r` reverses the order so the biggest consumers appear at the top.

Using `-h` instead of plain numeric `-n` is essential here: plain `sort -nr` ignores unit letters and mistakenly sorts `900K` above `45G`.

### Step 3: Trim to the top consumers with `head`
```bash
du -xh -d 1 /var 2>/dev/null | sort -hr | head -n 15
```
Keeps only the first 15 lines of the ranked list so your terminal displays the biggest directories at a glance. Re-run this exact pipeline on the top folder (such as `/var/lib`) to drill deeper.

Capping output with `head` turns a noisy directory listing with hundreds of folders into an immediately actionable top-15 table.

### Step 4: Pinpoint individual oversized files with `find`
```bash
find /var -xdev -type f -size +500M -exec ls -lh {} + 2>/dev/null | sort -k5 -hr | head -n 15
```
Searches the same filesystem (`-xdev`) for regular files (`-type f`) larger than 500 MiB (`+500M` on GNU/Linux; use `+500m` on macOS/BSD `find`) and prints the 15 largest individual files with their owners, dates, and sizes.

Running `find` after `du` answers the question `du` alone cannot: whether a 20 GB folder holds one forgotten database backup or 200,000 tiny cache files.

## References
- [du command reference](/command/du)
- [sort command reference](/command/sort)
- [head command reference](/command/head)
- [find command reference](/command/find)
