---
slug: how-find-whats-eating-cpu
question: My laptop fan is loud and something is eating CPU—how do I find which program is doing it?
alsoAsked:
- find what is using high CPU
- laptop fan spinning fast check CPU hogs
- top CPU consuming processes in terminal
- sort processes by CPU usage linux macos
- find highest CPU process in powershell
- check high CPU programs in command prompt cmd
- why is my computer hot and slow CPU check
- ps sort by cpu percentage
category: processes
difficulty: beginner
platforms: [unix, powershell, cmd]
commands: [top, htop, ps]
relatedTasks: [how-find-whats-eating-memory, how-monitor-system-live-interactively, how-close-frozen-program-safely, how-diagnose-slow-computer-with-low-cpu]
status: draft
---

## Short answer
Sort active processes by CPU usage to spot the top consumer right away.
- **Linux and macOS:** `top` (press `P` on Linux, or `o` then `cpu` on macOS)
- **PowerShell:** `Get-Process | Sort-Object CPU -Descending | Select-Object -First 10 Name, Id, CPU`
- **Command Prompt:** `tasklist /v /fi "cputime gt 00:05:00"`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Open `top` to watch live per-process CPU usage:
   ```bash
   top
   ```
   > Displays a refreshing table sorted by CPU% by default; press `q` to quit.
2. Grab a one-shot list of the top 10 CPU consumers on Linux:
   ```bash
   ps aux --sort=-%cpu | head -n 11
   ```
   > Prints the header plus the 10 processes with the highest average CPU usage.
3. Grab the same one-shot list on macOS (BSD `ps` uses `-r` instead of `--sort`):
   ```bash
   ps aux -r | head -n 11
   ```
   > Prints the header plus the top 10 CPU-consuming processes on macOS.
#### Variations
- Use `htop` if installed for a colorized, searchable live CPU view with per-core meters: `htop`
- Take a live one-sample `top` snapshot on Linux (more accurate for sudden spikes than `ps`): `top -b -n 1 -o %CPU | head -n 20`
#### Gotchas
- `ps` reports `%CPU` averaged over a process's entire lifetime, so a long-running app that only started spiking 20 seconds ago can rank lower in `ps` than in live `top` or `htop`.

### Windows PowerShell
#### Steps
1. List the 10 processes with the highest cumulative CPU time in seconds:
   ```powershell
   Get-Process | Sort-Object CPU -Descending | Select-Object -First 10 Name, Id, CPU
   ```
   > Shows the heaviest CPU users since startup; `CPU` is total processor seconds consumed, not instantaneous percentage.
2. Sample live instantaneous CPU percentage per process over one second:
   ```powershell
   Get-Counter '\Process(*)\% Processor Time' | Select-Object -ExpandProperty CounterSamples | Where-Object {$_.InstanceName -notin '_total','idle'} | Sort-Object CookedValue -Descending | Select-Object -First 10 InstanceName, @{Name='CPU_Pct';Expression={[math]::Round($_.CookedValue,1)}}
   ```
   > Reports real-time processor time percentage per process instance (values can exceed 100 on multi-core CPUs).
#### Gotchas
- Sorting `Get-Process` by `CPU` highlights long-lived programs like browsers even if they are currently idle; use `Get-Counter` when catching a brand-new spike.

### Windows Command Prompt (cmd)
#### Steps
1. Filter running tasks that have accumulated more than 5 minutes of CPU time:
   ```bat
   tasklist /v /fi "cputime gt 00:05:00"
   ```
   > Lists long-running CPU-heavy tasks along with their PID and cumulative CPU Time (`hh:mm:ss`).
2. Watch overall live system CPU utilization percentage every second:
   ```bat
   typeperf "\Processor(_Total)\% Processor Time" -sc 5
   ```
   > Prints 5 live one-second samples of total CPU load so you can confirm whether CPU is actually saturated.
#### Gotchas
- Command Prompt has no built-in live per-process CPU% sorter like `top`; use PowerShell's `Get-Counter` or Task Manager when you need real-time per-process CPU percentages on Windows.

## How it works
The kernel tracks how many CPU clock ticks each process executes across cores. Live tools (`top`, `htop`, `Get-Counter`) measure the change in ticks between two short intervals to show current CPU%, while snapshot tools (`ps`, `Get-Process`, `tasklist /v`) report lifetime totals or averages.

## Common mistakes
- **Linux and macOS:** Assuming a `%CPU` over 100% is a bug; on a multi-core computer, a multi-threaded program can use up to `100% × number of cores` (for example, 400% on a 4-core CPU).
- **PowerShell:** Mistaking the `CPU` column in `Get-Process` for live CPU percentage; it is total CPU seconds used since the process started.
- **Linux and macOS:** Passing `--sort=-%cpu` to `ps` on macOS, which fails with an invalid option error; use `ps aux -r` on macOS.

## See also
- [top](/command/top)
- [htop](/command/htop)
- [ps](/command/ps)
- [My computer is slowing down—how do I find which running program is using the most RAM?](/how/how-find-whats-eating-memory)
- [A program won't close—how do I stop it cleanly before resorting to a force-kill?](/how/how-close-frozen-program-safely)
- [My computer feels frozen even though CPU usage looks low—how do I check if disk I/O is the bottleneck?](/how/how-diagnose-slow-computer-with-low-cpu)
