---
slug: how-find-program-pid-by-name
question: How do I find the process ID (PID) of a specific running program by its name?
alsoAsked:
- get PID of running process by name
- pgrep vs pidof vs ps grep
- find process ID of node or python script
- get PID of program in powershell
- find PID by process name in command prompt cmd
- how to check if a program is running and get its PID
- hide grep from ps aux output
category: processes
difficulty: beginner
platforms: [unix, powershell, cmd]
commands: [pgrep, pidof, ps]
relatedTasks: [how-list-all-running-programs, how-see-full-command-of-running-program, how-close-frozen-program-safely, how-stop-all-instances-by-name]
status: draft
---

## Short answer
Search active processes by name to print their numeric PIDs without manually scanning the full process table.
- **Linux and macOS:** `pgrep -fl <name>` (or `pgrep -af <name>` on Linux)
- **PowerShell:** `Get-Process -Name "*<name>*" | Select-Object Name, Id`
- **Command Prompt:** `tasklist /fi "imagename eq <name>.exe"`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Search by process name and print both the PID and command name:
   ```bash
   pgrep -l node
   ```
   > Prints each matching PID alongside its process name (for example, `18422 node`) and exits with `0` if found or `1` if not running.
2. Search against the full command line (useful for finding a specific Python or Node script):
   ```bash
   pgrep -af "server.js"
   ```
   > Prints the PID and full command line on Linux; on macOS, use `pgrep -fl "server.js"` because BSD `pgrep` does not have `-a`.
3. Look up exact executable PIDs on Linux with `pidof`:
   ```bash
   pidof nginx
   ```
   > Prints all matching PIDs for `nginx` on a single space-separated line.
#### Variations
- Match an exact process name only (prevents `node` from matching `nodemon`): `pgrep -x node`
- Fallback using `ps` when `pgrep` is unavailable: `ps aux | grep -i "[n]ode"`
#### Gotchas
- `pidof` is pre-installed on most Linux distributions, not on macOS. On macOS, use `pgrep`.
- By default, `pgrep` matches only the first 15 characters of the process name on Linux unless you pass `-f`.

### Windows PowerShell
#### Steps
1. Find matching processes by name (supports `*` wildcards, without the `.exe` suffix):
   ```powershell
   Get-Process -Name "*node*" | Select-Object ProcessName, Id
   ```
   > Lists every matching process name and its numeric `Id` (PID).
2. Return only the numeric PIDs cleanly for scripting:
   ```powershell
   (Get-Process -Name "node" -ErrorAction SilentlyContinue).Id
   ```
   > Outputs one PID per line without throwing an error if no `node` process is running.
#### Gotchas
- `Get-Process -Name` expects the process name *without* `.exe` (`node`, not `node.exe`).

### Windows Command Prompt (cmd)
#### Steps
1. Filter `tasklist` by exact image name (must include `.exe`):
   ```bat
   tasklist /fi "imagename eq node.exe"
   ```
   > Prints the matching rows showing `Image Name`, `PID` and `Mem Usage`.
2. Use a trailing wildcard when you only know the start of the program name:
   ```bat
   tasklist /fi "imagename eq py*"
   ```
   > Matches processes such as `python.exe` and `py.exe`.
#### Gotchas
- `tasklist /fi "imagename eq ..."` requires the `.exe` extension (or a wildcard like `node*`) and does not support a leading wildcard like `*node*`.

## How it works
`pgrep` and `pidof` scan the kernel's process list directly and automatically exclude themselves from the results, avoiding the classic self-match problem of `ps | grep`. PowerShell's `Get-Process` and Command Prompt's `tasklist /fi` filter the Windows process list by image name and expose each process's `Id` / `PID`.

## Common mistakes
- **Linux and macOS:** Running `ps aux | grep nginx` and grabbing the PID of the `grep nginx` process itself; use `pgrep` instead, or bracket the first character (`grep "[n]ginx"`).
- **PowerShell:** Including `.exe` in `Get-Process -Name "notepad.exe"`, which fails with `Cannot find a process with the name "notepad.exe"`; drop `.exe` in PowerShell.
- **Command Prompt:** Omitting `.exe` in `tasklist /fi "imagename eq notepad"`, which returns no matches; always include `.exe` in `tasklist`.

## See also
- [pgrep](/command/pgrep)
- [pidof](/command/pidof)
- [ps](/command/ps)
- [I see several "python" or "node" processes running—how do I check the exact command and arguments each one was started with?](/how/how-see-full-command-of-running-program)
- [A program won't close—how do I stop it cleanly before resorting to a force-kill?](/how/how-close-frozen-program-safely)
