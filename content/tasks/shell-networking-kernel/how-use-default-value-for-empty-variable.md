---
slug: how-use-default-value-for-empty-variable
question: How do I give a shell variable a fallback default value when it is unset or empty?
alsoAsked:
- default value for unset or empty bash variable
- fallback variable value in shell script
- bash parameter expansion :- default value
- set default if variable is empty
- shell variable fallback value
category: shell-networking-kernel
difficulty: intermediate
platforms: [unix]
commands: [bash]
relatedTasks: [how-make-bash-script-stop-on-error, how-debug-bash-script-line-by-line, how-clean-up-temp-files-on-script-exit]
status: draft
---

## Short answer
Use `${VAR:-default}` to substitute `default` when `VAR` is unset or empty (`""`), or `${VAR-default}` to substitute only when `VAR` is unset.
- **Linux and macOS:** `printf '%s\n' "${APP_ENV:-development}"`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Print or use a fallback value when a variable is unset or empty (`:-`):
   ```bash
   printf '%s\n' "${APP_PORT:-8080}"
   ```
   > Prints `8080` if `APP_PORT` is unset or an empty string (`""`), or prints the existing value of `APP_PORT` if non-empty.
2. Assign the fallback value back into the variable if it is unset or empty (`:=`):
   ```bash
   : "${APP_HOST:=127.0.0.1}" && printf '%s\n' "$APP_HOST"
   ```
   > Sets `APP_HOST` to `127.0.0.1` if unset or empty and prints `127.0.0.1`.
#### Variations
- Use `${VAR-default}` (without colon) if an empty string `""` should stay empty and only an unset variable gets the fallback.
- Exit with an error message when a required variable is missing: `${REQUIRED_VAR:?must be set}`
#### Gotchas
- Windows `cmd.exe` does not use POSIX `${VAR:-default}` parameter expansion; use conditional logic in `cmd` or `Get-Variable` / `??` in PowerShell.

## How it works
POSIX parameter expansion evaluates `${parameter:-word}` by checking whether `parameter` is unset or null (empty when `:` is included). If so, the shell expands `word` instead without mutating `parameter`; `${parameter:=word}` additionally assigns `word` to `parameter`.

## Common mistakes
- **Linux and macOS:** Writing `${VAR:-default}` without quotes around `"${VAR:-default}"` when the value or default contains spaces or glob characters, causing word splitting or pathname expansion.
- **Linux and macOS:** Confusing `:-` (fallback when unset or empty) with `-` (fallback only when unset) when an empty string should trigger the default.

## See also
- [bash](/command/bash)
- [My script keeps running after a command fails and makes a mess—how do I make it exit immediately on errors?](/how/how-make-bash-script-stop-on-error)
- [A shell script is doing something unexpected—how do I print each expanded command as it runs to debug it?](/how/how-debug-bash-script-line-by-line)
