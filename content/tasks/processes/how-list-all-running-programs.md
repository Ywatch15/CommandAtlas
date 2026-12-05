---
slug: how-list-all-running-programs
question: How do I see a list of every program currently running on my computer?
alsoAsked:
- list all running processes
- see what programs are running right now
- show every active background task in terminal
- ps aux vs ps -ef explained
- list running processes in powershell
- show all running tasks in command prompt cmd
- check active programs without opening task manager
- view running processes and their PIDs
category: processes
difficulty: beginner
platforms: [unix, powershell, cmd]
commands: [ps]
relatedTasks: [how-find-program-pid-by-name, how-filter-processes-by-user, how-see-full-command-of-running-program, how-monitor-system-live-interactively]
status: draft
---

## Short answer
Print a snapshot of every active program and its process ID (PID).
- **Linux and macOS:** `ps aux`
- **PowerShell:** `Get-Process`
- **Command Prompt:** `tasklist`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. List every running process across all users, including background daemons without a terminal:
   ```bash
   ps aux
   ```
   > Prints columns for USER, PID, %CPU, %MEM, VSZ, RSS, STAT, START, TIME and COMMAND.
2. Page through the list so it does not scroll past your terminal buffer:
   ```bash
   ps aux | less
   ```
   > Opens the snapshot in a scrollable viewer; press `/` to search and `q` to quit.
#### Variations
- POSIX format showing parent PIDs (PPID) alongside PIDs: `ps -ef`
- Show only specific columns cleanly: `ps -eo pid,ppid,user,%cpu,%mem,comm`
#### Gotchas
- `ps` captures a single point-in-time snapshot; it does not refresh automatically like `top` or `htop`.

### Windows PowerShell
#### Steps
1. List all running processes on the computer:
   ```powershell
   Get-Process
   ```
   > Prints Handles, NPM(K), PM(K), WS(K), CPU(s), Id (PID), SI and ProcessName sorted alphabetically.
2. Include the owning user name for each process (needs an administrator PowerShell window):
   ```powershell
   Get-Process -IncludeUserName
   ```
   > Adds a UserName column so you can separate your own programs from SYSTEM services.
#### Variations
- Print a compact table of just name, PID and working-set memory: `Get-Process | Select-Object ProcessName, Id, WorkingSet64`
#### Gotchas
- PowerShell maps `ps` as a built-in alias for `Get-Process` on Windows, but it does not accept Unix flags like `ps aux`.

### Windows Command Prompt (cmd)
#### Steps
1. List all running tasks with their image names, PIDs and memory usage:
   ```bat
   tasklist
   ```
   > Prints Image Name, PID, Session Name, Session# and Mem Usage for every active process.
2. Add verbose details including status, user name, cumulative CPU time and window title:
   ```bat
   tasklist /v
   ```
   > Shows extended columns for each process; run as administrator to see user names for elevated and SYSTEM processes.
#### Variations
- Show which Windows services are hosted inside each `svchost.exe` process: `tasklist /svc`
#### Gotchas
- `tasklist` truncates long image names in table view; add `/fo list` to print full field values vertically.

## How it works
The operating system kernel maintains a table of active processes, each identified by a unique numeric PID. Unix `ps` reads that table via `/proc` on Linux or `sysctl` on macOS, while Windows `Get-Process` and `tasklist` query the Windows process manager APIs.

## Common mistakes
- **Linux and macOS:** Running plain `ps` with no flags only shows processes attached to your current terminal window, hiding background services and GUI apps.
- **PowerShell:** Typing `ps aux` expecting Unix output fails because `ps` is an alias for `Get-Process` on Windows.
- **Windows:** Running without administrator privileges hides owner details for `SYSTEM` and other users' processes.

## See also
- [ps](/command/ps)
- [How do I find the process ID (PID) of a specific running program by its name?](/how/how-find-program-pid-by-name)
- [How do I list only the programs running under my own user account (or another specific user)?](/how/how-filter-processes-by-user)
- [How do I watch CPU, memory, and running programs update live with an interactive view I can sort and filter?](/how/how-monitor-system-live-interactively)
