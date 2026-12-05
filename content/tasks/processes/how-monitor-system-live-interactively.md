---
slug: how-monitor-system-live-interactively
question: How do I watch CPU, memory, and running programs update live with an interactive view I can sort and filter?
alsoAsked:
- live process monitor in terminal
- htop vs top interactive shortcuts
- watch CPU and RAM update live in terminal
- filter and sort running processes live linux macos
- live top equivalent in powershell
- interactive task manager in command line
- monitor processes continuously in powershell loop
category: processes
difficulty: beginner
platforms: [unix, powershell]
commands: [htop, top]
relatedTasks: [how-find-whats-eating-cpu, how-find-whats-eating-memory, how-capture-process-snapshot-for-bug-report, how-list-all-running-programs]
status: draft
---

## Short answer
Launch an interactive live process viewer on Unix, or run a refreshing PowerShell loop to monitor CPU and RAM live.
- **Linux and macOS:** `htop` (or built-in `top`)
- **PowerShell:** `while ($true) { Clear-Host; Get-Process | Sort-Object CPU -Descending | Select-Object -First 15 ProcessName, Id, CPU, @{N='RAM_MB';E={[math]::Round($_.WS/1MB,1)}}; Start-Sleep 2 }`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Open `htop` for a colorized live view with per-core CPU bars, memory bars, search and mouse support:
   ```bash
   htop
   ```
   > Opens the interactive dashboard; press `F3` to search, `F4` to filter by name, `F5` for tree view, `F6` to choose a sort column (`PERCENT_CPU` or `PERCENT_MEM`), and `q` to quit.
2. Fall back to built-in `top` on servers or fresh macOS installs where `htop` is not installed:
   ```bash
   top
   ```
   > Refreshes every few seconds; on Linux press `P` (sort by CPU), `M` (sort by RAM), `1` (show individual CPU cores), `c` (show full command lines), and `q` to quit.
#### Variations
- Update `top` every 1 second instead of the default 3 seconds: `top -d 1` on Linux (`top -s 1` on macOS)
- Filter `htop` to a single user on launch: `htop -u "$USER"`
#### Gotchas
- On macOS, `top` uses different interactive keys (`o` then `cpu` or `mem` to sort) and `-s` instead of `-d` for refresh interval; `htop` can be installed via Homebrew (`brew install htop`).

### Windows PowerShell
#### Steps
1. Run a live-refreshing top-15 process table every 2 seconds:
   ```powershell
   while ($true) { Clear-Host; Get-Date; Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 15 ProcessName, Id, CPU, @{Name='RAM_MB';Expression={[math]::Round($_.WorkingSet64 / 1MB, 1)}} | Format-Table -AutoSize; Start-Sleep 2 }
   ```
   > Clears and redraws the top 15 processes by RAM every 2 seconds until you press `Ctrl+C`.
2. Switch the sort key to `CPU` when watching processor-heavy tasks:
   ```powershell
   while ($true) { Clear-Host; Get-Process | Sort-Object CPU -Descending | Select-Object -First 15 ProcessName, Id, CPU, @{Name='RAM_MB';Expression={[math]::Round($_.WorkingSet64 / 1MB, 1)}} | Format-Table -AutoSize; Start-Sleep 2 }
   ```
   > Refreshes every 2 seconds sorted by cumulative CPU seconds.
#### Gotchas
- Windows PowerShell has no built-in interactive `htop`-style terminal UI (and Command Prompt has no sensible live interactive equivalent); for full interactive sorting and filtering on Windows, use Task Manager (`taskmgr`) or Resource Monitor (`resmon`).

## How it works
Interactive monitors poll kernel process tables on a fixed timer and redraw the terminal in place rather than scrolling output. `htop` adds visual meters, tree views and single-key filtering on top of the same kernel metrics `top` reads.

## Common mistakes
- **Linux and macOS:** Pressing `F9` in `htop` or `k` in `top` accidentally and confirming with `Enter`, which sends a kill signal to the highlighted process; press `Esc` to cancel any accidental prompt.
- **macOS:** Passing Linux `top -d 1` on macOS, which fails; macOS BSD `top` uses `-s 1` for the sample delay.
- **PowerShell:** Leaving a `while ($true)` loop running and thinking the terminal froze; press `Ctrl+C` to stop the loop and return to your prompt.

## See also
- [htop](/command/htop)
- [top](/command/top)
- [My laptop fan is loud and something is eating CPU—how do I find which program is doing it?](/how/how-find-whats-eating-cpu)
- [My computer is slowing down—how do I find which running program is using the most RAM?](/how/how-find-whats-eating-memory)
- [How do I save a one-shot, non-interactive snapshot of top CPU and memory consumers to a text file for debugging?](/how/how-capture-process-snapshot-for-bug-report)
