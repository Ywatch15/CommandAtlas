---
slug: how-fix-too-many-open-files-error
question: My app crashed with "Too many open files"—how do I inspect current file descriptor limits and open handles?
alsoAsked:
  - fix EMFILE too many open files linux
  - check open file descriptor limit ulimit -n
  - inspect limits of a running process /proc/pid/limits
  - count open file descriptors for a PID linux
  - raise LimitNOFILE for systemd service linux
  - why did ulimit -n not change my systemd service limit
  - find which process is leaking file descriptors linux
category: file-systems
difficulty: advanced
platforms: [ unix ]
commands: [ lsof, ps ]
relatedTasks: [ how-check-which-process-keeps-file-open, how-check-and-restart-systemd-service, how-trace-why-program-fails-silently ]
status: draft
---

## Short answer
Check your shell's soft and hard limits with `ulimit -Sn` and `ulimit -Hn`, inspect a running Linux process's actual limit via `/proc/<PID>/limits`, and count its live open handles with `sudo lsof -nP -p <PID>`.

```bash
ulimit -Sn && ulimit -Hn
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Check the soft (current) and hard (maximum non-root) open-file limits for your shell session:
   ```bash
   ulimit -Sn && ulimit -Hn
   ```
   > Prints two numbers—for example, `1024` (soft limit, where `EMFILE` triggers) and `1048576` (hard ceiling).

2. Inspect the exact live limit enforced on an already-running Linux process (replace `<PID>` with your app's PID):
   ```bash
   sudo grep "Max open files" /proc/18422/limits
   ```
   > Prints the `Soft Limit` and `Hard Limit` actually applied to PID `18422` (essential because systemd services ignore interactive shell `ulimit` settings).

3. Count how many file descriptors that process currently holds open and inspect what type they are (files, sockets, pipes):
   ```bash
   sudo ls /proc/18422/fd | wc -l && sudo lsof -nP -p 18422 | head -n 30
   ```
   > Prints the exact open descriptor count (if close to the Soft Limit, you have either a low limit or a descriptor leak) followed by sample open files and sockets (on macOS, run `sudo lsof -nP -p 18422 | wc -l`).

4. Raise the soft limit up to the hard limit for your current shell before launching an app manually:
   ```bash
   ulimit -n 65535
   ```
   > Raises the open-file soft limit to `65535` for the current shell and any processes launched from it afterward.

#### Variations
- Raise the limit permanently for a `systemd` service via a drop-in override: run `sudo systemctl edit myapp.service`, add `[Service]` and `LimitNOFILE=65535`, then run `sudo systemctl daemon-reload && sudo systemctl restart myapp.service`.
- Check the Linux system-wide kernel open-file usage (`allocated`, `unused`, `maximum`): `cat /proc/sys/fs/file-nr`
- Find which running processes across a Linux server currently hold the most open file descriptors: `sudo lsof -nP | awk '{print $1, $2}' | sort | uniq -c | sort -nr | head -n 15`
- Check whether file-watcher errors (`ENOSPC: System limit for number of file watchers reached`) are actually an `inotify` limit rather than `ulimit -n`: `cat /proc/sys/fs/inotify/max_user_watches`

## How it works
Every open file, TCP socket, pipe, and eventfd consumes one file descriptor slot inside the kernel. Linux enforces three separate ceilings: a per-process soft/hard `RLIMIT_NOFILE` (`ulimit -n` / `LimitNOFILE=`), a system-wide kernel cap (`/proc/sys/fs/file-max`), and for file watchers like Vite/Webpack/Next.js, an `inotify` watch cap (`/proc/sys/fs/inotify/max_user_watches`).

## Common mistakes
- **Linux and macOS:** Editing `/etc/security/limits.conf` and wondering why a `systemd` service (like Nginx, PostgreSQL, or a Node daemon) still crashes at `1024`; systemd ignores `/etc/security/limits.conf`, so configure `LimitNOFILE=65535` directly inside the systemd unit override instead.
- **Linux and macOS:** Raising `ulimit -n` to `1000000` to mask an unclosed socket or file-handle leak in application code; if `sudo ls /proc/<PID>/fd | wc -l` climbs steadily every minute without plateauing, inspect the leaked paths/sockets with `sudo lsof -nP -p <PID>` and fix the resource leak.
- **Linux and macOS:** Trying to raise a soft limit above the hard limit (`ulimit -Hn`) as a non-root user, which fails with `cannot modify limit: Operation not permitted`; a non-root user can only raise `-S` up to `-H` (and can never raise `-H` once lowered).

## See also
- [lsof](/command/lsof)
- [How do I find which running process is holding a specific file or directory open?](/how/how-check-which-process-keeps-file-open)
- [How do I check if a background service like nginx is running, restart it, or enable it on boot?](/how/how-check-and-restart-systemd-service)
