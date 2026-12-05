---
slug: how-fix-disk-full-but-du-shows-space
question: df says my disk is 100% full, but du shows plenty of free space—how do I find deleted files still held open or exhausted inodes?
alsoAsked:
  - df shows disk 100 percent full but du shows free space
  - deleted big log file but disk space did not come back
  - lsof +L1 find deleted files still open linux
  - no space left on device but df -h has free gigabytes
  - check exhausted inodes df -ih linux
  - reclaim disk space from unlinked open log file
  - why is df different from du in linux
category: file-systems
difficulty: intermediate
platforms: [ unix ]
commands: [ df, lsof, find, sort, uniq, head ]
relatedTasks: [ how-check-disk-space-left, how-find-biggest-folders-eating-disk, how-check-which-process-keeps-file-open, how-check-and-restart-systemd-service ]
status: draft
---

## Short answer
Check for deleted files still held open by running processes with `sudo lsof -nP +L1` and check inode exhaustion with `df -ih`; restarting or reloading the holding service frees the disk blocks immediately.

```bash
sudo lsof -nP +L1 && df -ih
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Find any unlinked (deleted) files that are still held open by active processes:
   ```bash
   sudo lsof -nP +L1
   ```
   > Lists every open file with link count `0` (marked `(deleted)`) along with its owning `COMMAND`, `PID`, `USER`, and exact `SIZE/OFF` in bytes so you can spot multi-gigabyte deleted logs immediately.

2. If you see a large deleted log held open by a service (for example, `nginx` or `myapp`), reload or restart that service cleanly to close the old file descriptor and reclaim the disk blocks:
   ```bash
   sudo systemctl reload-or-restart nginx
   ```
   > Signals the daemon to close the deleted descriptor and open a fresh log file; verify space returned immediately with `df -h`.

3. If `lsof +L1` shows no large deleted files, check whether the filesystem ran out of inodes instead of data blocks:
   ```bash
   df -ih
   ```
   > Look for `IUse%` at or near `100%`, which prevents creating new files even when gigabytes of block space appear free.

4. If inodes are full, find which directory contains millions of tiny files (such as stuck mail queues, PHP sessions, or cache files):
   ```bash
   sudo find /var -xdev -printf '%h\n' | sort | uniq -c | sort -nr | head -n 15
   ```
   > Ranks the 15 directories holding the highest number of files on the same filesystem so you can safely audit and prune them.

#### Variations
- Sort deleted-but-open files by size (largest first) on Linux: `sudo lsof -nP +L1 | awk 'NR==1 || $7+0 > 10485760' | sort -k7 -nr`
- Inspect whether a mount point is hiding files sitting underneath it on the parent filesystem (another common `df` vs `du` mismatch): bind-mount `/` read-only to a temporary directory (`sudo mkdir -p /mnt/rootview && sudo mount --bind -o ro / /mnt/rootview && sudo du -xh -d 1 /mnt/rootview && sudo umount /mnt/rootview`).
- Check if `ext4` root-reserved blocks (5% by default) are causing non-root writes to fail at ~95% usage: `sudo tune2fs -l /dev/sda1 | grep -i 'Reserved block count'`

## How it works
In Linux, `rm` only removes a file's directory name (reducing its link count to `0`), which hides it from `du`. The kernel does not free the underlying disk blocks reported by `df` until every process holding an open file descriptor to that inode closes it. Separately, fixed-inode filesystems like `ext4` can exhaust their inode table when millions of small files accumulate even though total disk bytes remain low.

## Common mistakes
- **Linux and macOS:** Running `rm /var/log/huge.log` while the app is actively writing to it; deleting an open log never frees disk space until the process reopens or closes it—next time, configure `logrotate` with `copytruncate` or signal the service (`systemctl reload`) after rotating.
- **Linux and macOS:** Truncating a live deleted file descriptor directly via `: > /proc/<PID>/fd/<FD>` without checking what process owns it—**warning:** truncating a live database or binary file descriptor can corrupt data or crash the process. Prefer `sudo systemctl reload-or-restart <service>` whenever possible, and only truncate plain text log descriptors in emergencies after verifying the path in `sudo lsof -p <PID>`.
- **Linux and macOS:** Forgetting `-xdev` when running `find` to locate inode hogs, which wastes time crawling `/proc`, `/sys`, and mounted drives.

## See also
- [df](/command/df)
- [lsof](/command/lsof)
- [My disk is full—how do I check how much free space is left on each drive?](/how/how-check-disk-space-left)
- [My disk is full and I do not know why—how do I find which folders and files are taking up the most space?](/how/how-find-biggest-folders-eating-disk)
- [How do I find which running process is holding a specific file or directory open?](/how/how-check-which-process-keeps-file-open)
