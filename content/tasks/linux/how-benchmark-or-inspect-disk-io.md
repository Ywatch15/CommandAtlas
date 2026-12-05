---
slug: how-benchmark-or-inspect-disk-io
question: The server feels frozen even though CPU is low—how do I check which process is saturating disk I/O?
alsoAsked:
  - find which process is using high disk IO linux
  - iotop show only active disk reading and writing processes
  - check disk latency and utilization with iostat
  - server has high iowait %wa and low CPU how to debug
  - find processes stuck in D state waiting on disk linux
  - diagnose slow disk throughput on linux server
  - iostat await and %util explained
category: processes
difficulty: advanced
platforms: [ unix ]
commands: [ iostat, ps ]
relatedTasks: [ how-find-what-is-eating-cpu-or-ram, how-check-system-uptime-and-load, how-limit-cpu-priority-of-heavy-job, how-diagnose-oom-killer-and-kernel-errors ]
status: draft
---

## Short answer
Run `sudo iotop -oPa` to see which processes are actively reading or writing to disk right now, and `iostat -xz 2 5` to inspect per-drive latency (`await`) and saturation (`%util`).

```bash
sudo iotop -oPa
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Watch only processes actively performing disk I/O (grouped by process rather than individual threads, showing accumulated totals):
   ```bash
   sudo iotop -oPa
   ```
   > Displays `Total DISK READ` / `Total DISK WRITE` at the top and ranks active culprit processes underneath (press `q` to quit; drop `-a` to see live per-second throughput instead of cumulative bytes).

2. Inspect per-device disk throughput, queue depth, and latency over five 2-second samples:
   ```bash
   iostat -xz 2 5
   ```
   > Prints extended stats (`r/s`, `w/s`, `rkB/s`, `wkB/s`, `r_await`, `w_await`, `aqu-sz`, and `%util`) for every active block device; ignore the very first sample (it averages since boot) and watch high `await` milliseconds or `%util` approaching `100%`.

3. List any processes currently blocked in uninterruptible sleep (`D` state), which usually means they are stalled waiting on disk or NFS I/O:
   ```bash
   ps -eo pid,user,stat,wchan:24,comm | awk 'NR==1 || $3 ~ /D/'
   ```
   > Prints every `D`-state process along with its kernel wait channel (`wchan`) so you can spot stalled database writes, backups, or hung network mounts.

#### Variations
- Capture a non-interactive 3-sample `iotop` snapshot for incident logs without entering curses mode: `sudo iotop -obPn 3`
- Check per-process disk I/O every 2 seconds using `pidstat` (bundled in `sysstat` alongside `iostat` when `iotop` is not installed): `sudo pidstat -d 2 5`
- Check CPU `wa` (I/O wait) and swap activity (`si`/`so`) together without installing extra packages: `vmstat 2 5`
- On macOS (where `iotop` is unavailable), inspect per-disk stats with `iostat -w 2 -c 5` or per-process disk activity with `sudo fs_usage -w -f diskio`.

## How it works
`iotop` reads per-process kernel I/O accounting counters via netlink taskstats (requiring `root` privileges) to attribute reads, writes, and swap-in percentages to specific PIDs. `iostat` (from the `sysstat` package) samples `/proc/diskstats` across intervals to expose hardware-level IOPS, request latency (`await`), and device busy percentage (`%util`).

## Common mistakes
- **Linux and macOS:** Reading the very first block of `iostat -xz 2 5` as live performance; the first report always shows the cumulative average *since the server last booted*, so always pass an interval and count (`2 5`) and inspect samples 2 through 5.
- **Linux and macOS:** Assuming `%util` near `100%` on a modern NVMe SSD automatically means saturation; NVMe drives handle many parallel queues simultaneously, so check `r_await`/`w_await` latency (rising into tens or hundreds of milliseconds) alongside `aqu-sz` (queue depth) to confirm real bottlenecks.
- **Linux and macOS:** Seeing `iotop: command not found` or `iostat: command not found` on a fresh server; install `iotop` (or `iotop-c`) and `sysstat` via your package manager, or check `/proc/<PID>/io` and `vmstat 2 5` immediately without installing anything.

## See also
- [iostat](/command/iostat)
- [ps](/command/ps)
- [My server is sluggish—how do I find which process is eating all my CPU or RAM right now?](/how/how-find-what-is-eating-cpu-or-ram)
- [How do I run a heavy backup or compression job at low CPU and I/O priority so it does not slow down production?](/how/how-limit-cpu-priority-of-heavy-job)
