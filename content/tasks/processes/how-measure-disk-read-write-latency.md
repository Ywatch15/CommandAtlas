---
slug: how-measure-disk-read-write-latency
question: How do I check per-drive read/write throughput, queue depth, and disk latency in real time?
alsoAsked:
- check disk read write latency in terminal
- iostat -xz explained await aqu-sz util
- measure SSD or HDD throughput and IOPS live
- check per drive disk latency in powershell
- measure disk read write speed and queue length powershell
- check which drive has high latency linux macos
- iostat live disk performance monitoring
category: processes
difficulty: advanced
platforms: [unix, powershell]
commands: [iostat]
relatedTasks: [how-diagnose-slow-computer-with-low-cpu, how-check-historical-cpu-memory-spikes, how-check-if-system-is-swapping-heavily]
status: draft
---

## Short answer
Sample per-device I/O counters at a 2-second interval to inspect live read/write IOPS, throughput, queue depth and response latency.
- **Linux:** `iostat -dxz 2 5` (**macOS:** `iostat -d -w 2 -c 5`)
- **PowerShell:** `Get-Counter '\PhysicalDisk(*)\Avg. Disk sec/Read','\PhysicalDisk(*)\Avg. Disk sec/Write','\PhysicalDisk(*)\Current Disk Queue Length' -SampleInterval 2 -MaxSamples 5`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Display extended per-device disk metrics every 2 seconds for 5 samples on Linux (hiding idle drives with `-z` and skipping the CPU summary with `-d`):
   ```bash
   iostat -dxz 2 5
   ```
   > Prints `r/s`, `w/s` (IOPS), `rkB/s`, `wkB/s` (throughput), `r_await`, `w_await` (average latency in ms), `aqu-sz` (average queue size) and `%util` per active drive; ignore the first report (boot average).
2. Switch throughput units from kilobytes to megabytes per second on Linux:
   ```bash
   iostat -dxzm 2 5
   ```
   > Reports `rMB/s` and `wMB/s` alongside latency and queue depth for easier reading on fast NVMe drives.
3. Monitor per-disk throughput (`KB/t`, `tps`, `MB/s`) on macOS:
   ```bash
   iostat -d -w 2 -c 5
   ```
   > Prints 5 live 2-second samples of transfer size, transfers per second and MB/s per disk on macOS.
#### Variations
- Monitor one specific disk device only on Linux: `iostat -dxm /dev/nvme0n1 2 5`
#### Gotchas
- `iostat` is part of the `sysstat` package on Linux and may need to be installed (`apt install sysstat` or `dnf install sysstat`).
- macOS BSD `iostat` reports throughput and transfers per second, not `r_await`/`w_await` latency or queue depth.

### Windows PowerShell
#### Steps
1. Measure live per-drive read latency, write latency (in seconds) and queue depth every 2 seconds:
   ```powershell
   Get-Counter '\PhysicalDisk(*)\Avg. Disk sec/Read','\PhysicalDisk(*)\Avg. Disk sec/Write','\PhysicalDisk(*)\Current Disk Queue Length' -SampleInterval 2 -MaxSamples 5
   ```
   > Prints 5 samples across every physical drive; multiply seconds by `1000` to read milliseconds (for example, `0.002` = `2 ms`).
2. Measure live read and write throughput in bytes per second per drive:
   ```powershell
   Get-Counter '\PhysicalDisk(*)\Disk Read Bytes/sec','\PhysicalDisk(*)\Disk Write Bytes/sec' -SampleInterval 2 -MaxSamples 5
   ```
   > Shows per-drive read and write bandwidth in real time.
#### Gotchas
- Command Prompt has no built-in live per-drive latency table equivalent to `iostat -dxz`; use PowerShell `Get-Counter` or Resource Monitor (`resmon`) on Windows.

## How it works
Linux `iostat` calculates deltas from `/proc/diskstats` between consecutive intervals to compute IOPS, throughput, average request queue length and end-to-end wait time (`await`, which includes both queue wait and device service time). Windows `PhysicalDisk` performance counters expose the same storage stack timings from the Windows disk driver layer.

## Common mistakes
- **Linux:** Reading the first block printed by `iostat -dxz 2 5`; the first block is always the average since boot rather than live latency.
- **Linux:** Running plain `iostat` with no interval argument, which prints only the static boot average and misses current spikes.
- **PowerShell:** Misreading `Avg. Disk sec/Read` as milliseconds; the counter is in seconds, so `0.05` is `50 ms` (high for an SSD).

## See also
- [iostat](/command/iostat)
- [My computer feels frozen even though CPU usage looks low—how do I check if disk I/O is the bottleneck?](/how/how-diagnose-slow-computer-with-low-cpu)
- [My computer slowed down an hour ago while I was away—how do I check past CPU, memory, and I/O usage history?](/how/how-check-historical-cpu-memory-spikes)
