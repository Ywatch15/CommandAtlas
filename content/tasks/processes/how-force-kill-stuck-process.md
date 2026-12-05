---
slug: how-force-kill-stuck-process
question: A frozen program ignores normal close requests—when and how should I force-kill it?
alsoAsked:
- force kill unresponsive process
- kill -9 SIGKILL when to use it
- program still running after kill command
- force stop process in powershell Stop-Process -Force
- taskkill /F /PID in command prompt cmd
- how to force quit a frozen app from terminal
- difference between kill and kill -9
category: processes
difficulty: beginner
platforms: [unix, powershell, cmd]
commands: [kill, pkill]
relatedTasks: [how-close-frozen-program-safely, how-stop-all-instances-by-name, how-find-and-understand-zombie-processes, how-stop-stuck-program-and-its-children]
status: draft
---

## Short answer
Try a graceful close first; if the program stays hung after several seconds, force-kill it by PID.
- **Linux and macOS:** `kill -9 <PID>`
- **PowerShell:** `Stop-Process -Id <PID> -Force`
- **Command Prompt:** `taskkill /F /PID <PID>`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Verify the exact PID and try a graceful `SIGTERM` first:
   ```bash
   ps -fp 12345 && kill 12345
   ```
   > Confirms PID `12345` is the right process and requests a clean shutdown.
2. Wait 5 to 10 seconds and check if it is still stuck:
   ```bash
   ps -p 12345
   ```
   > If PID `12345` is still listed and unresponsive, proceed to step 3.
3. Force-kill the process with `SIGKILL` (`-9`):
   ```bash
   kill -9 12345
   ```
   > Instructs the kernel to terminate PID `12345` immediately without running any shutdown handlers.
#### Variations
- Force-kill by exact process name after previewing with `pgrep -lx <name>`: `pkill -9 -x firefox`
#### Gotchas
- **Warning:** `kill -9` (`SIGKILL`) cannot be caught or ignored; unsaved work is lost immediately, and databases or package managers may leave lock files behind. Use it only after plain `kill` fails.

### Windows PowerShell
#### Steps
1. Confirm the target PID and preview the stop operation first:
   ```powershell
   Stop-Process -Id 12345 -Force -WhatIf
   ```
   > Prints the exact process name and PID that would be terminated without killing it yet.
2. Force-terminate the stuck process:
   ```powershell
   Stop-Process -Id 12345 -Force
   ```
   > Ends PID `12345` immediately without prompting; run PowerShell as administrator if the process belongs to another user or elevated session.
#### Gotchas
- **Warning:** `Stop-Process -Force` bypasses save prompts and cleanup routines; try `(Get-Process -Id 12345).CloseMainWindow()` first for GUI programs.

### Windows Command Prompt (cmd)
#### Steps
1. Confirm the PID and try a graceful close first:
   ```bat
   tasklist /fi "pid eq 12345" && taskkill /PID 12345
   ```
   > Verifies the process identity and sends a normal `WM_CLOSE` request.
2. If the process ignores `taskkill /PID`, force-terminate it with `/F`:
   ```bat
   taskkill /F /PID 12345
   ```
   > Terminates PID `12345` immediately and prints `SUCCESS: The process with PID 12345 has been terminated.`
#### Variations
- Force-terminate a stuck process together with all child processes it spawned: `taskkill /F /T /PID 12345`
#### Gotchas
- **Warning:** `taskkill /F` kills the process instantly with no chance to save open files; run an administrator Command Prompt if you receive `ERROR: Access is denied.`

## How it works
Force-killing asks the operating system kernel (`SIGKILL` on Unix, `TerminateProcess` on Windows) to reclaim the process's memory and stop scheduling its threads immediately, without notifying the application's code.

## Common mistakes
- **Linux and macOS:** Running `kill -9` on a zombie (`Z`) or uninterruptible I/O (`D`) process and wondering why it stays in `ps`; zombies are already dead (their parent must reap them), and `D`-state processes cannot exit until the stuck disk or network I/O call finishes.
- **Windows:** Force-killing critical system processes (`csrss.exe`, `wininit.exe`, `lsass.exe`), which can crash or immediately reboot Windows; always verify the exact process name before passing `/F` or `-Force`.

## See also
- [kill](/command/kill)
- [pkill](/command/pkill)
- [A program won't close—how do I stop it cleanly before resorting to a force-kill?](/how/how-close-frozen-program-safely)
- [Why do I see "zombie" or defunct processes in my process list, and how do I find their parent to clear them?](/how/how-find-and-understand-zombie-processes)
