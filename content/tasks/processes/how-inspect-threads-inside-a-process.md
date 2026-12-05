---
slug: how-inspect-threads-inside-a-process
question: A single program is maxing out multiple CPU cores—how do I view the individual threads running inside it?
alsoAsked:
- list threads of a running process by PID
- view per thread CPU usage in top or htop
- ps -L show thread IDs TID linux
- inspect threads of a process on macos ps -M
- list threads inside a process in powershell
- check thread state and CPU time in powershell
- find which thread inside java or python is eating CPU
category: processes
difficulty: advanced
platforms: [unix, powershell]
commands: [ps, top, htop]
relatedTasks: [how-find-whats-eating-cpu, how-monitor-system-live-interactively, how-see-parent-and-child-process-tree]
status: draft
---

## Short answer
Inspect per-thread IDs (`TID` / `Id`), states and CPU time for a single PID so you can pinpoint which worker thread is spinning.
- **Linux:** `top -H -p <PID>` or `ps -L -p <PID> -o pid,tid,%cpu,psr,stat,comm` (**macOS:** `ps -M -p <PID>`)
- **PowerShell:** `(Get-Process -Id <PID>).Threads | Select-Object Id, ThreadState, WaitReason, TotalProcessorTime`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. List every thread inside a specific PID on Linux along with its thread ID (`TID`), `%CPU`, assigned CPU core (`PSR`) and state:
   ```bash
   ps -L -p 18422 -o pid,tid,%cpu,psr,stat,comm --sort=-%cpu
   ```
   > Prints one row per thread inside PID `18422`, ranked from highest to lowest CPU usage.
2. Watch live per-thread CPU usage for that PID in `top` on Linux:
   ```bash
   top -H -p 18422
   ```
   > Switches `top` to thread mode (`-H`) filtered strictly to PID `18422` so you can watch individual thread spikes live (press `q` to quit).
3. Inspect threads for a PID on macOS (BSD `ps` uses `-M` instead of `-L`):
   ```bash
   ps -M -p 18422
   ```
   > Lists each Mach thread inside PID `18422` with its CPU usage, state and accumulated CPU time.
#### Variations
- View threads interactively in `htop` for one PID: `htop -p 18422` (press `H` inside `htop` to toggle userland threads on or off)
- Count how many threads a process currently has on Linux: `ps -o nlwp= -p 18422`
#### Gotchas
- On Linux, `ps -L` uses `TID` (or `LWP`) to identify individual threads; macOS BSD `ps` does not support `-L` or `--sort`—use `ps -M -p <PID>` on macOS.

### Windows PowerShell
#### Steps
1. List all threads inside a specific PID with their thread ID, state, wait reason and processor time:
   ```powershell
   (Get-Process -Id 18422).Threads | Sort-Object TotalProcessorTime -Descending | Select-Object -First 15 Id, ThreadState, WaitReason, TotalProcessorTime, PriorityLevel
   ```
   > Prints the 15 busiest threads inside PID `18422`, showing whether each is `Running`, `Ready` or `Wait` (and why it is waiting).
2. Check the total thread count of the process:
   ```powershell
   (Get-Process -Id 18422).Threads.Count
   ```
   > Outputs the exact number of active threads owned by PID `18422`.
#### Gotchas
- Command Prompt has no built-in command to inspect individual threads inside a process; use PowerShell or Sysinternals Process Explorer on Windows.

## How it works
A process is a container for memory and open handles, while threads are the actual units of execution scheduled onto CPU cores by the kernel. Inspecting per-thread metrics exposes whether one runaway thread is pegging a single core or an entire thread pool is saturated.

## Common mistakes
- **Linux:** Running `kill <TID>` on an individual thread ID returned by `ps -L` or `top -H`; signals sent to a thread group affect the whole process—never try to kill a single worker thread with `kill`.
- **macOS:** Passing Linux `ps -L` or `top -H` on macOS, which fails with invalid option errors; use `ps -M -p <PID>` on macOS.

## See also
- [ps](/command/ps)
- [top](/command/top)
- [htop](/command/htop)
- [My laptop fan is loud and something is eating CPU—how do I find which program is doing it?](/how/how-find-whats-eating-cpu)
- [How do I watch CPU, memory, and running programs update live with an interactive view I can sort and filter?](/how/how-monitor-system-live-interactively)
