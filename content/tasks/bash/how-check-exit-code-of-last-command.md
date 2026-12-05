---
slug: how-check-exit-code-of-last-command
question: How do I check whether the last command succeeded or failed by inspecting its exit code?
alsoAsked:
- check exit status of previous command
- echo $? bash exit code explained
- what does exit code 0 1 127 137 mean
- check last exit code in powershell $LASTEXITCODE vs $?
- echo %ERRORLEVEL% in command prompt cmd
- how to tell if a silent command succeeded
- inspect return code of last program in terminal
category: bash
difficulty: beginner
platforms: [unix, powershell, cmd]
commands: [bash]
relatedTasks: [how-chain-commands-only-if-previous-succeeds, how-make-bash-script-stop-on-error, how-redirect-output-and-errors-to-file]
status: draft
---

## Short answer
Inspect the shell's built-in status variable immediately after the command finishes (`0` means success, any non-zero value means failure).
- **Linux and macOS:** `echo $?`
- **PowerShell:** `$LASTEXITCODE` (native executables) and `$?` (`True`/`False` for all commands)
- **Command Prompt:** `echo %ERRORLEVEL%`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Run your command and immediately print `$?`:
   ```bash
   grep -q "root" /etc/passwd; echo $?
   ```
   > Prints `0` if `"root"` was found, `1` if not found, or `2` on an error (such as a missing file).
2. Save `$?` into a variable if you need to print a message and still test or return the original code:
   ```bash
   ./deploy.sh
   status=$?
   echo "deploy.sh exited with $status"
   ```
   > Preserves `deploy.sh`'s exact exit code before `echo` overwrites `$?` with `0`.
#### Variations
- Check the exit codes of every stage in a pipeline in Bash: `echo "${PIPESTATUS[@]}"` (in Zsh: `echo "${pipestatus[@]}"`)
#### Gotchas
- Every command—including `echo $?` itself—overwrites `$?`, so running `echo $?` twice always prints `0` the second time.

### Windows PowerShell
#### Steps
1. Check whether the previous PowerShell cmdlet or native command succeeded (`True` or `False`):
   ```powershell
   Test-Path C:\Windows
   $?
   ```
   > Prints `True` if the last command completed without error, or `False` if it failed.
2. Check the exact numeric exit code of the last *native external executable* (such as `git`, `python`, `curl.exe` or `robocopy`):
   ```powershell
   git status
   $LASTEXITCODE
   ```
   > Prints `0` on success or a non-zero integer (such as `128` for a Git error) on failure.
#### Gotchas
- Pure PowerShell cmdlets (like `Get-Item`) update `$?` but do *not* update `$LASTEXITCODE`; `$LASTEXITCODE` retains the exit code from the last native `.exe` you ran.

### Windows Command Prompt (cmd)
#### Steps
1. Print `%ERRORLEVEL%` right after running a command:
   ```bat
   findstr /c:"localhost" C:\Windows\System32\drivers\etc\hosts > nul
   echo %ERRORLEVEL%
   ```
   > Prints `0` if a match was found or `1` if not found.
2. Test `%ERRORLEVEL%` inside a batch script without failing on negative codes:
   ```bat
   if %ERRORLEVEL% neq 0 echo Command failed with code %ERRORLEVEL%
   ```
   > Prints an error message whenever the previous command returned any non-zero code.
#### Gotchas
- Inside a parenthesized `if (...)` or `for (...)` block in a `.bat` file, `%ERRORLEVEL%` expands *before* the block runs unless you enable `setlocal enabledelayedexpansion` and read `!ERRORLEVEL!`.

## How it works
When a process terminates, it passes an integer return code (0–255 on Unix, 32-bit signed integer on Windows) back to its parent shell via `exit()`. By universal convention, `0` signals success; common Unix codes include `1` (general error), `126` (not executable), `127` (command not found), `130` (stopped with `Ctrl+C`) and `137` (killed with `SIGKILL`/OOM).

## Common mistakes
- **Linux and macOS:** Checking `$?` after a pipeline (`./build.sh | tee build.log`) without `set -o pipefail`; by default `$?` reports only the *rightmost* command (`tee`, which usually exits `0`).
- **PowerShell:** Checking `$LASTEXITCODE` after a PowerShell cmdlet like `Copy-Item` and reading a stale exit code left over from an earlier `.exe` run.
- **Command Prompt:** Defining a manual variable named `set errorlevel=0`, which shadows cmd's dynamic `%ERRORLEVEL%` pseudo-variable and breaks all subsequent exit-code checks in that window.

## See also
- [bash](/command/bash)
- [How do I run a second command only if the first one succeeds, or run a fallback if it fails?](/how/how-chain-commands-only-if-previous-succeeds)
- [My script keeps running after a command fails and makes a mess—how do I make it exit immediately on errors?](/how/how-make-bash-script-stop-on-error)
