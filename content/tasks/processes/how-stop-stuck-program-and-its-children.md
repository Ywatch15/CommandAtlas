---
slug: how-stop-stuck-program-and-its-children
question: Stopping a parent script left orphan child processes still running—how do I find and stop the whole process group?
alsoAsked:
- kill parent process and all child processes
- stop orphan child processes left behind by script
- kill entire process group PGID linux macos
- pkill -P stop children of parent PID
- stop process tree in powershell
- kill parent and child processes in powershell
- pstree find child PIDs before killing
category: processes
difficulty: intermediate
platforms: [unix, powershell]
commands: [pstree, pkill, kill]
relatedTasks: [how-see-parent-and-child-process-tree, how-close-frozen-program-safely, how-force-kill-stuck-process, how-preview-processes-before-pkill]
status: draft
---

## Short answer
Inspect the process tree or process group ID (PGID) first, then signal the entire group or tree so child workers stop together with their parent.
- **Linux and macOS:** `ps -o pid,pgid,ppid,comm -p <PID>` then `kill -- -<PGID>`
- **PowerShell:** `Get-CimInstance Win32_Process -Filter "ParentProcessId = <PID>"` then `taskkill /PID <PID> /T`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Inspect the parent process and every child it spawned:
   ```bash
   pstree -p 12345
   ```
   > Displays the process hierarchy rooted at PID `12345` with every child PID in parentheses (on macOS, install `pstree` via Homebrew or run `ps -ef | awk '$3 == 12345'`).
2. Check the process group ID (`PGID`) and preview every member of that group before signaling it:
   ```bash
   ps -o pid,pgid,ppid,comm -p 12345
   ```
   > Shows the `PGID` in column 2; verify all members of that group on Linux with `ps -o pid,pgid,comm -g <PGID>` (on macOS, check `ps -eo pid,pgid,comm | awk '$2 == <PGID>'`).
3. Send a graceful `SIGTERM` to the entire process group (note the leading minus sign before the PGID):
   ```bash
   kill -TERM -- -12345
   ```
   > Delivers `SIGTERM` to every process sharing PGID `12345`; if any child refuses to exit after several seconds, verify it is still listed and escalate to `kill -9 -- -12345`.
#### Variations
- Stop only the direct child processes of a specific parent PID without killing the parent itself: `pkill -P 12345`
- Preview direct children before running `pkill -P`: `pgrep -l -P 12345`
#### Gotchas
- **Warning:** Always confirm the `PGID` does not match your interactive shell's own process group (`ps -o pid,pgid,comm -p $$`) before running `kill -- -<PGID>`, or you will terminate your own terminal session.
- If a child called `setsid` to start a new session, it has its own PGID and must be stopped by its own PID or PGID.

### Windows PowerShell
#### Steps
1. List all direct child processes spawned by a parent PID before stopping anything:
   ```powershell
   Get-CimInstance Win32_Process -Filter "ParentProcessId = 12345" | Select-Object ProcessId, Name, CommandLine
   ```
   > Prints each child process ID, executable name and full command line belonging to parent PID `12345`.
2. Send a graceful stop request to the parent and its entire child tree using Windows' built-in `taskkill /T`:
   ```powershell
   taskkill /PID 12345 /T
   ```
   > Signals PID `12345` and all child processes it started to close cleanly; if they remain hung, confirm they are still running and add `/F` (`taskkill /F /T /PID 12345`).
#### Variations
- Preview stopping specific child PIDs directly in PowerShell before terminating them: `Stop-Process -Id 23456, 23457 -WhatIf`
#### Gotchas
- **Warning:** `taskkill /F /T` force-terminates the parent and every descendant immediately without saving open files; always inspect children with `Get-CimInstance` and try `taskkill /PID <PID> /T` without `/F` first.
- If the parent process already exited, its orphaned children still hold the old `ParentProcessId` value until Windows reuses that PID, so `Get-CimInstance` can still find them by the former parent's ID.

## How it works
Unix groups related processes launched by a job under a shared process group ID (`PGID`), allowing `kill` with a negative PID (`-<PGID>`) to signal all group members atomically. Windows tracks parent-child links via `ParentProcessId` in the process table, which `taskkill /T` traverses to terminate an entire process tree.

## Common mistakes
- **Linux and macOS:** Running `kill -12345` without `--` (or without `-TERM`), which causes `kill` to parse `-12345` as an invalid signal name instead of a negative process group ID; always write `kill -TERM -- -12345`.
- **Linux and macOS:** Running `kill -9 <parent-PID>` first and leaving background children orphaned under PID 1 (`init`/`systemd`); always inspect the tree and signal the group or children cleanly.
- **PowerShell:** Running `Stop-Process -Id 12345` expecting it to stop child processes automatically; `Stop-Process` only stops the specified PID, not its descendants.

## See also
- [pstree](/command/pstree)
- [pkill](/command/pkill)
- [kill](/command/kill)
- [How do I see which parent program spawned a background process and view the full process tree?](/how/how-see-parent-and-child-process-tree)
- [A program won't close—how do I stop it cleanly before resorting to a force-kill?](/how/how-close-frozen-program-safely)
- [I am afraid of killing the wrong thing by name—how do I preview exact matches before running a name-based kill?](/how/how-preview-processes-before-pkill)
