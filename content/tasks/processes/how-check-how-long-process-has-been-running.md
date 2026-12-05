---
slug: how-check-how-long-process-has-been-running
question: How do I check when a running program started and how long it has been active?
alsoAsked:
- how long has a process been running linux
- check process start time and elapsed time ps
- process uptime in linux and macos
- check when a process started powershell
- elapsed time of running process
category: processes
difficulty: intermediate
platforms: [unix, powershell]
commands: [ps]
relatedTasks: [how-see-parent-and-child-process-tree, how-filter-processes-by-user, how-keep-program-running-after-closing-terminal]
status: draft
---

## Short answer
Query process start and elapsed time fields from the process table.
- **Linux and macOS:** `ps -o pid,etime,lstart,comm -p <PID>`
- **PowerShell:** `Get-Process -Id <PID> | Select-Object Id, ProcessName, StartTime`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Show elapsed time (`etime`), start timestamp (`lstart`), and command for a PID:
   ```bash
   ps -o pid,etime,lstart,comm -p <PID>
   ```
   > Prints `PID`, elapsed time (`[[dd-]hh:]mm:ss`), full start date/time (`lstart`), and command name (`comm`).
2. List start/elapsed info for all matching processes by name:
   ```bash
   ps -eo pid,etime,comm | grep "<process-name>"
   ```
   > Shows PID, elapsed runtime, and command for matching processes.
#### Variations
- On Linux `ps` (`procps`), `etimes` prints elapsed time in total seconds for scripting: `ps -o etimes= -p <PID>`
- Check start time across all processes with `ps -ef` (shows `STIME` / `START`).
#### Gotchas
- `etime` formats as `mm:ss`, `hh:mm:ss`, or `dd-hh:mm:ss` depending on how long the process has run, so parse carefully in scripts.

### Windows PowerShell
#### Steps
1. Check when a process started using `StartTime`:
   ```powershell
   Get-Process -Id <PID> | Select-Object Id, ProcessName, StartTime
   ```
   > Prints the process ID, name, and `StartTime` timestamp.
2. Compute how long the process has been running by subtracting `StartTime` from `(Get-Date)`:
   ```powershell
   (Get-Date) - (Get-Process -Id <PID>).StartTime
   ```
   > Returns a `TimeSpan` showing days, hours, minutes, seconds, and milliseconds elapsed since start.
#### Variations
- `pwsh` also runs on Linux and macOS, and `Get-Process` works across platforms where supported.
- Check start times for all processes matching a name: `Get-Process -Name "<name>" | Select-Object Id, StartTime`
#### Gotchas
- Accessing `.StartTime` on a system or protected process without sufficient privileges can throw an "Access is denied" error.

## How it works
The kernel records each process's creation time when it is spawned. `ps` reads process accounting/procfs fields to compute elapsed wall-clock time (`etime`) and start time (`lstart`), while PowerShell reads `StartTime` from the process object.

## Common mistakes
- **Linux and macOS:** Confusing `TIME` / `CPUTIME` (cumulative CPU time consumed) with wall-clock elapsed time (`etime`) since the process started.
- **PowerShell:** Passing a process name with multiple instances to `.StartTime` without indexing or looping, which can return an array or fail on a single property access.

## See also
- [ps](/command/ps)
- [How do I see which parent program spawned a background process and view the full process tree?](/how/how-see-parent-and-child-process-tree)
- [How do I list only the programs running under my own user account (or another specific user)?](/how/how-filter-processes-by-user)
