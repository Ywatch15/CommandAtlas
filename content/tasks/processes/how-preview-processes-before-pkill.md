---
slug: how-preview-processes-before-pkill
question: I am afraid of killing the wrong thing by name—how do I preview exact matches before running a name-based kill?
alsoAsked:
- dry run pkill before killing processes
- preview what pkill -f will match
- safe way to use pkill or killall
- pgrep before pkill workflow
- preview Stop-Process in powershell with -WhatIf
- ask confirmation before killing process in powershell
- interactive killall -i confirm each process
category: processes
difficulty: intermediate
platforms: [unix, powershell]
commands: [pgrep, pkill, killall]
relatedTasks: [how-stop-all-instances-by-name, how-find-program-pid-by-name, how-close-frozen-program-safely, how-see-full-command-of-running-program]
status: draft
---

## Short answer
Always run a read-only match check with the exact same flags before sending a kill signal.
- **Linux and macOS:** `pgrep -af "<pattern>"` (Linux) or `pgrep -fl "<pattern>"` (macOS), then `pkill -f "<pattern>"`
- **PowerShell:** `Stop-Process -Name "<name>" -WhatIf` (or `-Confirm`)

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Preview exact executable-name matches using `pgrep` with `-x` (exact match) and `-l` (print name):
   ```bash
   pgrep -lx node
   ```
   > Lists only processes whose exact name is `node` (preventing accidental matches like `nodemon`).
2. When matching against full command-line arguments (such as a specific script), preview every matching command line first:
   ```bash
   pgrep -af "worker.py"
   ```
   > Prints each matching PID and full command line on Linux (on macOS, run `pgrep -fl "worker.py"` because BSD `pgrep` does not have `-a`).
3. Once the preview shows only the intended processes, replace `pgrep` with `pkill` using the same matching flags (`-x` or `-f`):
   ```bash
   pkill -f "worker.py"
   ```
   > Sends a graceful `SIGTERM` to the exact processes shown in step 2; prints no output on success.
#### Variations
- Approve every matching process interactively one by one with `killall`: `killall -i node`
- Limit matches strictly to your own user account to avoid touching system or other users' processes: `pgrep -u "$USER" -af "worker.py"` then `pkill -u "$USER" -f "worker.py"`
#### Gotchas
- **Warning:** Never add `-9` to `pkill` until you have verified the exact list with `pgrep` and tried a graceful `SIGTERM` first; an overly broad `pkill -9 -f` can kill your SSH session, editor or desktop environment.

### Windows PowerShell
#### Steps
1. Preview every process `Stop-Process` would terminate using `-WhatIf`:
   ```powershell
   Stop-Process -Name "*node*" -WhatIf
   ```
   > Prints a `What if: Performing the operation "Stop-Process" on target "node (18422)"` line for every match without stopping anything.
2. Run with `-Confirm` to approve or skip each matching process interactively:
   ```powershell
   Stop-Process -Name "*node*" -Confirm
   ```
   > Prompts `[Y] Yes  [A] Yes to All  [N] No` for each matched PID before terminating it.
#### Variations
- Inspect full command lines alongside PIDs before stopping a specific script: `Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" | Select-Object ProcessId, CommandLine`
#### Gotchas
- `Stop-Process` does not ask GUI applications to save unsaved work even when confirmed; omit `.exe` when using `-Name`.

## How it works
`pgrep` and `pkill` share the same process-matching engine and flags (`-x`, `-f`, `-u`, `-P`), so testing your pattern with `pgrep` guarantees `pkill` will target the exact same set of PIDs. PowerShell's `-WhatIf` and `-Confirm` parameters hook into the cmdlet's `ShouldProcess` check to report targets before invoking termination.

## Common mistakes
- **Linux and macOS:** Previewing with `pgrep node` (name-only) and then running `pkill -f node` (full command line); changing flags between preview and kill can match completely different processes (such as `vim node-notes.txt`).
- **Linux and macOS:** Running `pkill -f` with a short pattern like `sh` or `app` without previewing first, accidentally matching your own shell or unrelated tools.
- **PowerShell:** Running `Stop-Process -Name "*host*"` without `-WhatIf`, which can match critical Windows services like `svchost` or `conhost`.

## See also
- [pgrep](/command/pgrep)
- [pkill](/command/pkill)
- [killall](/command/killall)
- [How do I stop every running instance of a program by name without looking up each PID?](/how/how-stop-all-instances-by-name)
- [How do I find the process ID (PID) of a specific running program by its name?](/how/how-find-program-pid-by-name)
