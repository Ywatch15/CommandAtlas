---
slug: how-check-ram-and-swap-usage
question: How do I check how much memory (RAM) and swap space my system is using?
alsoAsked:
  - check free RAM in linux terminal
  - free -h command explained
  - why does linux say my RAM is almost full
  - difference between free and available memory linux
  - check swap usage on linux server
  - monitor memory usage live in terminal
  - how much total memory does my linux machine have
category: processes
difficulty: beginner
platforms: [ unix ]
commands: [ free ]
relatedTasks: [ how-find-what-is-eating-cpu-or-ram, how-check-system-uptime-and-load, how-diagnose-oom-killer-and-kernel-errors, how-run-command-repeatedly-and-watch-changes ]
status: draft
---

## Short answer
Run `free -h` and look at the **available** column—not the **free** column—to see how much RAM is actually ready for applications without swapping.

```bash
free -h
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Display RAM and swap usage in human-readable units (MiB/GiB):
   ```bash
   free -h
   ```
   > Prints two rows (`Mem:` and `Swap:`) with columns for `total`, `used`, `free`, `shared`, `buff/cache`, and `available`.

2. Watch memory and swap usage update every 2 seconds while testing a workload:
   ```bash
   free -h -s 2
   ```
   > Refreshes the memory table every 2 seconds until you press `Ctrl+C`.

3. Inspect detailed kernel memory breakdown when diagnosing heavy cache or slab usage:
   ```bash
   head -n 10 /proc/meminfo
   ```
   > Prints raw kernel counters including `MemTotal`, `MemFree`, `MemAvailable`, `Buffers`, and `Cached` in kilobytes.

#### Variations
- Display values strictly in mebibytes (`MiB`) for scripting or consistent comparison: `free -m`
- Include a combined `Total:` row summing RAM and swap together: `free -ht`
- Separate `buffers` and `cache` into distinct columns (wide output): `free -hw`
- Check memory usage on macOS (macOS does not include `free`): `vm_stat` or `top -l 1 | grep PhysMem`

## How it works
`free` reads `/proc/meminfo` directly from the Linux kernel. Because Linux intentionally uses idle RAM for disk page caches (`buff/cache`) to speed up file reads and instantly reclaims that memory when programs need it, the `available` column estimates how much RAM new processes can allocate immediately without dipping into swap.

## Common mistakes
- **Linux and macOS:** Panicking because the `free` column looks close to zero; on a healthy Linux server, Linux fills spare RAM with `buff/cache`. Always judge headroom by the `available` column and watch whether `Swap: used` is climbing rapidly.
- **Linux and macOS:** Confusing SI gigabytes (`GB`, base 1000) with binary gibibytes (`Gi`, base 1024); `free -h` prints binary `Gi`/`Mi` by default, while `free -h --si` switches to base-1000 units.
- **Linux and macOS:** Running `free -h` on macOS and getting `command not found`; `free` is part of Linux `procps`, so use `vm_stat` or `memory_pressure` on macOS.

## See also
- [free](/command/free)
- [My server is sluggish—how do I find which process is eating all my CPU or RAM right now?](/how/how-find-what-is-eating-cpu-or-ram)
- [My process vanished suddenly—how do I check kernel logs to see if the OOM killer or a hardware error killed it?](/how/how-diagnose-oom-killer-and-kernel-errors)
- [How do I check how long the server has been running and whether CPU load average is overloaded?](/how/how-check-system-uptime-and-load)
