---
slug: how-stop-all-instances-by-name
question: How do I stop every running instance of a program by name without looking up each PID?
alsoAsked:
- kill all processes with the same name
- stop every instance of node or python at once
- pkill vs killall explained
- stop all processes by name in powershell
- taskkill /IM by program name in command prompt cmd
- close all instances of an app safely
- preview matching processes before pkill
category: processes
difficulty: beginner
platforms: [unix, powershell, cmd]
commands: [pkill, killall, pgrep]
relatedTasks: [how-preview-processes-before-pkill, how-close-frozen-program-safely, how-force-kill-stuck-process, how-find-program-pid-by-name]
status: draft
---

## Short answer
Preview matching processes first so you do not hit the wrong app, then stop all instances by name.
- **Linux and macOS:** `pgrep -l <name>` then `pkill -x <name>`
- **PowerShell:** `Stop-Process -Name "<name>" -WhatIf` then `Stop-Process -Name "<name>"`
- **Command Prompt:** `tasklist /fi "imagename eq <name>.exe"` then `taskkill /IM <name>.exe`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Preview every process matching the exact name before sending any signal:
   ```bash
   pgrep -lx node
   ```
   > Prints the exact PID and name of every process named `node` (`-x` prevents matching `nodemon`).
2. Send a graceful `SIGTERM` to every matching instance:
   ```bash
   pkill -x node
   ```
   > Signals every process named `node` to shut down cleanly; prints no output on success.
3. Or use `killall` with interactive confirmation (`-i`) when you want to approve each match:
   ```bash
   killall -i node
   ```
   > Prompts `Kill node(18422) ? (y/N)` for each matching instance before stopping it.
#### Variations
- Match against the full command line (preview first with `pgrep -af` on Linux or `pgrep -fl` on macOS): `pkill -f "worker.py"`
#### Gotchas
- On Linux, `killall` is part of `psmisc` and may not be installed in minimal containers; `pkill` is more widely available across Linux and macOS. Never confuse Linux/macOS `killall` with Solaris `killall` (which kills *all* processes on the machine).

### Windows PowerShell
#### Steps
1. Preview which processes would be stopped without terminating them yet:
   ```powershell
   Stop-Process -Name "notepad" -WhatIf
   ```
   > Prints a `What if: Performing the operation "Stop-Process" on target "notepad (PID)"` line for every matching instance.
2. Stop every matching instance once the preview looks right:
   ```powershell
   Stop-Process -Name "notepad"
   ```
   > Terminates all `notepad` processes; add `-Confirm` if you want to approve each PID individually.
#### Gotchas
- `Stop-Process` terminates processes abruptly rather than asking GUI windows to save unsaved files; pass `-WhatIf` first and omit `.exe` from the process name.

### Windows Command Prompt (cmd)
#### Steps
1. List all running instances of the image name first:
   ```bat
   tasklist /fi "imagename eq notepad.exe"
   ```
   > Shows every running `notepad.exe` PID so you know exactly how many instances will close.
2. Send a graceful close signal to every matching instance by image name (`/IM`):
   ```bat
   taskkill /IM notepad.exe
   ```
   > Sends `WM_CLOSE` to every `notepad.exe` process and prints a confirmation line for each PID.
#### Variations
- Close all matching instances and any child processes they spawned: `taskkill /IM notepad.exe /T`
#### Gotchas
- `/IM` requires the `.exe` suffix (`notepad.exe`), and background/console apps that ignore `WM_CLOSE` will require `/F` if they refuse to exit.

## How it works
Name-based termination tools scan the OS process table for every process matching your name filter and send the same termination signal to each matching PID in one step, saving you from passing PIDs one by one.

## Common mistakes
- **Linux and macOS:** Running `pkill -f app` without `-x` or previewing with `pgrep` first—**warning:** `-f` matches any process whose full command line contains `app`, which can kill unrelated editors, terminals or SSH sessions. Always preview with `pgrep` first.
- **PowerShell:** Passing a broad wildcard like `Stop-Process -Name "*host*"` without `-WhatIf`—**warning:** wildcards can match critical Windows processes such as `svchost` or `conhost`. Always run with `-WhatIf` first.
- **Command Prompt:** Forgetting `.exe` on `taskkill /IM`, which fails with `ERROR: The process "..." not found.`

## See also
- [pkill](/command/pkill)
- [killall](/command/killall)
- [pgrep](/command/pgrep)
- [I am afraid of killing the wrong thing by name—how do I preview exact matches before running a name-based kill?](/how/how-preview-processes-before-pkill)
- [A frozen program ignores normal close requests—when and how should I force-kill it?](/how/how-force-kill-stuck-process)
