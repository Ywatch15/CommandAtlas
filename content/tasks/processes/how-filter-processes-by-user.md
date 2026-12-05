---
slug: how-filter-processes-by-user
question: How do I list only the programs running under my own user account (or another specific user)?
alsoAsked:
- show processes for a specific user in linux
- list my running processes ps pgrep top
- filter processes by username powershell
- list processes by username cmd tasklist
- show all processes owned by user
category: processes
difficulty: intermediate
platforms: [unix, powershell, cmd]
commands: [ps, pgrep, top]
relatedTasks: [how-see-parent-and-child-process-tree, how-check-how-long-process-has-been-running, how-lower-priority-of-already-running-program]
status: draft
---

## Short answer
Filter running processes by user or account owner.
- **Linux and macOS:** `ps -u "$USER" -f` (or `pgrep -u <username> -a`)
- **PowerShell:** `Get-CimInstance -ClassName Win32_Process | Invoke-CimMethod -MethodName GetOwner`
- **Command Prompt:** `tasklist /V` (or `tasklist /FI "USERNAME eq <username>"` depending on privileges)

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. List processes running under a specific user with `ps`:
   ```bash
   ps -u "$USER" -f
   ```
   > Prints PID, PPID, start time, TTY, CPU time, and command for processes belonging to `$USER`.
2. Or list matching PIDs and command lines with `pgrep`:
   ```bash
   pgrep -u "$USER" -a
   ```
   > Prints each matching PID followed by its command line.
#### Variations
- Monitor user processes interactively in `top`: `top -u "$USER"`
- Check processes for another user by name: `ps -u alice -f`
#### Gotchas
- On macOS, `ps -u` behavior can differ slightly from GNU/Linux `ps -u`; test on your target OS and inspect `ps -ef` if needed.

### Windows PowerShell
#### Steps
1. Retrieve process instances and invoke `GetOwner` to inspect the owning user:
   ```powershell
   Get-CimInstance -ClassName Win32_Process | Select-Object Name, ProcessId, @{Name="Owner";Expression={($_ | Invoke-CimMethod -MethodName GetOwner).User}}
   ```
   > Prints process names, PIDs, and the account `User` name for each process.
2. Filter to a specific username:
   ```powershell
   Get-CimInstance -ClassName Win32_Process | Where-Object { ($_ | Invoke-CimMethod -MethodName GetOwner).User -eq "<username>" } | Select-Object ProcessId, Name
   ```
   > Lists PIDs and names of processes owned by `<username>`.
#### Variations
- `pwsh` also runs on Linux and macOS, though `Win32_Process` via `Get-CimInstance` is a Windows CIM class.
- List processes started in your current PowerShell session quickly with `Get-Process`.
#### Gotchas
- Calling `GetOwner` across all processes can be slower than `Get-Process` and may return empty owner info for protected system processes without administrator rights.

### Windows Command Prompt (cmd)
#### Steps
1. List running tasks with verbose details including user context:
   ```bat
   tasklist /V
   ```
   > Displays image name, PID, session, memory, status, and user name columns.
2. Filter tasks by a specific filter expression:
   ```bat
   tasklist /FI "IMAGENAME eq notepad.exe"
   ```
   > Filters the `tasklist` output to matching processes.
#### Variations
- Run `cmd` as administrator if you need visibility across other sessions or system processes.
- Output in CSV format for parsing: `tasklist /V /FO CSV`
#### Gotchas
- Some processes in `tasklist /V` show `N/A` for the user name when permissions are restricted or the session is isolated.

## How it works
Each process carries user/security credentials (`UID`/`EUID` on Unix, process token/owner on Windows). Process listing commands read those credentials from the kernel or CIM/task APIs and filter matching entries.

## Common mistakes
- **Linux and macOS:** Using `ps -u` with an unquoted empty `$USER` variable when `$USER` is unset in a non-login environment.
- **Command Prompt:** Assuming `tasklist` shows every background service's user name without elevated privileges.

## See also
- [ps](/command/ps)
- [pgrep](/command/pgrep)
- [top](/command/top)
- [How do I see which parent program spawned a background process and view the full process tree?](/how/how-see-parent-and-child-process-tree)
