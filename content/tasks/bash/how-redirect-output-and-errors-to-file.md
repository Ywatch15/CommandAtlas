---
slug: how-redirect-output-and-errors-to-file
question: How do I save a command's normal output and error messages to a file (or both screen and file)?
alsoAsked:
- redirect stdout and stderr to file
- save terminal output and errors to log file
- 2>&1 explained bash powershell cmd
- save output to file and still see it on screen tee
- redirect output and errors in powershell Tee-Object
- redirect stdout and stderr in command prompt cmd
- append command output to log file instead of overwriting
category: bash
difficulty: beginner
platforms: [unix, powershell, cmd]
commands: [bash, tee]
relatedTasks: [how-check-exit-code-of-last-command, how-chain-commands-only-if-previous-succeeds, how-make-bash-script-stop-on-error]
status: draft
---

## Short answer
Merge standard error into standard output with `2>&1` and redirect to a file (`>` to overwrite, `>>` to append)—or pipe into `tee` / `Tee-Object` to watch live while saving.
- **Linux and macOS:** `./build.sh > build.log 2>&1` or `./build.sh 2>&1 | tee build.log`
- **PowerShell:** `.\build.ps1 *> build.log` or `.\build.ps1 2>&1 | Tee-Object -FilePath build.log`
- **Command Prompt:** `build.bat > build.log 2>&1`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Save both normal output (`stdout`, fd `1`) and errors (`stderr`, fd `2`) to a file, overwriting any previous content:
   ```bash
   ./build.sh > build.log 2>&1
   ```
   > Redirects stdout to `build.log` first, then points stderr to the same destination (`>> build.log 2>&1` appends instead of overwriting).
2. Save both stdout and stderr to a log file while still watching output live on screen:
   ```bash
   ./build.sh 2>&1 | tee build.log
   ```
   > Prints all output and errors live and writes an identical copy to `build.log` (add `-a` to `tee` to append).
3. Send normal output and errors to two *separate* files:
   ```bash
   ./build.sh > out.log 2> err.log
   ```
   > Keeps clean stdout in `out.log` and isolates errors in `err.log`.
#### Variations
- Bash/Zsh shorthand for `> build.log 2>&1`: `./build.sh &> build.log` (not portable to POSIX `/bin/sh`)
- Discard noisy output completely: `./noisy.sh > /dev/null 2>&1`
#### Gotchas
- **Order matters:** `2>&1 > build.log` (wrong order) sends errors to the *terminal* and only stdout to `build.log`; always put `> build.log` *before* `2>&1` when redirecting to a file, and `2>&1` *before* `|` when piping into `tee`.

### Windows PowerShell
#### Steps
1. Save all PowerShell output streams (including stdout, errors, warnings and verbose messages) to a file:
   ```powershell
   .\build.ps1 *> build.log
   ```
   > Captures all streams (`*`) into `build.log` (use `*>>` to append instead of overwriting).
2. Watch stdout and stderr live on screen while saving a copy to disk with `Tee-Object`:
   ```powershell
   .\build.ps1 2>&1 | Tee-Object -FilePath build.log
   ```
   > Merges error stream `2` into output stream `1` and writes both to your terminal and `build.log` (add `-Append` to keep existing lines).
#### Variations
- Discard all output in PowerShell: `.\noisy.ps1 *> $null`
#### Gotchas
- PowerShell `>` / `Out-File` defaults to UTF-16 LE in Windows PowerShell 5.1 (and UTF-8 without BOM in PowerShell 7+); use `Out-File -Encoding utf8` or `Tee-Object` carefully if another Unix tool reads the log file.

### Windows Command Prompt (cmd)
#### Steps
1. Save both stdout and stderr to a log file (overwriting `build.log`):
   ```bat
   build.bat > build.log 2>&1
   ```
   > Writes all normal output and error messages into `build.log` (use `>> build.log 2>&1` to append).
2. Discard both stdout and stderr completely:
   ```bat
   noisy.bat > nul 2>&1
   ```
   > Routes all output to Windows' `nul` device.
#### Gotchas
- Command Prompt has no built-in `tee` command to display output on screen and save to a file at the same time; switch to PowerShell's `Tee-Object` when you need both simultaneously.

## How it works
Every console program writes normal output to file descriptor `1` (`stdout`) and diagnostics/errors to file descriptor `2` (`stderr`). Redirection rewires those descriptors to files or pipes before the command starts; `2>&1` duplicates descriptor `1`'s current target onto descriptor `2` so both streams travel together.

## Common mistakes
- **Any platform:** Using `>` instead of `>>` (or `tee` without `-a`) on an existing log or config file—**warning:** `>` truncates the target file to zero bytes immediately before the command even runs. Double-check `>>` or `tee -a` when appending.
- **Linux and macOS:** Piping `./build.sh | tee build.log` without `2>&1`, which displays errors on screen but leaves `build.log` missing every error message.
- **Linux and macOS:** Checking `$?` after `./build.sh 2>&1 | tee build.log` without `set -o pipefail`; by default `$?` reports `tee`'s exit code (`0`) even when `./build.sh` failed.

## See also
- [bash](/command/bash)
- [tee](/command/tee)
- [How do I check whether the last command succeeded or failed by inspecting its exit code?](/how/how-check-exit-code-of-last-command)
- [How do I run a second command only if the first one succeeds, or run a fallback if it fails?](/how/how-chain-commands-only-if-previous-succeeds)
- [My script keeps running after a command fails and makes a mess—how do I make it exit immediately on errors?](/how/how-make-bash-script-stop-on-error)
