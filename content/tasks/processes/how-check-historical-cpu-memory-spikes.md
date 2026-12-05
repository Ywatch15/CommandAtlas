---
slug: how-check-historical-cpu-memory-spikes
question: My computer slowed down an hour ago while I was away—how do I check past CPU, memory, and I/O usage history?
alsoAsked:
- check past CPU and RAM usage from an hour ago
- sar command view historical system stats
- see what happened earlier today on linux sar
- check yesterday CPU and memory spikes sar -f
- filter sar output by start and end time
- sar cannot open /var/log/sysstat/sa file fix
- check historical disk IO wait with sar
category: processes
difficulty: advanced
platforms: [unix]
commands: [sar]
relatedTasks: [how-diagnose-slow-computer-with-low-cpu, how-check-if-system-is-swapping-heavily, how-measure-disk-read-write-latency]
status: draft
---

## Short answer
Query the `sysstat` archive with `sar` to inspect recorded CPU, memory and disk I/O snapshots from earlier today or previous days.
- **Linux:** `sar -u` (CPU), `sar -r` (memory), `sar -d -p` (disk)

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. View today's recorded CPU utilization (including `%user`, `%system`, `%iowait` and `%idle`):
   ```bash
   sar -u
   ```
   > Prints timestamped CPU rows recorded throughout today (typically every 10 minutes) plus an `Average:` summary line at the bottom.
2. Narrow the output to a specific past time window (for example, 10:00 to 12:00):
   ```bash
   sar -u -s 10:00:00 -e 12:00:00
   ```
   > Displays only CPU samples captured between 10:00 and 12:00 today.
3. Inspect memory (`-r`) and swap (`-W` for swap-in/swap-out pages) over that same window:
   ```bash
   sar -r -s 10:00:00 -e 12:00:00 && sar -W -s 10:00:00 -e 12:00:00
   ```
   > Shows `%memused`, `kbavail` and whether `pswpin/s` or `pswpout/s` spiked during the slowdown.
4. Read a previous day's archive file by day-of-month (`saDD`):
   ```bash
   sar -u -f /var/log/sysstat/sa04
   ```
   > Reads CPU history from day `04` of the month on Debian/Ubuntu (on RHEL, Rocky or Fedora, the path is `/var/log/sa/sa04`).
#### Variations
- Check historical load averages and run-queue length: `sar -q -s 10:00:00 -e 12:00:00`
- Check historical per-disk I/O with readable device names: `sar -d -p -s 10:00:00 -e 12:00:00`
- Run `sar` live for 5 two-second CPU samples without reading history: `sar -u 2 5`
#### Gotchas
- Windows has no built-in `sar` equivalent; the closest built-in Windows tool is Performance Monitor (`perfmon`) with a pre-configured Data Collector Set.
- `sar` can only report history if `sysstat` background collection (`sysstat-collect.timer` or `/etc/cron.d/sysstat`) was already enabled *before* the incident; on Debian/Ubuntu, you must also set `ENABLED="true"` in `/etc/default/sysstat` or enable `sysstat.service`.
- macOS includes a BSD `sar` binary, but background `sadc` collection is disabled by default until configured.

## How it works
The `sysstat` collector (`sadc`) wakes up periodically (every 10 minutes by default) and appends compact binary kernel snapshots from `/proc` into daily files (`sa01`–`sa31`). `sar` reads those binary archives and formats historical CPU, memory, swap, load and disk metrics on demand.

## Common mistakes
- **Linux:** Running `sar` after a slowdown on a fresh server where `sysstat` was never installed or enabled, and getting `Cannot open /var/log/sysstat/saXX: No such file or directory`; install and enable `sysstat` proactively before you need historical diagnostics.
- **Linux:** Looking for `/var/log/sysstat/` on RHEL/Fedora/Rocky (which uses `/var/log/sa/`) or `/var/log/sa/` on Debian/Ubuntu (which uses `/var/log/sysstat/`).

## See also
- [sar](/command/sar)
- [My computer feels frozen even though CPU usage looks low—how do I check if disk I/O is the bottleneck?](/how/how-diagnose-slow-computer-with-low-cpu)
- [How do I watch memory, swap-in/swap-out activity, and CPU wait states over time to spot thrashing?](/how/how-check-if-system-is-swapping-heavily)
- [How do I check per-drive read/write throughput, queue depth, and disk latency in real time?](/how/how-measure-disk-read-write-latency)
