---
slug: how-throttle-io-of-heavy-filesystem-job
question: How do I run a heavy copy, backup, or archive job at low I/O priority so it does not stall the disk?
alsoAsked:
  - run cp or tar with low disk io priority
  - throttle disk io of backup job with ionice
  - lower io priority of heavy command linux
  - ionice idle class for backup
  - prevent backup from slowing down disk
category: processes
difficulty: advanced
platforms: [ unix ]
commands: [ nice, cp, tar ]
relatedTasks: [ how-check-disk-io-bottlenecks, how-archive-and-compress-directory, how-sync-directories-with-rsync ]
status: draft
---

## Short answer
Prefix your `cp`, `tar`, or backup command with `ionice -c 2 -n 7` (best-effort lowest) or `ionice -c 3` (idle) so interactive disk requests get priority.

```bash
ionice -c 3 tar -czf backup.tar.gz /path/to/data
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Run a heavy archive creation job at idle I/O priority (`-c 3`).

```bash
ionice -c 3 tar -czf /tmp/data-backup.tar.gz /var/lib/example-data
```
> Runs `tar` in the `idle` I/O scheduling class so it yields disk I/O bandwidth whenever other processes request disk access.

2. Or copy a large directory tree using best-effort low priority (`-c 2 -n 7`).

```bash
ionice -c 2 -n 7 cp -a /source/large-dir /dest/large-dir
```
> Copies `/source/large-dir` recursively while preserving attributes (`-a`) at the lowest best-effort priority level (`7`).

3. Verify the I/O scheduling class and priority of a running job if needed.

```bash
ionice -p "$(pgrep -f 'tar -czf')"
```
> Prints the active `ionice` scheduling class and priority level for the matching process ID.

#### Variations
- Combine `ionice` with `nice` to lower CPU scheduling priority alongside I/O priority: `nice -n 15 ionice -c 3 tar -czf backup.tar.gz /path/to/data`.
- Adjust the I/O priority of an already-running process by PID: `ionice -c 2 -n 7 -p <PID>`.
- Note that some multi-queue (`blk-mq`) or NVMe/scheduler configurations treat `idle` class differently depending on kernel and scheduler version.

## How it works
`ionice` sets or queries the I/O scheduling class and priority of a process (`ioprio_set` / `ioprio_get` in the Linux kernel). Under supported I/O schedulers (such as BFQ or cgroup/block I/O scheduling), `idle` (`3`) processes only perform I/O when no higher-priority I/O is pending.

## Common mistakes
- **Linux and macOS:** **Warning:** Running a backup with `ionice -c 3` on a busy disk can cause the job to run much longer than expected or starve if constant I/O occurs; monitor progress and ensure backups still finish within your window.
- **Linux and macOS:** Assuming `ionice` caps total megabytes-per-second throughput rather than scheduling priority relative to contending I/O.
- **Linux and macOS:** Using `-a` (`cp -a`) across filesystems where special files, permissions, or ownerships are not supported or intended.

## See also
- [command](/command/nice)
- [command](/command/cp)
- [command](/command/tar)
- [task](/how/how-check-disk-io-bottlenecks)
- [task](/how/how-archive-and-compress-directory)
