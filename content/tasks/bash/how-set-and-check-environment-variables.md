---
slug: how-set-and-check-environment-variables
question: How do I view my environment variables or set one temporarily for a single command?
alsoAsked:
- list all environment variables in terminal
- set environment variable for one command only
- export vs local shell variable explained
- print and set environment variables in powershell
- set environment variable in command prompt cmd
- why did my script not see the variable I set
- unset temporary environment variable
category: bash
difficulty: beginner
platforms: [unix, powershell, cmd]
commands: [env, export]
relatedTasks: [how-add-folder-to-path-permanently, how-use-default-value-for-empty-variable, how-pass-arguments-into-shell-script]
status: draft
---

## Short answer
List active variables with `env` / `Get-ChildItem Env:` / `set`, and set temporary variables for one command or the current terminal session.
- **Linux and macOS:** `env` and `NODE_ENV=production node app.js`
- **PowerShell:** `Get-ChildItem Env:` and `$env:NODE_ENV = 'production'`
- **Command Prompt:** `set` and `set NODE_ENV=production`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. List all exported environment variables sorted alphabetically:
   ```bash
   env | sort
   ```
   > Prints every `KEY=VALUE` pair inherited by child processes (or inspect one variable with `printenv PATH`).
2. Set a variable strictly for *one* command without modifying your shell afterward:
   ```bash
   NODE_ENV=production PORT=8080 node server.js
   ```
   > Passes `NODE_ENV` and `PORT` only to `node server.js`, leaving your current shell unchanged once it exits.
3. Export a variable for all subsequent commands in the current terminal session:
   ```bash
   export API_URL="https://api.example.com"
   ```
   > Marks `API_URL` so child processes inherit it; remove it later with `unset API_URL`.
#### Variations
- Run a command with an empty, clean environment except one variable: `env -i PATH="/usr/bin:/bin" ./test.sh`
#### Gotchas
- Never put spaces around `=` (`export PORT = 8080` fails); write `export PORT=8080`.

### Windows PowerShell
#### Steps
1. List all environment variables in the current PowerShell session:
   ```powershell
   Get-ChildItem Env: | Sort-Object Name
   ```
   > Prints every variable name and value from the `Env:` drive (or inspect one with `$env:PATH`).
2. Set a temporary environment variable for the current PowerShell session:
   ```powershell
   $env:NODE_ENV = "production"
   ```
   > Applies to all commands run in this window until you close it or run `Remove-Item Env:NODE_ENV`.
3. Scope a variable to a single command by clearing it afterward (or running in a child subshell):
   ```powershell
   $env:NODE_ENV = "production"; node server.js; Remove-Item Env:NODE_ENV
   ```
   > Sets `NODE_ENV`, runs `node server.js`, and removes `NODE_ENV` afterward.
#### Gotchas
- Unix inline syntax (`NODE_ENV=production node server.js`) does not work in PowerShell; assign `$env:NODE_ENV = "production"` first.

### Windows Command Prompt (cmd)
#### Steps
1. List all environment variables in the current Command Prompt window:
   ```bat
   set
   ```
   > Prints every `NAME=VALUE` pair (filter by prefix with `set NODE`).
2. Set a variable for the current Command Prompt session:
   ```bat
   set NODE_ENV=production
   ```
   > Makes `%NODE_ENV%` available to commands in this window until closed (clear it with `set NODE_ENV=`).
#### Gotchas
- Do not add quotes or spaces around `=` in `set NODE_ENV = "production"`, because cmd includes both the spaces and literal double quotes in the variable name/value! Write `set "NODE_ENV=production"` if the value contains special characters.

## How it works
Every process inherits a copy of its parent shell's exported environment block (`KEY=VALUE` strings) when spawned. Modifying a variable in a terminal updates only that shell's process memory and future children—never other already-open terminals or permanent OS settings.

## Common mistakes
- **Linux and macOS:** Writing `API_URL="https://..."` without `export` and wondering why `node` or `python3` sees an empty string; unexported shell variables stay private to the shell itself.
- **Any platform:** Running `env` or `set` in shared screen recordings or CI logs when secrets (`AWS_SECRET_ACCESS_KEY`, `DATABASE_URL`) are loaded; filter to a safe prefix instead of dumping every variable.

## See also
- [env](/command/env)
- [export](/command/export)
- [My terminal says "command not found" for a tool I installed—how do I add its folder to my PATH permanently?](/how/how-add-folder-to-path-permanently)
- [How do I give a shell variable a fallback default value when it is unset or empty?](/how/how-use-default-value-for-empty-variable)
