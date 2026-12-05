---
slug: how-see-full-command-of-running-program
question: I see several "python" or "node" processes running—how do I check the exact command and arguments each one was started with?
alsoAsked:
- see full command line of running process
- find which python script or node app each PID is running
- ps command show full untruncated arguments
- pgrep show full command line
- get process command line in powershell
- check arguments of running process in powershell
- ps aux cutting off long command line fix
category: processes
difficulty: beginner
platforms: [unix, powershell]
commands: [ps, pgrep]
relatedTasks: [how-find-program-pid-by-name, how-list-all-running-programs, how-see-parent-and-child-process-tree, how-close-frozen-program-safely]
status: draft
---

## Short answer
Inspect the full command line and arguments (`args` / `CommandLine`) rather than just the short executable name.
- **Linux and macOS:** `ps -eo pid,user,args | grep -i "[p]ython"` (or `pgrep -af python` on Linux)
- **PowerShell:** `Get-CimInstance Win32_Process -Filter "Name = 'python.exe'" | Select-Object ProcessId, Name, CommandLine`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Print PID, user and full untruncated command arguments for matching processes:
   ```bash
   ps -eo pid,user,args -ww | grep -i "[p]ython"
   ```
   > Shows the complete script path and flags for every Python process (`-ww` disables terminal-width truncation on both Linux and macOS).
2. Or use `pgrep` to search and print full command lines directly on Linux:
   ```bash
   pgrep -af python
   ```
   > Prints each matching PID followed by its entire command line (on macOS, use `pgrep -fl python` instead).
3. Inspect the exact command line of one specific PID:
   ```bash
   ps -p 18422 -o pid,user,args -ww
   ```
   > Prints the complete invocation for PID `18422` without clipping long paths or flags.
#### Variations
- Read the raw kernel argument vector directly on Linux: `tr '\0' ' ' < /proc/18422/cmdline; echo`
#### Gotchas
- Without `-ww`, `ps` truncates `COMMAND`/`ARGS` at your terminal width, hiding the script filename at the end of a long path.

### Windows PowerShell
#### Steps
1. Query `Win32_Process` to see the exact command line and arguments (works in both Windows PowerShell 5.1 and PowerShell 7+):
   ```powershell
   Get-CimInstance Win32_Process -Filter "Name = 'python.exe'" | Select-Object ProcessId, Name, CommandLine | Format-Table -Wrap
   ```
   > Prints each `python.exe` PID alongside its full command line and script arguments wrapped across lines so nothing is clipped.
2. In PowerShell 7+, read the `CommandLine` property directly from `Get-Process`:
   ```powershell
   Get-Process -Name "python" | Select-Object Id, ProcessName, CommandLine | Format-List
   ```
   > Displays the PID, process name and full command line cleanly in vertical list format.
#### Variations
- Match multiple interpreters at once with `Get-CimInstance`: `Get-CimInstance Win32_Process -Filter "Name = 'python.exe' OR Name = 'node.exe'" | Select-Object ProcessId, Name, CommandLine | Format-List`
#### Gotchas
- Windows PowerShell 5.1's `Get-Process` does not expose a `CommandLine` property; use `Get-CimInstance Win32_Process` when you need compatibility across all Windows versions.
- Reading `CommandLine` for processes owned by other users or `SYSTEM` requires running PowerShell as administrator (otherwise `CommandLine` appears blank).
- Command Prompt's built-in `tasklist` does not display process command-line arguments (older guides use `wmic process get commandline`, which is deprecated and removed on newer Windows 11 builds).

## How it works
When a program starts, the operating system stores its original `argv` / command-line string in process memory. `ps -o args`, `pgrep -a`/`-l` and `Win32_Process.CommandLine` read that stored argument string so you can distinguish multiple instances of the same runtime (`python`, `node`, `java`).

## Common mistakes
- **Linux and macOS:** Using `-o comm` instead of `-o args` in `ps`; `comm` prints only the short executable name (`python3`) and omits all script paths and flags.
- **PowerShell:** Forgetting `.exe` inside `Win32_Process -Filter "Name = 'python.exe'"` (CIM expects `.exe`), or *including* `.exe` in `Get-Process -Name "python"` (which expects no `.exe`).
- **Any platform:** Stopping the wrong `node` or `python` PID without checking its full command line first; always inspect `args` or `CommandLine` before running `kill` or `Stop-Process`.

## See also
- [ps](/command/ps)
- [pgrep](/command/pgrep)
- [How do I find the process ID (PID) of a specific running program by its name?](/how/how-find-program-pid-by-name)
- [How do I see which parent program spawned a background process and view the full process tree?](/how/how-see-parent-and-child-process-tree)
- [A program won't close—how do I stop it cleanly before resorting to a force-kill?](/how/how-close-frozen-program-safely)
