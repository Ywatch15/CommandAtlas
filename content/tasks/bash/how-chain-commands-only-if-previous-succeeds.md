---
slug: how-chain-commands-only-if-previous-succeeds
question: How do I run a second command only if the first one succeeds, or run a fallback if it fails?
alsoAsked:
- run second command only if first succeeds
- bash && and || operators explained
- run fallback command when first command fails
- chain commands conditionally in powershell
- conditional command chaining && and || in command prompt cmd
- difference between ; and && in terminal
- stop command chain if build fails
category: bash
difficulty: beginner
platforms: [unix, powershell, cmd]
commands: [echo]
relatedTasks: [how-check-exit-code-of-last-command, how-make-bash-script-stop-on-error, how-redirect-output-and-errors-to-file]
status: draft
---

## Short answer
Use `&&` to run the next command only when the previous one exits with `0` (success), and `||` to run a fallback only when it fails.
- **Linux and macOS:** `cmd1 && cmd2 || fallback`
- **PowerShell:** `cmd1 && cmd2` (PowerShell 7+) or `cmd1; if ($?) { cmd2 }` (Windows PowerShell 5.1)
- **Command Prompt:** `cmd1 && cmd2 || fallback`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Chain two commands with `&&` so the second runs only if the first succeeds (exit code `0`):
   ```bash
   mkdir -p ./dist && cp ./index.html ./dist/
   ```
   > Copies `index.html` into `./dist/` only if `mkdir` succeeds; if `mkdir` fails, `cp` is skipped.
2. Run a fallback command with `||` only when the first command fails (non-zero exit code):
   ```bash
   ping -c 1 -W 2 203.0.113.10 >/dev/null 2>&1 || echo "Host unreachable"
   ```
   > Prints `Host unreachable` only if `ping` fails.
3. Combine `&&` and `||` carefully for short status messages:
   ```bash
   ./run-tests.sh && echo "Tests passed" || echo "Tests failed"
   ```
   > Prints `Tests passed` if `./run-tests.sh` exits `0`, or `Tests failed` if it exits non-zero.
#### Variations
- Run commands unconditionally one after another regardless of failure: `cmd1 ; cmd2`
- Group multiple fallback commands cleanly with braces: `cmd1 || { echo "Failed"; exit 1; }`
#### Gotchas
- `cmd1 && cmd2 || cmd3` is not an exact `if/else`: if `cmd1` succeeds and `cmd2` *fails*, `cmd3` will also run—use a real `if ...; then ...; else ...; fi` block in scripts when `cmd2` can fail.

### Windows PowerShell
#### Steps
1. In PowerShell 7+, use `&&` and `||` directly:
   ```powershell
   npm run build && npm test
   ```
   > Runs `npm test` only if `npm run build` succeeds (exit code `0`); use `||` for a failure fallback.
2. In Windows PowerShell 5.1 (where `&&` and `||` are not supported), check `$?` or `$LASTEXITCODE` after `;`:
   ```powershell
   npm run build; if ($LASTEXITCODE -eq 0) { npm test } else { Write-Host "Build failed" }
   ```
   > Runs `npm test` only when `npm run build` returned exit code `0`.
#### Gotchas
- Windows PowerShell 5.1 rejects `&&` and `||` with a syntax error (`The token '&&' is not a valid statement separator in this version`); check `$PSVersionTable.PSVersion` or use `; if ($?) { ... }` for scripts that must run on 5.1.

### Windows Command Prompt (cmd)
#### Steps
1. Chain commands with `&&` so the second runs only on exit code `0`:
   ```bat
   mkdir dist && copy index.html dist\
   ```
   > Copies `index.html` only if `mkdir dist` succeeds.
2. Run a fallback command with `||` on failure:
   ```bat
   ping -n 1 203.0.113.10 > nul || echo Host unreachable
   ```
   > Prints `Host unreachable` only if `ping` returns a non-zero exit code.
#### Variations
- Run two commands unconditionally regardless of success or failure: `cmd1 & cmd2`
#### Gotchas
- Single `&` in Command Prompt runs both commands unconditionally (like `;` in Bash); always use double `&&` when the second command depends on the first succeeding.

## How it works
Every CLI program returns a numeric exit status when it finishes (`0` for success, non-zero for failure). Conditional chain operators inspect that exit status immediately after the left-hand command finishes and short-circuit—skipping the right-hand command when the condition is not met.

## Common mistakes
- **Linux and macOS:** Using `;` (`cd /nonexistent ; rm -rf *`) instead of `&&`—**warning:** if `cd` fails, `;` still executes the second command in your *current* directory! Always use `&&` before any destructive command, and preview files first.
- **Windows Command Prompt:** Writing single `&` instead of `&&`, which runs the second command even when the first fails.
- **PowerShell:** Assuming `$?` always reflects a native program's exit code in older scripts without checking `$LASTEXITCODE`; for external tools like `git`, `npm` or `python`, `$LASTEXITCODE -eq 0` is explicit and reliable.

## See also
- [bash](/command/bash)
- [How do I check whether the last command succeeded or failed by inspecting its exit code?](/how/how-check-exit-code-of-last-command)
- [My script keeps running after a command fails and makes a mess—how do I make it exit immediately on errors?](/how/how-make-bash-script-stop-on-error)
