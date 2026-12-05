---
slug: how-run-heavy-task-at-low-priority
question: How do I start a heavy backup, build, or video conversion at low CPU priority so my computer stays responsive?
alsoAsked:
- run command with low cpu priority nice
- start heavy script with lower priority
- nice -n 10 command linux
- run process at low priority powershell
- start low priority task cmd
category: processes
difficulty: intermediate
platforms: [unix, powershell, cmd]
commands: [nice]
relatedTasks: [how-lower-priority-of-already-running-program, how-keep-program-running-after-closing-terminal]
status: draft
---

## Short answer
Launch the command with a lower CPU scheduling priority so interactive tasks keep responsiveness.
- **Linux and macOS:** `nice -n 10 <command>`
- **PowerShell:** `Start-Process -FilePath "<command>" -ArgumentList "<args>"` (then adjust priority via process properties or `Process.PriorityClass`)
- **Command Prompt:** `start /LOW "<title>" <command>`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Run a CPU-heavy command at a positive niceness value (`10`):
   ```bash
   nice -n 10 <command>
   ```
   > Starts `<command>` with niceness `10` (on a typical `-20` to `19` scale where higher values mean lower priority) and runs it to completion.
2. Confirm the running process's niceness (`NI`) value:
   ```bash
   ps -o pid,ni,comm -p <PID>
   ```
   > Prints `PID`, niceness `NI`, and command name.
#### Variations
- Use a higher niceness value such as `15` for even lower CPU priority under heavy load: `nice -n 15 <command>`
- Combine with `nohup` for long background jobs: `nohup nice -n 10 <command> > job.log 2>&1 &`
#### Gotchas
- On macOS (BSD `nice`), niceness ranges from `-20` to `20`; negative values require root/elevated privileges.

### Windows PowerShell
#### Steps
1. Start the target program with `Start-Process`:
   ```powershell
   $p = Start-Process -FilePath "<executable>" -PassThru
   ```
   > Launches `<executable>` and stores the process object in `$p` with its `Id`.
2. Lower the process's `PriorityClass` to `BelowNormal` or `Idle` if permitted:
   ```powershell
   $p.PriorityClass = [System.Diagnostics.ProcessPriorityClass]::BelowNormal
   ```
   > Sets the process priority class to `BelowNormal` so foreground tasks receive higher CPU preference.
#### Variations
- `pwsh` also runs on Linux and macOS, though Windows `ProcessPriorityClass` scheduling applies on Windows.
- Use `[System.Diagnostics.ProcessPriorityClass]::Idle` for the lowest priority class.
#### Gotchas
- Setting `PriorityClass` can throw an exception if the process has already exited or the OS denies the change for a protected process.

### Windows Command Prompt (cmd)
#### Steps
1. Start the command in a new window with `/LOW` priority:
   ```bat
   start /LOW "Heavy Task" <command>
   ```
   > Opens a new `cmd` window titled `"Heavy Task"` and runs `<command>` in the `LOW` (idle) priority class.
2. Verify the running process in `tasklist`:
   ```bat
   tasklist /FI "IMAGENAME eq <process.exe>"
   ```
   > Lists matching running processes and their PIDs.
#### Variations
- Use `/BELOWNORMAL` instead of `/LOW` when you want a moderate reduction rather than the lowest priority class.
- Quote the window title argument in `start /LOW "Title" ...` because `start` treats the first quoted string as the window title.
#### Gotchas
- `/LOW` sets a very low priority class and can make background work take noticeably longer while heavy tasks run.

## How it works
CPU schedulers use priority or niceness weights to decide which runnable thread gets CPU time slices when cores are busy. Lower-priority tasks yield CPU time more readily to higher-priority or interactive tasks.

## Common mistakes
- **Linux and macOS:** Confusing higher `nice` numbers with higher priority—on Unix, a higher `NI` value (`10` or `15`) means *lower* priority.
- **Command Prompt:** Forgetting the window title string after `start /LOW`, which causes `start` to treat your command name as the window title.

## See also
- [nice](/command/nice)
- [How do I already started a heavy job and it is slowing everything down—how do I lower its CPU priority without restarting it?](/how/how-lower-priority-of-already-running-program)
- [My long-running script stops the moment I close my terminal—how do I keep it running in the background?](/how/how-keep-program-running-after-closing-terminal)
