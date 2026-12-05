---
slug: how-search-and-reuse-command-history
question: How do I search my previous terminal commands and re-run an old one without retyping it?
alsoAsked:
- search previous commands in bash or zsh
- ctrl+r reverse search terminal history
- history grep find old command and run it again
- search powershell command history across sessions
- find old command in powershell PSReadLine history
- re-run previous command with sudo !!
- why does Get-History in powershell not show yesterday's commands
category: bash
difficulty: beginner
platforms: [unix, powershell]
commands: [history, bash]
relatedTasks: [how-create-command-alias-in-shell, how-set-and-check-environment-variables]
status: draft
---

## Short answer
Press `Ctrl+R` and type any fragment of an old command to search interactively in Bash, Zsh or PowerShell, or grep your saved history file directly.
- **Linux and macOS:** Press `Ctrl+R`, or run `history | grep "<word>"`
- **PowerShell:** Press `Ctrl+R`, or run `Get-Content (Get-PSReadLineOption).HistorySavePath | Select-String "<word>"`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Press `Ctrl+R` at your prompt and start typing any part of the old command (such as `docker` or `ssh`):
   ```bash
   # Press Ctrl+R, type a fragment, press Ctrl+R again to cycle older matches
   ```
   > Displays `(reverse-i-search)` with the most recent matching command; press `Enter` to run it immediately or `Right Arrow` / `Esc` to edit it first.
2. Search your numbered history list for all commands matching a keyword:
   ```bash
   history | grep -i "rsync"
   ```
   > Prints matching past commands with their history line numbers (on Zsh, run `history 1 | grep -i "rsync"` so it searches from entry 1 instead of only the last 16 entries).
3. Preview a numbered command safely before running it (append `:p` so Bash prints it without executing):
   ```bash
   !412:p
   ```
   > Prints command `412` and loads it into your history so you can press `Up Arrow` and `Enter` once verified.
#### Variations
- Re-run the previous command prefixed with `sudo`: `sudo !!`
- Reuse only the last argument of the previous command (`!$` or press `Alt+.`): `mkdir -p ./reports && cd !$`
#### Gotchas
- Avoid running `!412` blindly without `:p` on destructive commands—if you mistype the number, it executes immediately with no confirmation.

### Windows PowerShell
#### Steps
1. Press `Ctrl+R` at the PowerShell prompt and type any fragment of a previous command:
   ```powershell
   # Press Ctrl+R, type a fragment, press Ctrl+R again for older matches (Ctrl+S moves forward)
   ```
   > Searches across *previous* PowerShell sessions via PSReadLine; press `Enter` to run or `Right Arrow` to edit before running.
2. Search your entire persistent multi-session history file for a keyword:
   ```powershell
   Get-Content (Get-PSReadLineOption).HistorySavePath | Select-String "docker"
   ```
   > Prints every matching command saved across past PowerShell sessions.
3. View commands from the *current* session only and re-run one by ID:
   ```powershell
   Get-History
   ```
   > Lists numbered commands from this window; re-run entry `12` with `Invoke-History 12` (or `r 12`).
#### Gotchas
- `Get-History` only shows commands from the *current* PowerShell window—always search `(Get-PSReadLineOption).HistorySavePath` (or use `Ctrl+R`) to find commands from yesterday or earlier windows.
- Command Prompt (`cmd`) has no persistent cross-session command history (`doskey /history` only remembers the current window until it closes).

## How it works
Bash (`~/.bash_history`), Zsh (`~/.zsh_history`) and PowerShell's PSReadLine module (`ConsoleHost_history.txt`) save executed commands to a plain-text history file in your user profile. `Ctrl+R` performs an incremental reverse search over both in-memory and saved history lines.

## Common mistakes
- **macOS (Zsh):** Running `history | grep ...` without `1` (`history 1 | grep ...`); Zsh's `history` defaults to printing only the last 16 commands, missing older entries.
- **PowerShell:** Running `Get-History | Select-String ...` looking for a command from a closed terminal; use `Get-Content (Get-PSReadLineOption).HistorySavePath | Select-String ...` instead.
- **Any platform:** Typing passwords or API tokens directly in CLI arguments, which saves them in plain text inside your history file; pass secrets via environment variables or stdin prompts instead.

## See also
- [history](/command/history)
- [bash](/command/bash)
- [How do I create a short nickname (alias) for a long command I type every day?](/how/how-create-command-alias-in-shell)
