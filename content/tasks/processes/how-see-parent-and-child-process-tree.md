---
slug: how-see-parent-and-child-process-tree
question: How do I see which parent program spawned a background process and view the full process tree?
alsoAsked:
- view process tree in linux
- find parent process id of a running program
- pstree and ps parent child processes
- show child processes of a pid powershell
- check parent process in powershell
category: processes
difficulty: intermediate
platforms: [unix, powershell]
commands: [pstree, ps]
relatedTasks: [how-keep-program-running-after-closing-terminal, how-check-how-long-process-has-been-running, how-filter-processes-by-user]
status: draft
---

## Short answer
Inspect parent-child relationships using process tree or parent-PID (`PPID`) fields.
- **Linux and macOS:** `pstree -p` (or `ps -ef` on systems without `pstree`)
- **PowerShell:** `Get-CimInstance -ClassName Win32_Process | Select-Object ProcessId, ParentProcessId, Name`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. View the process hierarchy with PIDs:
   ```bash
   pstree -p
   ```
   > Prints an indented tree of processes with each process ID in parentheses; if `pstree` is not installed, use `ps -ef`.
2. Look up a specific process and its parent PID (`PPID`) with `ps`:
   ```bash
   ps -o pid,ppid,comm -p <PID>
   ```
   > Prints `PID`, `PPID`, and command name (`comm`) for `<PID>`.
#### Variations
- On macOS (BSD `ps`), format PID, PPID, and command with: `ps -o pid,ppid,comm -p <PID>`
- Filter `ps -ef` output by name or PID using `grep` to trace a spawned worker back to its parent shell or service.
#### Gotchas
- `pstree` is not installed by default on all minimal Linux distributions or macOS; fall back to `ps` when `pstree` is unavailable.

### Windows PowerShell
#### Steps
1. List processes with their `ProcessId` and `ParentProcessId`:
   ```powershell
   Get-CimInstance -ClassName Win32_Process | Select-Object ProcessId, ParentProcessId, Name
   ```
   > Prints a table of running processes showing each process's ID, its parent process ID, and executable name.
2. Filter to a specific parent ID to see its child processes:
   ```powershell
   Get-CimInstance -ClassName Win32_Process -Filter "ParentProcessId = <PPID>" | Select-Object ProcessId, Name, CommandLine
   ```
   > Returns child processes spawned by `<PPID>` along with their command lines.
#### Variations
- `pwsh` also runs on Linux and macOS, though `Win32_Process` via `Get-CimInstance` is a Windows CIM class.
- Inspect a single process's parent ID by name: `Get-CimInstance -ClassName Win32_Process -Filter "Name = 'pwsh.exe'" | Select-Object ProcessId, ParentProcessId, Name`.
#### Gotchas
- Standard `Get-Process` does not include `ParentProcessId`; query `Win32_Process` with `Get-CimInstance` to see parent IDs.

## How it works
Every process on Unix and Windows is created from an existing process (except the initial kernel/system root), recording a parent process ID (`PPID` / `ParentProcessId`). Tree and table queries walk these IDs to reconstruct which program launched a child process.

## Common mistakes
- **Linux and macOS:** Assuming `pstree` exists everywhere without checking `ps -ef` as a fallback.
- **PowerShell:** Expecting `Get-Process` alone to display parent PIDs instead of querying `Win32_Process`.

## See also
- [pstree](/command/pstree)
- [ps](/command/ps)
- [How do I check when a running program started and how long it has been active?](/how/how-check-how-long-process-has-been-running)
- [How do I list only the programs running under my own user account (or another specific user)?](/how/how-filter-processes-by-user)
