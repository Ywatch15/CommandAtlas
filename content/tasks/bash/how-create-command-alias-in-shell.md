---
slug: how-create-command-alias-in-shell
question: How do I create a short nickname (alias) for a long command I type every day?
alsoAsked:
- create command alias in bash or zsh
- make permanent alias in bashrc or zshrc
- create command shortcut in powershell
- powershell Set-Alias vs function with arguments
- list all existing shell aliases
- remove or bypass an alias temporarily
- why did my powershell Set-Alias fail with parameters
category: bash
difficulty: beginner
platforms: [unix, powershell]
commands: [alias, source]
relatedTasks: [how-add-folder-to-path-permanently, how-search-and-reuse-command-history]
status: draft
---

## Short answer
Define an alias in your shell profile (`~/.bashrc` or `~/.zshrc`) on Unix, or define a small function in your PowerShell `$PROFILE` when your shortcut includes flags or arguments.
- **Linux and macOS:** `echo "alias ll='ls -lah'" >> ~/.bashrc && source ~/.bashrc`
- **PowerShell:** Add `function ll { Get-ChildItem -Force @args }` to `$PROFILE`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Test an alias in your current terminal session first:
   ```bash
   alias ll='ls -lah'
   ```
   > Creates the `ll` shortcut immediately for the current shell; check active aliases anytime with plain `alias`.
2. Save the alias permanently in `~/.bashrc` (Bash) or `~/.zshrc` (Zsh) and reload it:
   ```bash
   echo "alias ll='ls -lah'" >> ~/.bashrc && source ~/.bashrc
   ```
   > Persists `ll` across all future terminals and activates it right away (use `~/.zshrc` on macOS Zsh).
3. Remove an alias for the current session or bypass it once without removing it:
   ```bash
   \ll 2>/dev/null || command ls -la
   ```
   > Prefixing any aliased command with `\` or `command` runs the original unaliased binary once; `unalias ll` removes the alias from the current session.
#### Variations
- Use a shell function instead of an alias whenever you need positional arguments in the middle of a command: `mkcd() { mkdir -p "$1" && cd "$1"; }`
#### Gotchas
- Do not put spaces around `=` (`alias ll = 'ls -la'` fails); write `alias ll='ls -la'`.

### Windows PowerShell
#### Steps
1. Create a simple single-command alias (no parameters) for the current session:
   ```powershell
   Set-Alias -Name g -Value git
   ```
   > Maps `g` to `git` in the current PowerShell window.
2. When your shortcut includes *flags or arguments* (such as `git status -sb` or `Get-ChildItem -Force`), define a function instead of `Set-Alias`:
   ```powershell
   function gs { git status -sb @args }
   ```
   > Defines `gs` and forwards any extra arguments (`@args`) you type after it.
3. Make the function permanent by adding it to your PowerShell `$PROFILE` file and reloading it:
   ```powershell
   if (!(Test-Path $PROFILE)) { New-Item -ItemType File -Path $PROFILE -Force | Out-Null }
   Add-Content -Path $PROFILE -Value 'function gs { git status -sb @args }'
   . $PROFILE
   ```
   > Creates `$PROFILE` if missing, appends `gs`, and dot-sources `$PROFILE` to activate it immediately.
#### Gotchas
- PowerShell `Set-Alias` can only point to a command name—never a command with flags (`Set-Alias gs "git status"` fails when invoked); always use a `function` for shortcuts with parameters.
- Command Prompt (`cmd`) has no native permanent alias file (`doskey` macros disappear when cmd closes unless hooked into registry AutoRun).

## How it works
Shell aliases perform simple text replacement on the first word of a command line before execution. Saving them in your interactive shell startup file (`~/.bashrc`, `~/.zshrc`, or PowerShell `$PROFILE`) ensures every new terminal window loads them automatically.

## Common mistakes
- **Linux and macOS:** Wrapping an alias with dynamic variables in double quotes (`alias today="echo $(date)"`), which evaluates `$(date)` once at login instead of each time you run `today`; use single quotes (`'...'`).
- **PowerShell:** Trying `Set-Alias ll "Get-ChildItem -Force"` and getting `The term 'Get-ChildItem -Force' is not recognized`; use `function ll { Get-ChildItem -Force @args }` instead.
- **Any platform:** Naming an alias after an existing system tool with destructive flags (like `alias rm='rm -rf'`), which can cause irreversible data loss when you forget the alias is active.

## See also
- [alias](/command/alias)
- [source](/command/source)
- [My terminal says "command not found" for a tool I installed—how do I add its folder to my PATH permanently?](/how/how-add-folder-to-path-permanently)
- [How do I search my previous terminal commands and re-run an old one without retyping it?](/how/how-search-and-reuse-command-history)
