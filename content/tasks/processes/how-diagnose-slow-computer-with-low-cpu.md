---
slug: how-diagnose-slow-computer-with-low-cpu
question: My computer feels frozen even though CPU usage looks low—how do I check if disk I/O is the bottleneck?
alsoAsked:
- computer is slow but CPU usage is low check disk IO
- high iowait %wa in top and vmstat explained
- diagnose disk IO bottleneck linux terminal
- check disk queue length and busy time in powershell
- check if hard drive or SSD is slowing down computer powershell
- vmstat b column blocked processes waiting on disk
- iostat check disk utilization and wait time
category: processes
difficulty: advanced
platforms: [unix, powershell]
commands: [iostat, vmstat, top]
relatedTasks: [how-measure-disk-read-write-latency, how-check-if-system-is-swapping-heavily, how-find-whats-eating-cpu, how-check-historical-cpu-memory-spikes]
status: draft
---

## Short answer
Check CPU I/O-wait (`%wa`) alongside disk queue depth and latency to confirm whether programs are stalled waiting on storage.
- **Linux:** `vmstat 2 5` and `iostat -xz 2 5` (**macOS:** `iostat -w 2 -c 5`)
- **PowerShell:** `Get-Counter '\PhysicalDisk(_Total)\% Disk Time','\PhysicalDisk(_Total)\Avg. Disk Queue Length','\PhysicalDisk(_Total)\Avg. Disk sec/Transfer' -SampleInterval 2 -MaxSamples 5`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Check CPU I/O wait (`wa`) and processes blocked on uninterruptible disk sleep (`b`) over five 2-second samples on Linux:
   ```bash
   vmstat 2 5
   ```
   > Ignore row 1 (boot average); sustained high `wa` (above ~20%) and non-zero `b` confirm processes are stalled waiting on disk I/O.
2. Check per-disk latency (`r_await`, `w_await`), queue depth (`aqu-sz`) and utilization (`%util`) on Linux:
   ```bash
   iostat -xz 2 5
   ```
   > Ignore the first report (boot average); rising `await` milliseconds (tens or hundreds of ms) alongside high `%util` confirms a storage bottleneck.
3. Inspect the `%Cpu(s)` header line in `top` on Linux to compare user CPU (`us`), idle (`id`) and I/O wait (`wa`):
   ```bash
   top -b -n 1 | head -n 5
   ```
   > Shows whether low `us` is paired with high `wa`.
#### Variations
- Check per-disk transfer throughput on macOS (macOS does not have Linux `vmstat` or `iostat -xz`): `iostat -d -w 2 -c 5`
- List Linux processes currently stuck in uninterruptible disk-wait (`D`) state: `ps -eo pid,user,stat,comm | awk 'NR==1 || $3 ~ /D/'`
#### Gotchas
- `iostat` requires the `sysstat` package on Linux if not already installed; `vmstat` and `top` are pre-installed on nearly all Linux distributions.

### Windows PowerShell
#### Steps
1. Sample total physical disk busy time, average queue length and average transfer latency every 2 seconds:
   ```powershell
   Get-Counter '\PhysicalDisk(_Total)\% Disk Time','\PhysicalDisk(_Total)\Avg. Disk Queue Length','\PhysicalDisk(_Total)\Avg. Disk sec/Transfer' -SampleInterval 2 -MaxSamples 5
   ```
   > Prints 5 live samples; `Avg. Disk sec/Transfer` above `0.02` (20 ms) on an SSD or sustained queue length above `2` per disk indicates I/O contention.
2. Check which physical drive (`0 C:`, `1 D:`, etc.) is carrying the load:
   ```powershell
   Get-Counter '\PhysicalDisk(*)\Avg. Disk Queue Length' -SampleInterval 2 -MaxSamples 3
   ```
   > Breaks out queue depth per individual drive so you can isolate which disk is saturated.
#### Gotchas
- Windows Command Prompt has no built-in per-disk latency summary table like `iostat -xz`; use PowerShell `Get-Counter` or Resource Monitor (`resmon`, Disk tab) to inspect per-process disk I/O on Windows.

## How it works
When a program reads or writes files that are not cached in RAM, the kernel puts its thread to sleep waiting for the storage device to respond. Because waiting threads do not consume CPU cycles, `%CPU` stays low while the system feels sluggish and I/O wait (`wa`) and disk queue depth climb.

## Common mistakes
- **Linux:** Reading row 1 of `vmstat 2 5` or report 1 of `iostat -xz 2 5` as live data; the very first block in both tools is always the cumulative average since the computer booted.
- **Linux:** Assuming `%util` near 100% on a modern NVMe SSD proves saturation by itself; NVMe handles many parallel queues, so check `r_await`/`w_await` latency alongside `%util`.
- **PowerShell:** Reading `Avg. Disk sec/Transfer` as milliseconds instead of seconds (`0.025` seconds equals `25` milliseconds).

## See also
- [iostat](/command/iostat)
- [vmstat](/command/vmstat)
- [top](/command/top)
- [How do I check per-drive read/write throughput, queue depth, and disk latency in real time?](/how/how-measure-disk-read-write-latency)
- [How do I watch memory, swap-in/swap-out activity, and CPU wait states over time to spot thrashing?](/how/how-check-if-system-is-swapping-heavily)
- [My laptop fan is loud and something is eating CPU—how do I find which program is doing it?](/how/how-find-whats-eating-cpu)
