---
slug: err-no-space-left-on-device
title: "No space left on device"
tool: linux
category: file-systems
platforms: [unix]
difficulty: beginner
signatures:
  - "No space left on device"
  - "write error: No space left on device"
  - "mkdir: cannot create directory <x>: No space left on device"
  - "ENOSPC: no space left on device, write"
alsoSeenAs:
  - "disk is 100 percent full"
  - "enospc error when writing files or installing packages"
  - "out of disk space or inodes exhausted"
  - "df shows free space but writes fail with no space left"
commands: [df, du, ls]
relatedErrors: [err-permission-denied]
status: draft
---

## What it means
The kernel refused a file write or directory creation (`ENOSPC`) either because the target partition has 0 free blocks left, or because 100% of its filesystem inodes are used up by millions of tiny files.

## Likely causes
1. A log file, Docker image cache, or database dump filled the partition to 100% capacity.
2. Millions of tiny cache, session, or temp files exhausted 100% of available inodes (`IUse% 100%`) even though `df -h` shows free gigabytes.
3. A running process is still holding an open file descriptor to a deleted multi-gigabyte log file, keeping its blocks allocated until the process restarts.

## How to fix it
1. Check both block usage and inode usage across mounted filesystems:
   ```bash
   df -hT -x tmpfs -x devtmpfs && df -ih -x tmpfs -x devtmpfs
   ```
   > Shows which mount point is at `100%` `Use%` or `100%` `IUse%`.
2. Rank the largest top-level directories on that mount without crossing into other filesystems (`-x`):
   ```bash
   sudo du -xh -d 1 /var 2>/dev/null | sort -hr | head -n 15
   ```
   > Lists the top 15 directories consuming disk space so you can drill down and archive or clean up safely.
3. If `df` shows 100% full but `du` shows much less space used, check for deleted files still held open by running processes:
   ```bash
   sudo lsof +L1
   ```
   > Lists deleted files (`NLINK = 0`) whose disk space will be freed as soon as you reload or restart the owning service.

## Prevent it
- Configure `logrotate` for application logs and monitor disk and inode thresholds before they reach 90%.

## See also
- [df](/command/df)
- [du](/command/du)
