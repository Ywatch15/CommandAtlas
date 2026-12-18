---
slug: err-command-not-found
title: "command not found"
tool: bash
category: bash
platforms: [any]
difficulty: beginner
signatures:
  - "bash: <x>: command not found"
  - "zsh: command not found: <x>"
  - "<x> is not recognized as an internal or external command"
  - "<x> : The term <x> is not recognized as the name of a cmdlet, function, script file, or operable program."
alsoSeenAs:
  - "terminal cannot find installed command or binary"
  - "executable not in PATH environment variable"
  - "program is not recognized in powershell or cmd"
  - "exit code 127 command not found"
commands: [which, type, echo, export]
relatedErrors: [err-permission-denied]
status: draft
---

## What it means
The shell searched every directory listed in your `PATH` environment variable (and shell built-ins/aliases) and could not find an executable matching that command name (exit code `127` on Unix).

## Likely causes
1. The tool is not installed yet on this machine or container.
2. The tool is installed, but its `bin/` directory (such as `~/.local/bin`, `/opt/homebrew/bin`, or `%APPDATA%\npm`) is not in your `PATH`.
3. You just installed the tool or edited `~/.bashrc` / `~/.zshrc` and have not reloaded your shell session.
4. There is a typo in the command name, or you ran a script without `./` when `.` is not in `PATH`.

## How to fix it
1. Check whether the command exists anywhere in `PATH` or as an alias/function:
   ```bash
   type -a python3
   ```
   > Prints every matching executable path, alias, or built-in—or `not found` if absent from `PATH`.
2. Inspect the directories currently in your `PATH`:
   ```bash
   echo "$PATH" | tr ':' '\n'
   ```
   > Lists each `PATH` directory on its own line so you can see if `~/.local/bin` or a language toolchain folder is missing.
3. Add the missing directory to your shell profile and reload it:
   ```bash
   export PATH="$HOME/.local/bin:$PATH"
   ```
   > Prepends `~/.local/bin` to `PATH` for the current session; append the same line to `~/.bashrc` or `~/.zshrc` to persist it.

## Platform notes
- **PowerShell:** Inspect `PATH` entries with `$env:Path -split ';'` and verify a command with `Get-Command <name>`.
- **Command Prompt:** Inspect `PATH` with `echo %PATH%` and locate executables with `where <name>`.

## See also
- [which](/command/which)
- [type](/command/type)
- [export](/command/export)
