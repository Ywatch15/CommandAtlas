---
slug: how-check-if-system-is-swapping-heavily
question: How do I watch memory, swap-in/swap-out activity, and CPU wait states over time to spot thrashing?
alsoAsked:
- check if linux is swapping heavily vmstat
- spot memory thrashing swap in swap out
- vmstat si and so columns explained
- monitor free RAM and swap activity over time
- why is swap used growing even with free memory
- check page-ins and page-outs on macos vm_stat
- vmstat with timestamps every 2 seconds
category: processes
difficulty: advanced
platforms: [unix]
commands: [vmstat, free]
relatedTasks: [how-check-ram-and-swap-usage, how-find-whats-eating-memory, how-diagnose-slow-computer-with-low-cpu, how-check-historical-cpu-memory-spikes]
status: draft
---

## Short answer
Watch live swap-in (`si`) and swap-out (`so`) rates alongside CPU I/O wait (`wa`) using `vmstat`, because active swapping—not static swap usage—causes thrashing.
- **Linux:** `vmstat -SM -t 2 10` (**macOS:** `vm_stat 2`)

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Stream memory, swap activity and CPU wait states in megabytes with timestamps every 2 seconds on Linux:
   ```bash
   vmstat -SM -t 2 10
   ```
   > Ignore row 1 (boot average); watch `si` (swap-in KB/s) and `so` (swap-out KB/s) alongside `wa` (CPU I/O wait %)—sustained non-zero `si`/`so` with rising `wa` confirms active thrashing.
2. Watch human-readable RAM `available` and `Swap: used` side by side every 2 seconds on Linux:
   ```bash
   free -h -s 2
   ```
   > Shows whether `available` RAM is collapsing toward zero while `Swap: used` climbs (press `Ctrl+C` to stop).
3. On macOS (which uses `vm_stat` instead of Linux `vmstat`), watch live page-ins and page-outs every 2 seconds:
   ```bash
   vm_stat 2
   ```
   > Prints continuous rows of page activity; watch `pageins` and `pageouts` (sustained high `pageouts` indicates memory pressure).
#### Variations
- Check overall swap utilization summary on Linux without streaming: `free -h`
- Check swap allocation and usage on macOS: `sysctl vm.swapusage`
#### Gotchas
- Windows has no `vmstat` or `free` equivalent; the closest built-in PowerShell checks are `Get-Counter '\Memory\Pages/sec' -SampleInterval 2 -MaxSamples 10` and `Get-CimInstance Win32_PageFileUsage`.
- Static non-zero swap usage in `free -h` is often harmless (the kernel may swap out idle background pages once and leave them there); real thrashing shows up as continuous `si` and `so` activity in `vmstat`.

## How it works
When active processes need more physical RAM than is available, the kernel writes inactive memory pages to disk (`so`, swap-out) and reads them back when needed (`si`, swap-in). Because disk access is orders of magnitude slower than RAM, continuous bidirectional paging (`si` and `so` both active) stalls programs and drives up CPU `wa`.

## Common mistakes
- **Linux:** Treating row 1 of `vmstat 2 10` as live swapping; row 1 averages counters since boot, so only rows 2 onward show current activity.
- **Linux:** Assuming any non-zero `Swap: used` in `free -h` means thrashing; always check `vmstat` `si`/`so` rates to see if pages are actively moving in and out right now.

## See also
- [vmstat](/command/vmstat)
- [free](/command/free)
- [How do I check how much memory (RAM) and swap space my computer is currently using?](/how/how-check-ram-and-swap-usage)
- [My computer is slowing down—how do I find which running program is using the most RAM?](/how/how-find-whats-eating-memory)
- [My computer feels frozen even though CPU usage looks low—how do I check if disk I/O is the bottleneck?](/how/how-diagnose-slow-computer-with-low-cpu)
