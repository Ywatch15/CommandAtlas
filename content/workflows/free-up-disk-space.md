---
slug: free-up-disk-space
title: Free Up Disk Space Safely
category: file-systems
difficulty: beginner
tags: [disk-space, cleanup, storage, maintenance]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: df
    note: Identify which mounted filesystem is running out of blocks or inodes.
  - command: du
    note: Narrow down which top-level directories consume the most space on that filesystem.
  - command: find
    note: List exact candidate files (old logs or caches) to preview before deleting anything.
  - command: rm
    note: Remove only the verified safe-to-delete files and recheck free space.
relatedWorkflows: [find-large-files, archive-and-rotate-logs, troubleshoot-slow-server]
status: draft
---

## Overview
A full root or `/var` partition stops services from writing logs, breaks database transactions, and prevents logins. This workflow narrows the problem from the full partition down to verified disposable files so you reclaim space without accidentally deleting live application data. Targets Linux and macOS shells; requires `sudo` when inspecting or cleaning system directories like `/var`.

## Workflow Execution

### Step 1: Identify the full partition with `df`
```bash
df -h && df -ih
```
Shows block usage (`Use%`) and inode usage (`IUse%`) for every mounted filesystem. Note the exact mount point (for example, `/` or `/var`) that is near or at `100%`.

Running `df` first keeps you focused on the partition that is actually full. Checking both `-h` and `-ih` also catches inode exhaustion from millions of tiny files, which looks identical to a full disk when applications report `No space left on device`.

### Step 2: Locate the heaviest directories with `du`
```bash
sudo du -xh -d 1 /var 2>/dev/null | sort -hr | head -n 15
```
Sums allocated disk space one level deep inside `/var` without crossing onto other mounted filesystems (`-x`) and prints the 15 largest folders from biggest to smallest. Repeat the command on the largest child directory (such as `/var/log` or `/var/cache`) until you pinpoint the exact folder.

Using `-x` is critical when starting from `/`, because otherwise `du` scans virtual filesystems and mounted data drives and hides what is actually filling the root partition.

### Step 3: Preview exact files to remove with `find`
```bash
sudo find /var/log/myapp -xdev -type f -name "*.log.*" -mtime +14 -ls
```
Lists rotated log files older than 14 days along with their exact sizes, timestamps, and paths without modifying anything. Review the output carefully to confirm none of the files are actively open logs or current data.

Previewing with `find ... -ls` is your safety gate before deletion. Never jump straight to deleting a directory blindly—especially active `.log` files still held open by a running daemon, whose disk blocks remain allocated until the daemon is reloaded.

### Step 4: Delete only the verified files with `rm`
```bash
sudo find /var/log/myapp -xdev -type f -name "*.log.*" -mtime +14 -print0 | sudo xargs -0 -r rm -v
```
**Warning:** `rm` permanently unlinks files with no recycle bin. Only run this step after verifying every path printed in Step 3, and never run `rm -rf` on a path constructed from an unverified variable.

Passing `-print0` into `xargs -0 -r rm -v` handles spaces in filenames safely, skips execution if zero files match (`-r`), and prints each removed path (`-v`). Finish by running `df -h` again to verify free space increased as expected.

## References
- [df command reference](/command/df)
- [du command reference](/command/du)
- [find command reference](/command/find)
- [rm command reference](/command/rm)
