---
slug: how-lower-priority-of-already-running-program
question: I already started a heavy job and it is slowing everything down—how do I lower its CPU priority without restarting it?
alsoAsked:
- change priority of running process renice
- lower cpu priority of already running program
- renice +10 pid linux
- change process priority in powershell
- slow down cpu usage of running job without restart
category: processes
difficulty: intermediate
platforms: [unix, powershell]
commands: [renice, pgrep, ps]
relatedTasks: [how-run-heavy-task-at-low-priority, how-filter-processes-by-user, how-pause-and-resume-running-process]
status: draft
---

## Short answer
Adjust the niceness or priority class of a live process by its PID without stopping it.
- **Linux and macOS:** `renice -n 10 -p <PID>`
- **PowerShell:** `(Get-Process -Id <PID>).PriorityClass = "BelowNormal"`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Find the PID of the running job with `pgrep` or `ps`:
   ```bash
   pgrep -a "<pattern>"
   ```
   > Prints matching PIDs and command lines so you target the right process.
2. Lower its priority by setting a positive niceness value with `renice`:
   ```bash
   renice -n 10 -p <PID>
   ```
   > Updates the process niceness to `10` and prints the old and new priority values.
3. Verify the updated `NI` value with `ps`:
   ```bash
   ps -o pid,ni,comm -p <PID>
   ```
   > Displays the PID, new `NI` value (`10`), and command name.
#### Variations
- Change priority for all processes owned by a user: `renice -n 10 -u <username>`
- Check current niceness with `ps -eo pid,ni,comm` before choosing a value.
#### Gotchas
- Lowering niceness (making the number smaller/more negative to raise priority) typically requires root or elevated privileges, whereas raising niceness (lowering priority) for your own process generally works.

### Windows PowerShell
#### Steps
1. Locate the process ID using `Get-Process`:
   ```powershell
   Get-Process -Name "<process-name>" | Select-Object Id, ProcessName, PriorityClass
   ```
   > Prints the matching process ID, name, and current `PriorityClass`.
2. Set `PriorityClass` to `BelowNormal` (or `Idle`):
   ```powershell
   (Get-Process -Id <PID>).PriorityClass = "BelowNormal"
   ```
   > Lowers the running process's CPU priority class without restarting it.
3. Confirm the new priority class:
   ```powershell
   (Get-Process -Id <PID>).PriorityClass
   ```
   > Outputs `BelowNormal`.
#### Variations
- `pwsh` also runs on Linux and macOS, though `PriorityClass` property assignment is a Windows process feature.
- Use `"Idle"` instead of `"BelowNormal"` for the lowest priority class.
#### Gotchas
- Setting `PriorityClass` can fail if the process exits mid-command or if access is denied.

## How it works
The OS scheduler updates the target process's scheduling weight or priority class on the fly, affecting future CPU time-slice allocation without interrupting the process's execution state.

## Common mistakes
- **Linux and macOS:** Passing a command name instead of `-p <PID>` or `-u <username>` when `renice` expects target selectors.
- **PowerShell:** Assuming lowering CPU priority alone stops disk I/O or memory pressure if the bottleneck is disk or RAM rather than CPU.

## See also
- [renice](/command/renice)
- [pgrep](/command/pgrep)
- [ps](/command/ps)
- [How do I start a heavy backup, build, or video conversion at low CPU priority so my computer stays responsive?](/how/how-run-heavy-task-at-low-priority)
- [How do I temporarily freeze a runaway or noisy program and resume it later without killing it?](/how/how-pause-and-resume-running-process)
