---
slug: how-reclaim-space-from-deleted-open-files
question: df shows full disk space even after deleting big files—how do I find open unlinked files and free the space?
alsoAsked:
  - deleted large log file but df still says 100% full
  - find deleted files still held open by processes lsof +L1
  - reclaim disk space without rebooting linux
  - why does df show more used space than du
  - unlinked open file descriptors /proc/pid/fd linux
  - restart service to release deleted log file space
  - truncate deleted open file safely vs restarting daemon
category: file-systems
difficulty: intermediate
platforms: [ unix ]
commands: [ lsof, df ]
relatedTasks: [ how-check-free-disk-space-and-inodes, how-find-large-folders-and-files, how-find-what-process-locks-mount ]
status: draft
---

## Short answer
Run `sudo lsof -nP +L1` to list every deleted file (`link count = 0`) still held open by a running process, then reload or restart the holding service so the kernel frees the disk blocks.

```bash
sudo lsof -nP +L1
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Find all unlinked files with link count `0` that are still held open by active processes:
   ```bash
   sudo lsof -nP +L1
   ```
   > Lists every `(deleted)` open file along with its `COMMAND`, `PID`, `USER`, `FD`, `SIZE/OFF` in bytes, and original path so you can spot multi-gigabyte logs immediately.

2. Reload or restart the owning daemon (for example, `nginx`, `apache2`, or your app service) so it closes the old file descriptor and opens a fresh file:
   ```bash
   sudo systemctl reload-or-restart nginx
   ```
   > Signals `nginx` to close the unlinked descriptor, causing the kernel to reclaim those disk blocks immediately.

3. Verify the freed space now appears in `df -h`:
   ```bash
   df -h
   ```
   > Confirms `Avail` increased and `Use%` dropped.

#### Variations
- Filter `lsof +L1` to show only deleted open files larger than 10 MB, sorted largest first: `sudo lsof -nP +L1 | awk 'NR==1 || $7+0 > 10485760' | sort -k7 -nr`
- Check `/proc/<PID>/fd` directly on Linux for a specific PID to spot `(deleted)` descriptors: `sudo ls -la /proc/18422/fd | grep '(deleted)'`
- Prevent recurring log bloat by truncating an active log instead of deleting it (`truncate -s 0 /var/log/app.log`) or configuring `logrotate` with `postrotate` reload hooks.

## How it works
On POSIX filesystems, `rm` only unlinks a directory entry and decrements the inode's link count (`nlink`). As long as any process keeps an open file descriptor pointing to that inode, the kernel keeps its data blocks allocated on disk—so `df` counts them as used even though directory walkers like `du` can no longer see the filename. Once the last descriptor closes, the kernel frees the blocks immediately.

## Common mistakes
- **Linux and macOS:** Deleting an active multi-gigabyte log file (`rm /var/log/app.log`) while the process is still writing to it; `rm` hides the file immediately while keeping 100% of its disk space locked until the process closes the descriptor.
- **Linux and macOS:** Truncating an unknown `(deleted)` file descriptor directly via `: > /proc/<PID>/fd/<FD>` without checking what file it is—**warning:** truncating a live database, journal, or temporary mmap file descriptor can corrupt data or crash the process. Prefer reloading/restarting the owning service cleanly (`sudo systemctl reload-or-restart <service>`), and only truncate confirmed plain-text log descriptors when a restart is impossible.
- **Linux and macOS:** Running `lsof +L1` without `sudo` and missing root- or daemon-owned open descriptors.

## See also
- [lsof](/command/lsof)
- [df](/command/df)
- [How do I check available disk blocks and free inodes on every mounted filesystem?](/how/how-check-free-disk-space-and-inodes)
- [How do I find which directories and files are consuming the most disk space?](/how/how-find-large-folders-and-files)
- [Linux says "target is busy" when unmounting—how do I find what process is using the mount and release it?](/how/how-find-what-process-locks-mount)
