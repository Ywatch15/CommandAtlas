---
slug: how-check-which-process-keeps-file-open
question: How do I find which running process is holding a specific file or directory open?
alsoAsked:
  - find which process is using a file in linux
  - lsof check open file handles on directory
  - see what program is locking a file or database
  - lsof +D vs +d directory search
  - check all files opened by a specific PID
  - why can't I delete or move a file in use linux
  - find process accessing folder on linux or macos
category: file-systems
difficulty: intermediate
platforms: [ unix ]
commands: [ lsof, ps ]
relatedTasks: [ how-fix-device-is-busy-when-unmounting, how-fix-disk-full-but-du-shows-space, how-find-what-is-using-a-port, how-fix-too-many-open-files-error ]
status: draft
---

## Short answer
Run `sudo lsof <path/to/file>` to see every process currently holding that file open, or `sudo lsof +D <directory>` to scan a directory tree recursively.

```bash
sudo lsof /var/log/nginx/access.log
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Check which process(es) have a specific file open:
   ```bash
   sudo lsof /var/log/nginx/access.log
   ```
   > Prints each process's `COMMAND`, `PID`, `USER`, file descriptor (`FD`, such as `4w` for write or `3r` for read), and path (prints no output if nothing currently holds the file open).

2. Check which processes have files open or their current working directory (`cwd`) inside a specific folder:
   ```bash
   sudo lsof +D /var/www/app
   ```
   > Recursively scans `/var/www/app` and lists every process holding an open file, binary, or working directory inside it (use lowercase `+d` for non-recursive, top-level-only checks on large trees).

3. Inspect the full command line of a returned PID before stopping or reloading it:
   ```bash
   ps -fp 4821
   ```
   > Confirms the exact service or script owning PID `4821`.

#### Variations
- List every file currently opened by one specific PID: `sudo lsof -p 4821`
- Check a single directory level immediately without descending into massive subdirectories: `sudo lsof +d /tmp`
- Use `fuser` on Linux as a fast alternative to inspect processes using a file or mount: `sudo fuser -v /var/log/nginx/access.log`
- Skip slow network/port lookups when inspecting files alongside sockets: `sudo lsof -nP -p 4821`

## How it works
On Unix-like systems, every open regular file, directory handle, library, and socket is tracked by the kernel per process. `lsof` (list open files) reads `/proc/<pid>/fd` and `/proc/<pid>/maps` on Linux (or kernel descriptor tables on macOS) and matches them against the requested path's device and inode numbers.

## Common mistakes
- **Linux and macOS:** Running `lsof` without `sudo` and getting empty output even though a root-owned or `www-data`-owned daemon is holding the file open; unprivileged users can only inspect their own processes.
- **Linux and macOS:** Running `sudo lsof +D /` or `sudo lsof +D /var` on a massive directory tree, which walks every file on disk and can hang for minutes; prefer `+d` on a targeted folder or `sudo lsof /mount/point` on a filesystem mount.
- **Linux and macOS:** Ignoring the `FD` column value `cwd`; a process (such as an idle SSH shell) does not need an open file inside a folder to lock it—simply having its working directory (`cwd`) inside that folder keeps the directory busy.

## See also
- [lsof](/command/lsof)
- [ps](/command/ps)
- [Linux says "target is busy" when I try to unmount a drive—how do I see what is locking it and unmount safely?](/how/how-fix-device-is-busy-when-unmounting)
- [df says my disk is 100% full, but du shows plenty of free space—how do I find deleted files still held open or exhausted inodes?](/how/how-fix-disk-full-but-du-shows-space)
