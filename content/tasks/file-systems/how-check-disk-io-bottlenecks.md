---
slug: how-check-disk-io-bottlenecks
question: How do I check which disk or process is causing high I/O wait and latency?
alsoAsked:
  - find which process is causing high disk io
  - check disk latency and iowait in linux
  - iostat and iotop high disk usage
  - debug slow disk io linux
  - check filesystem space and io bottleneck
category: processes
difficulty: advanced
platforms: [ unix ]
commands: [ iostat, df ]
relatedTasks: [ how-throttle-io-of-heavy-filesystem-job, how-inspect-disk-partition-table, how-check-btrfs-or-lvm-layout ]
status: draft
---

## Short answer
Check device utilization and I/O wait with `iostat -xz 1`, identify heavy I/O processes with `sudo iotop -oP`, and confirm filesystem space with `df -h`.

```bash
iostat -xz 1
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Check per-device throughput, queue depth, await latency, and CPU `%iowait`.

```bash
iostat -xz 1
```
> Prints extended device statistics every 1 second (including `r/s`, `w/s`, `rkB/s`, `wkB/s`, `await`, and `%util`) alongside CPU I/O wait metrics.

2. Identify processes actively performing disk I/O.

```bash
sudo iotop -oP
```
> Displays processes (`-P`) currently doing I/O (`-o`) along with read/write rates and I/O percentage (press `q` or `Ctrl+C` to exit).

3. Verify that full filesystems or low free space are not contributing to stalls.

```bash
df -h
```
> Shows disk capacity, used space, available space, and mount points for mounted filesystems.

#### Variations
- Check human-readable filesystem usage while filtering out pseudo-filesystems: `df -h -x tmpfs -x devtmpfs`.
- Run a single `iostat` report without repeating intervals: `iostat -xz`.
- Inspect block device layout and underlying physical drives with `lsblk -d -o NAME,MODEL,ROTA,SIZE`.

## How it works
`iostat` (from `sysstat`) reads kernel block-device counters in `/proc/diskstats` and CPU statistics in `/proc/stat` to compute service/wait times and utilization. `iotop` uses Linux kernel task delay accounting (`taskstats`) to report per-process and per-thread I/O activity.

## Common mistakes
- **Linux and macOS:** **Warning:** Do not diagnose high `%iowait` solely as a slow disk without checking if tasks are waiting on network storage, hung mounts, or CPU bottlenecks; correlate `iostat -xz 1` with `iotop` and system logs.
- **Linux and macOS:** Misreading the first `iostat` sample when running without an interval or treating `100%` utilization on a multi-queue NVMe/RAID setup identically to a single spinning drive.
- **Linux and macOS:** Running `iotop` without `sudo`/root privileges, which prevents reading per-process task accounting statistics.

## See also
- [command](/command/iostat)
- [command](/command/df)
- [task](/how/how-throttle-io-of-heavy-filesystem-job)
- [task](/how/how-inspect-disk-partition-table)
