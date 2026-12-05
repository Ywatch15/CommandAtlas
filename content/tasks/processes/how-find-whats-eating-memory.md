---
slug: how-find-whats-eating-memory
question: My computer is slowing down—how do I find which running program is using the most RAM?
alsoAsked:
- find which program is using the most memory
- what is eating all my RAM
- sort processes by memory usage linux macos
- find top RAM consuming processes in powershell
- check programs using high memory in command prompt cmd
- top command sort by memory
- ps aux sort by memory percentage
category: processes
difficulty: beginner
platforms: [unix, powershell, cmd]
commands: [top, htop, ps]
relatedTasks: [how-check-ram-and-swap-usage, how-find-whats-eating-cpu, how-monitor-system-live-interactively, how-close-frozen-program-safely]
status: draft
---

## Short answer
Rank active processes by physical memory usage to find the biggest RAM consumers.
- **Linux:** `ps aux --sort=-%mem | head -n 11` (**macOS:** `ps aux -m | head -n 11`)
- **PowerShell:** `Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 10 Name, Id, @{N='RAM_MB';E={[math]::Round($_.WorkingSet64/1MB,1)}}`
- **Command Prompt:** `tasklist /fi "memusage gt 100000"`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Print the top 10 RAM consumers on Linux:
   ```bash
   ps aux --sort=-%mem | head -n 11
   ```
   > Prints the header row plus the 10 processes holding the highest percentage of physical RAM (`%MEM` and `RSS` in KB).
2. Print the top 10 RAM consumers on macOS (BSD `ps` uses `-m` instead of `--sort`):
   ```bash
   ps aux -m | head -n 11
   ```
   > Prints the header row plus the 10 heaviest memory users on macOS.
3. Watch memory consumers live with `top`:
   ```bash
   top -o %MEM
   ```
   > Launches `top` sorted by memory on Linux (on macOS, run `top -o mem`; press `q` to quit).
#### Variations
- Open `htop` and press `F6`, then choose `PERCENT_MEM` (or press `M`) to watch and filter memory hogs interactively: `htop`
#### Gotchas
- Judge real RAM usage by `RSS` (resident physical memory) and `%MEM`, not `VSZ` (virtual address space, which includes unallocated reservations and shared libraries).

### Windows PowerShell
#### Steps
1. List the 10 processes using the most physical RAM (working set) in megabytes:
   ```powershell
   Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 10 ProcessName, Id, @{Name='RAM_MB';Expression={[math]::Round($_.WorkingSet64 / 1MB, 1)}}
   ```
   > Prints the top 10 processes ranked by physical memory currently resident in RAM.
2. Group multi-process apps (like Chrome, Edge or VS Code) to see total RAM per application name:
   ```powershell
   Get-Process | Group-Object ProcessName | Select-Object Name, Count, @{Name='TotalRAM_MB';Expression={[math]::Round(($_.Group | Measure-Object WorkingSet64 -Sum).Sum / 1MB, 1)}} | Sort-Object TotalRAM_MB -Descending | Select-Object -First 10
   ```
   > Combines all helper processes sharing the same name so browser tabs do not hide their combined memory footprint.
#### Gotchas
- `WorkingSet64` measures physical RAM in use by a process (including shared DLLs), while `PrivateMemorySize64` shows private committed bytes not shared with other processes.

### Windows Command Prompt (cmd)
#### Steps
1. List every process using more than 100 MB (100,000 KB) of memory:
   ```bat
   tasklist /fi "memusage gt 100000"
   ```
   > Filters out small background tasks and prints only processes exceeding 100 MB along with their PID and exact Mem Usage in KB.
2. Raise the threshold (for example, to 500 MB) if the list is still long:
   ```bat
   tasklist /fi "memusage gt 500000"
   ```
   > Narrows the output to the heaviest processes on the machine.
#### Gotchas
- `tasklist` has no built-in numeric sort flag for `Mem Usage`; filtering with `/fi "memusage gt <KB>"` is the built-in way to isolate memory hogs in Command Prompt.

## How it works
Each process holds a resident set of physical RAM pages (`RSS` on Unix, `WorkingSet` on Windows) tracked by the kernel's virtual memory manager. Sorting or filtering by that counter reveals which application is holding physical RAM and pushing other workloads into swap.

## Common mistakes
- **Linux and macOS:** Sorting by `VSZ` instead of `RSS`/`%MEM` and blaming a program that only reserved virtual address space without actually consuming physical RAM.
- **Windows:** Looking only at individual browser tab PIDs in `Get-Process` or `tasklist` and missing that 25 separate `chrome` processes add up to gigabytes together.

## See also
- [top](/command/top)
- [htop](/command/htop)
- [ps](/command/ps)
- [How do I check how much memory (RAM) and swap space my computer is currently using?](/how/how-check-ram-and-swap-usage)
- [My laptop fan is loud and something is eating CPU—how do I find which program is doing it?](/how/how-find-whats-eating-cpu)
- [A program won't close—how do I stop it cleanly before resorting to a force-kill?](/how/how-close-frozen-program-safely)
