---
slug: how-check-ram-and-swap-usage
question: How do I check how much memory (RAM) and swap space my computer is currently using?
alsoAsked:
- check free RAM and swap usage
- how much memory is my computer using right now
- free -h command explained available vs free
- check RAM and pagefile usage in powershell
- check memory usage in command prompt cmd
- why does linux say my RAM is almost full
- check total and available RAM on macos terminal
category: processes
difficulty: beginner
platforms: [unix, powershell, cmd]
commands: [free, top]
relatedTasks: [how-find-whats-eating-memory, how-check-if-system-is-swapping-heavily, how-monitor-system-live-interactively]
status: draft
---

## Short answer
Inspect physical RAM and swap/pagefile usage to see how much memory is actually available for programs.
- **Linux:** `free -h` (**macOS:** `top -l 1 | grep PhysMem`)
- **PowerShell:** `Get-CimInstance Win32_OperatingSystem | Select-Object TotalVisibleMemorySize, FreePhysicalMemory`
- **Command Prompt:** `systeminfo | findstr /C:"Physical Memory" /C:"Virtual Memory"`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Check RAM and swap in human-readable units on Linux:
   ```bash
   free -h
   ```
   > Prints `Mem:` and `Swap:` rows with total, used, free, shared, buff/cache and available; judge real headroom by the `available` column.
2. Watch memory and swap refresh every 2 seconds on Linux:
   ```bash
   free -h -s 2
   ```
   > Updates the memory table continuously until you press `Ctrl+C`.
3. Check physical memory and swap on macOS (macOS does not ship `free`):
   ```bash
   top -l 1 | grep PhysMem && sysctl vm.swapusage
   ```
   > Prints used/unused physical RAM alongside total, used and free swap space on macOS.
#### Variations
- Show values in MiB with a combined RAM + swap total row on Linux: `free -mt`
#### Gotchas
- On Linux, a low `free` number is normal because the kernel uses spare RAM for disk cache (`buff/cache`) and instantly reclaims it when apps need memory; look at `available` instead.

### Windows PowerShell
#### Steps
1. Display total and free physical RAM in gigabytes:
   ```powershell
   Get-CimInstance Win32_OperatingSystem | Select-Object @{Name='TotalRAM_GB';Expression={[math]::Round($_.TotalVisibleMemorySize/1MB,2)}}, @{Name='FreeRAM_GB';Expression={[math]::Round($_.FreePhysicalMemory/1MB,2)}}
   ```
   > Queries `Win32_OperatingSystem` (whose raw values are in KB) and prints readable total and available RAM in GB.
2. Check Windows pagefile (swap) allocation and current usage in megabytes:
   ```powershell
   Get-CimInstance Win32_PageFileUsage | Select-Object Name, AllocatedBaseSize, CurrentUsage, PeakUsage
   ```
   > Prints each `pagefile.sys` path alongside its allocated size, current usage and peak usage in MB.
#### Gotchas
- `TotalVisibleMemorySize` and `FreePhysicalMemory` are reported in kilobytes (so dividing by `1MB`—which is `1048576`—converts KB to GB), whereas `Win32_PageFileUsage` reports megabytes directly.

### Windows Command Prompt (cmd)
#### Steps
1. Print physical and virtual memory totals from `systeminfo`:
   ```bat
   systeminfo | findstr /C:"Total Physical Memory" /C:"Available Physical Memory" /C:"Virtual Memory"
   ```
   > Prints total and available physical RAM plus virtual memory (RAM + pagefile) max, available and in-use totals in MB.
#### Gotchas
- `systeminfo` takes several seconds to gather full OS details before printing. Older guides recommend `wmic OS get FreePhysicalMemory`, but `wmic` is deprecated and removed from newer Windows 11 builds.

## How it works
Operating systems manage both physical RAM and disk-backed overflow space (swap on Unix, `pagefile.sys` on Windows). Linux `free` reads live kernel counters from `/proc/meminfo`, macOS `top` and `sysctl` query Mach VM statistics, and Windows CIM (`Win32_OperatingSystem` / `Win32_PageFileUsage`) and `systeminfo` query the Windows memory manager.

## Common mistakes
- **Linux:** Panicking when the `free` column in `free -h` is close to zero; Linux intentionally fills unused RAM with disk cache (`buff/cache`), so check `available` and whether `Swap: used` is climbing.
- **macOS:** Running `free -h` and getting `command not found`; use `top -l 1 | grep PhysMem` and `sysctl vm.swapusage` on macOS.
- **Windows:** Using `wmic` in new scripts; `wmic` is deprecated and missing on modern Windows 11 installations, so use `Get-CimInstance` in PowerShell or `systeminfo` in cmd.

## See also
- [free](/command/free)
- [top](/command/top)
- [My computer is slowing down—how do I find which running program is using the most RAM?](/how/how-find-whats-eating-memory)
- [How do I watch memory, swap-in/swap-out activity, and CPU wait states over time to spot thrashing?](/how/how-check-if-system-is-swapping-heavily)
