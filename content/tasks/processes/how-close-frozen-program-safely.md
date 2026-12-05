---
slug: how-close-frozen-program-safely
question: A program won't close—how do I stop it cleanly before resorting to a force-kill?
alsoAsked:
- gracefully close unresponsive program from terminal
- stop a frozen app safely without losing data
- kill command default SIGTERM explained
- close program cleanly in powershell
- taskkill without /F in command prompt cmd
- how to end a running process safely by PID
- program stuck won't quit normally
category: processes
difficulty: beginner
platforms: [unix, powershell, cmd]
commands: [kill, ps]
relatedTasks: [how-force-kill-stuck-process, how-find-program-pid-by-name, how-stop-all-instances-by-name, how-list-all-running-programs]
status: draft
---

## Short answer
Find the program's PID first, then send a graceful close request so it can save files and shut down cleanly.
- **Linux and macOS:** `kill <PID>`
- **PowerShell:** `(Get-Process -Id <PID>).CloseMainWindow()`
- **Command Prompt:** `taskkill /PID <PID>`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Find and confirm the exact PID of the stuck program:
   ```bash
   ps aux | grep -i "[f]irefox"
   ```
   > Prints matching processes with the PID in column 2; wrapping the first letter in brackets hides the `grep` command itself.
2. Send a graceful `SIGTERM` signal (signal 15, the default):
   ```bash
   kill 12345
   ```
   > Asks PID `12345` to flush data, close files and exit cleanly; prints no output on success.
3. Wait a few seconds and check whether the process has exited:
   ```bash
   ps -p 12345
   ```
   > Prints only the column header (no process row) once the program has closed.
#### Variations
- Stop a process owned by another user or root: `sudo kill 12345`
#### Gotchas
- Plain `kill` does not force-terminate; if the program is completely deadlocked and still appears in `ps -p 12345` after 10 seconds, escalate to a force-kill.

### Windows PowerShell
#### Steps
1. Look up the process and confirm its PID and window title:
   ```powershell
   Get-Process -Name "notepad" | Select-Object Name, Id, MainWindowTitle
   ```
   > Displays matching processes so you verify the exact PID before closing it.
2. Send a graceful window-close request to a GUI application:
   ```powershell
   (Get-Process -Id 12345).CloseMainWindow()
   ```
   > Sends a standard `WM_CLOSE` message (like clicking the window's X button) and returns `True` if the message was sent, allowing the app to prompt or save work.
3. Verify the process has exited:
   ```powershell
   Get-Process -Id 12345 -ErrorAction SilentlyContinue
   ```
   > Returns no output if the program closed cleanly.
#### Variations
- Preview terminating a background process without a window before stopping it: `Stop-Process -Id 12345 -WhatIf`
#### Gotchas
- `Stop-Process` terminates a process immediately (similar to a force-kill) without saving unsaved GUI state; use `CloseMainWindow()` first for desktop apps, and pass `-WhatIf` before `Stop-Process` to verify your target.

### Windows Command Prompt (cmd)
#### Steps
1. Find and verify the PID of the program:
   ```bat
   tasklist /fi "imagename eq notepad.exe"
   ```
   > Prints the matching Image Name and PID so you confirm the right target.
2. Send a graceful close signal without `/F`:
   ```bat
   taskkill /PID 12345
   ```
   > Sends a `WM_CLOSE` termination request to PID `12345` and prints `SUCCESS: Sent termination signal to the process with PID 12345.`
3. Confirm the process is gone:
   ```bat
   tasklist /fi "pid eq 12345"
   ```
   > Prints `INFO: No tasks are running which match the specified criteria.` once it exits.
#### Gotchas
- Non-GUI console and background service processes often ignore `taskkill /PID` without `/F` because they have no message loop to receive `WM_CLOSE`; if it stays running, escalate to `/F`.

## How it works
Graceful shutdown sends an OS-level request (`SIGTERM` on Unix, `WM_CLOSE` on Windows) that the application can catch to flush open files, close database transactions and remove temporary lock files. Force-killing bypasses all of those cleanup handlers.

## Common mistakes
- **Linux and macOS:** Jumping straight to `kill -9` on editors, databases or package managers—**warning:** `SIGKILL` skips all cleanup handlers and can corrupt open files or leave stale lock files. Always try plain `kill <PID>` first.
- **PowerShell:** Assuming `Stop-Process -Id <PID>` is a gentle close; `Stop-Process` ends the process abruptly, so use `.CloseMainWindow()` for GUI apps and verify with `-WhatIf` first.
- **Command Prompt:** Adding `/F` to `taskkill` out of habit; omit `/F` on your first attempt so the program has a chance to exit cleanly.

## See also
- [kill](/command/kill)
- [ps](/command/ps)
- [A frozen program ignores normal close requests—when and how should I force-kill it?](/how/how-force-kill-stuck-process)
- [How do I find the process ID (PID) of a specific running program by its name?](/how/how-find-program-pid-by-name)
- [How do I stop every running instance of a program by name without looking up each PID?](/how/how-stop-all-instances-by-name)
