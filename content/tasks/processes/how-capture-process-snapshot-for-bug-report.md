---
slug: how-capture-process-snapshot-for-bug-report
question: How do I save a one-shot, non-interactive snapshot of top CPU and memory consumers to a text file for debugging?
alsoAsked:
- save top output to text file non interactive
- capture snapshot of running processes for bug report
- top batch mode -b -n 1 explained
- export top CPU and RAM processes to file linux macos
- save process list to file in powershell
- export Get-Process sorted by memory to text file
- redirect top output without garbled terminal codes
category: processes
difficulty: intermediate
platforms: [unix, powershell]
commands: [top, ps]
relatedTasks: [how-monitor-system-live-interactively, how-find-whats-eating-cpu, how-find-whats-eating-memory, how-list-all-running-programs]
status: draft
---

## Short answer
Run `top` in batch/logging mode (or `ps` sorted by resource) and redirect stdout to a plain text file without terminal control codes.
- **Linux:** `top -b -n 1 -o %CPU | head -n 30 > process-snapshot.txt` (**macOS:** `top -l 1 -o cpu | head -n 30 > process-snapshot.txt`)
- **PowerShell:** `Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 25 ProcessName, Id, CPU, @{N='RAM_MB';E={[math]::Round($_.WorkingSet64/1MB,1)}} | Out-File process-snapshot.txt -Encoding utf8`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Capture a single non-interactive `top` summary and top CPU consumers to a text file on Linux:
   ```bash
   top -b -n 1 -w 200 -o %CPU | head -n 35 > cpu-snapshot.txt
   ```
   > Runs `top` in batch mode (`-b`) for 1 iteration (`-n 1`) with 200-column width (`-w 200`) and saves the system header plus top rows into `cpu-snapshot.txt`.
2. Capture the same one-shot snapshot on macOS (BSD `top` uses `-l 1` logging mode instead of `-b -n 1`):
   ```bash
   top -l 1 -o cpu -n 25 > cpu-snapshot.txt
   ```
   > Writes a single clean text snapshot of system stats and the top 25 CPU consumers on macOS.
3. Append a top-20 memory snapshot from `ps` with full command lines:
   ```bash
   ps aux --sort=-%mem -ww | head -n 21 > mem-snapshot.txt
   ```
   > Saves the top 20 memory consumers on Linux without truncating long commands (on macOS, replace `--sort=-%mem` with `-m`).
#### Variations
- Capture 3 samples spaced 5 seconds apart on Linux to catch a brief spike: `top -b -d 5 -n 3 > spike-capture.txt`
- Verify the saved file is clean plain text before attaching it to an issue: `head -n 25 cpu-snapshot.txt`
#### Gotchas
- Never redirect interactive `top` without `-b` (Linux) or `-l 1` (macOS); interactive mode writes raw cursor-positioning escape codes and hangs until killed.

### Windows PowerShell
#### Steps
1. Save a readable table of the top 25 processes by physical RAM usage to a UTF-8 text file:
   ```powershell
   Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 25 ProcessName, Id, CPU, @{Name='RAM_MB';Expression={[math]::Round($_.WorkingSet64 / 1MB, 1)}} | Format-Table -AutoSize | Out-File -FilePath process-snapshot.txt -Width 200 -Encoding utf8
   ```
   > Writes a cleanly aligned snapshot to `process-snapshot.txt` without wrapping or clipping columns (`-Width 200`).
2. Export the full process snapshot as a CSV file for spreadsheet analysis or bug reports:
   ```powershell
   Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object ProcessName, Id, CPU, WorkingSet64, StartTime | Export-Csv -Path process-snapshot.csv -NoTypeInformation
   ```
   > Creates a structured CSV file with exact byte counts and start times (run as administrator if you need `StartTime` for elevated processes).
#### Gotchas
- Without `-Width 200` on `Out-File`, PowerShell wraps lines at the current console width (often 80–120 characters), which can clip long process names.

## How it works
Batch/logging mode (`top -b -n 1` on Linux, `top -l 1` on macOS) disables full-screen curses terminal drawing so `top` emits plain newline-delimited text and exits cleanly after the requested sample count. PowerShell's `Out-File` and `Export-Csv` serialize `Get-Process` objects directly to disk.

## Common mistakes
- **Linux and macOS:** Running `top > snapshot.txt` without `-b -n 1` (Linux) or `-l 1` (macOS), which fills the file with escape sequences and never exits.
- **Any platform:** Attaching full `-ww` or `CommandLine` process snapshots to a public bug tracker without reviewing them first—command-line arguments sometimes contain API tokens, passwords or private hostnames.

## See also
- [top](/command/top)
- [ps](/command/ps)
- [How do I watch CPU, memory, and running programs update live with an interactive view I can sort and filter?](/how/how-monitor-system-live-interactively)
- [My laptop fan is loud and something is eating CPU—how do I find which program is doing it?](/how/how-find-whats-eating-cpu)
- [My computer is slowing down—how do I find which running program is using the most RAM?](/how/how-find-whats-eating-memory)
