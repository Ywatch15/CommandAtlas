---
slug: how-add-folder-to-path-permanently
question: My terminal says "command not found" for a tool I installed—how do I add its folder to my PATH permanently?
alsoAsked:
- add directory to PATH permanently linux macos
- fix command not found after installing CLI tool
- add folder to PATH in powershell permanently
- add directory to PATH in command prompt setx warning
- export PATH in bashrc or zshrc
- reload bashrc with source after editing PATH
- check folders currently in PATH
category: bash
difficulty: beginner
platforms: [unix, powershell, cmd]
commands: [export, source]
relatedTasks: [how-set-and-check-environment-variables, how-create-command-alias-in-shell]
status: draft
---

## Short answer
Append the tool's `bin` directory to your shell profile on Unix, or update your User `Path` environment variable in Windows without overwriting existing entries.
- **Linux and macOS:** `echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.bashrc && source ~/.bashrc` (use `~/.zshrc` on macOS Zsh)
- **PowerShell:** `[Environment]::SetEnvironmentVariable('Path', "$([Environment]::GetEnvironmentVariable('Path','User'));C:\tools\bin", 'User')`
- **Command Prompt:** Open System Properties (`sysdm.cpl`) -> Environment Variables (avoid `setx PATH "%PATH%;..."` because `setx` truncates at 1024 characters)

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Print your current `PATH` one folder per line so you can verify what is already included:
   ```bash
   echo "$PATH" | tr ':' '\n'
   ```
   > Lists every directory your shell searches in priority order when you type a command.
2. Append the `export PATH` line to your shell startup file (`~/.bashrc` for Bash on Linux, `~/.zshrc` for Zsh on macOS/Linux) using single quotes so `$HOME` and `$PATH` are saved literally:
   ```bash
   echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.bashrc
   ```
   > Adds `$HOME/.local/bin` to the front of `PATH` for all future Bash terminals (swap `~/.bashrc` for `~/.zshrc` if `echo "$SHELL"` ends in `zsh`).
3. Reload your startup file in the current terminal and confirm the tool is now found:
   ```bash
   source ~/.bashrc && command -v mytool
   ```
   > Loads the updated `PATH` immediately and prints the full path to `mytool`.
#### Variations
- Put the new folder at the *end* of `PATH` so system binaries take precedence over custom scripts: `export PATH="$PATH:$HOME/.local/bin"`
#### Gotchas
- **Warning:** Never omit `:$PATH` (`export PATH="$HOME/.local/bin"`); overwriting `PATH` breaks basic commands like `ls`, `cat` and `vim` in that session. If you accidentally overwrite it, restore with `export PATH="/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"`.

### Windows PowerShell
#### Steps
1. Inspect your current User `Path` (stored separately from the Machine `Path`):
   ```powershell
   [Environment]::GetEnvironmentVariable('Path', 'User') -split ';'
   ```
   > Prints each folder currently saved in your persistent User `Path` one per line.
2. Append a new folder (for example, `C:\tools\bin`) cleanly to your persistent User `Path` and refresh your current session:
   ```powershell
   $newDir = 'C:\tools\bin'
   $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
   if (($userPath -split ';') -notcontains $newDir) {
     [Environment]::SetEnvironmentVariable('Path', "$userPath;$newDir", 'User')
     $env:Path += ";$newDir"
   }
   ```
   > Saves `C:\tools\bin` permanently to your User registry environment without the 1024-character truncation limit of `setx`, and updates the current terminal immediately.
3. Verify PowerShell now finds the executable:
   ```powershell
   Get-Command mytool
   ```
   > Displays the resolved executable path under `Source`.
#### Gotchas
- Always read `'User'` (not `$env:Path`) when saving back to `'User'`; saving `$env:Path` duplicates the entire Machine `Path` inside your User `Path`.

### Windows Command Prompt (cmd)
#### Steps
1. Inspect your current `PATH` entries:
   ```bat
   echo %PATH%
   ```
   > Displays the combined Machine and User `PATH` separated by semicolons.
2. Open the Windows Environment Variables editor directly from cmd to add a folder safely without risking truncation:
   ```bat
   rundll32 sysdm.cpl,EditEnvironmentVariables
   ```
   > Opens the User and System Environment Variables window; select `Path` under User variables -> `Edit` -> `New`, add your folder, click `OK`, and open a new Command Prompt window to use it.
#### Gotchas
- **Warning:** Avoid running `setx PATH "%PATH%;C:\tools\bin"`—`setx` silently truncates values longer than **1024 characters** and expands `%SystemRoot%`-style references, which can permanently wipe directories from your `PATH`! Use PowerShell's `[Environment]::SetEnvironmentVariable` or the `EditEnvironmentVariables` dialog instead.

## How it works
When you type a command name without a directory path, your shell searches each folder listed in `PATH` from left to right and runs the first matching executable it finds. Persisting the change writes it into your shell startup script (`~/.bashrc`, `~/.zshrc`) on Unix or into the Windows registry (`HKCU\Environment\Path`) on Windows.

## Common mistakes
- **Linux and macOS:** Using double quotes in `echo "export PATH=$HOME/.local/bin:$PATH" >> ~/.bashrc`, which freezes your *current* `PATH` snapshot into `.bashrc` instead of dynamically prepending to `$PATH`.
- **Windows:** Expecting an already-open Command Prompt or IDE terminal to see a newly saved `Path` immediately; new environment variables apply to newly opened terminal windows (restart your terminal or IDE).

## See also
- [export](/command/export)
- [source](/command/source)
- [How do I view my environment variables or set one temporarily for a single command?](/how/how-set-and-check-environment-variables)
- [How do I create a short nickname (alias) for a long command I type every day?](/how/how-create-command-alias-in-shell)
