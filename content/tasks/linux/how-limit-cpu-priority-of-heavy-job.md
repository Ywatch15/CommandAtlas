---
slug: how-limit-cpu-priority-of-heavy-job
question: How do I run a heavy backup or compression job at low CPU and I/O priority so it does not slow down production?
alsoAsked:
  - run heavy script at lowest CPU priority linux nice
  - throttle disk IO of tar or rsync backup ionice
  - change priority of an already running process renice
  - nice value range -20 to 19 explained
  - combine ionice and nice for safe production backups
  - check current nice and ionice priority of a PID
  - prevent backup job from slowing down web server linux
category: processes
difficulty: advanced
platforms: [ unix ]
commands: [ nice, renice, ps ]
relatedTasks: [ how-benchmark-or-inspect-disk-io, how-find-what-is-eating-cpu-or-ram, how-check-running-processes, how-schedule-recurring-job-with-cron ]
status: draft
---

## Short answer
Launch heavy background jobs wrapped with `ionice -c 2 -n 7 nice -n 19 <command>` on Linux (or `nice -n 19` on macOS) so they yield CPU and disk bandwidth whenever production traffic needs them.

```bash
ionice -c 2 -n 7 nice -n 19 tar -czf /backups/data.tar.gz /srv/data
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Start a new CPU- and disk-intensive command at the lowest CPU priority (`nice -n 19`) and lowest best-effort disk I/O priority (`ionice -c 2 -n 7`):
   ```bash
   ionice -c 2 -n 7 nice -n 19 tar -czf /backups/data.tar.gz /srv/data
   ```
   > Runs `tar` at full speed whenever the server is idle, but yields immediately whenever normal-priority web or database processes request CPU or disk access.

2. Lower the CPU priority of an *already-running* heavy process (replace `24910` with its PID):
   ```bash
   renice -n 19 -p 24910
   ```
   > Prints `24910 (process ID) old priority 0, new priority 19` and reduces its CPU scheduling weight immediately without restarting it.

3. Lower the disk I/O priority of an *already-running* process on Linux:
   ```bash
   ionice -c 2 -n 7 -p 24910
   ```
   > Moves PID `24910` to Best-Effort class (`2`), lowest priority (`7`, range `0`–`7`); use `sudo` if the process is owned by another user.

4. Verify the process's active CPU nice value (`NI`) and Linux I/O scheduling class:
   ```bash
   ps -o pid,ni,comm -p 24910 && ionice -p 24910
   ```
   > Prints `NI 19` and `best-effort: prio 7`.

#### Variations
- Use strict Idle I/O class (`-c 3`) for non-urgent batch jobs on servers using the `bfq` or `kyber` I/O scheduler: `ionice -c 3 nice -n 19 rsync -a /srv/data/ /backups/data/`
- Renice every process owned by a specific batch user at once: `sudo renice -n 15 -u backupuser`
- Check which I/O scheduler a Linux block device uses (since `ionice` classes have strongest effect with `bfq` rather than `none`): `cat /sys/block/sda/queue/scheduler`
- On macOS (where `ionice` does not exist), launch a low-priority CPU and disk job with `taskpolicy -b nice -n 19 tar -czf backup.tar.gz ./data`.

## How it works
Linux CPU niceness runs from `-20` (highest priority, requires `root`) to `+19` (lowest priority, default `0`), weighting how much CPU time the scheduler awards when cores are contended. `ionice` (Linux-only) configures kernel block I/O scheduling classes: `1` (real-time, requires `root`), `2` (best-effort, levels `0`–`7` where `7` is lowest), and `3` (idle—receives disk access only when no other process uses the disk).

## Common mistakes
- **Linux and macOS:** Confusing the direction of `nice` numbers and running `nice -n -19` thinking negative means lower priority; in Unix, **higher positive numbers (`+19`) are "nicer" (lower priority)**, while negative numbers (`-20`) grab maximum priority.
- **Linux and macOS:** Using `ionice -c 3` (Idle class) on a busy production database server and wondering why the backup never finishes (or holds filesystem locks for hours); idle I/O can starve under constant load, so prefer Best-Effort lowest (`ionice -c 2 -n 7`) for jobs that still must finish.
- **Linux and macOS:** Using `nice` on a pipeline (`nice -n 19 tar -cf - /data | gzip > data.tar.gz`) and forgetting that `nice` only applies to the left-hand command (`tar`), leaving `gzip` at normal priority `0`! Apply `nice` to both sides or wrap the whole pipeline in `nice -n 19 sh -c 'tar -cf - /data | gzip > data.tar.gz'`.
- **Linux and macOS:** Trying to lower a nice number back toward `0` (raising priority) as a non-root user after raising it to `19`; regular users can only increase niceness (lower priority), whereas raising priority requires `sudo`.

## See also
- [nice](/command/nice)
- [renice](/command/renice)
- [The server feels frozen even though CPU is low—how do I check which process is saturating disk I/O?](/how/how-benchmark-or-inspect-disk-io)
- [My server is sluggish—how do I find which process is eating all my CPU or RAM right now?](/how/how-find-what-is-eating-cpu-or-ram)
