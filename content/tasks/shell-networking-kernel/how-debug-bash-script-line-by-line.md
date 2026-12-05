---
slug: how-debug-bash-script-line-by-line
question: A shell script is doing something unexpected—how do I print each expanded command as it runs to debug it?
alsoAsked:
- trace bash script execution set -x
- print commands as script runs
- debug shell script xtrace
- run bash script with -x flag
- see expanded variables in bash script
category: shell-networking-kernel
difficulty: intermediate
platforms: [unix]
commands: [bash, set]
relatedTasks: [how-make-bash-script-stop-on-error, how-use-default-value-for-empty-variable, how-clean-up-temp-files-on-script-exit]
status: draft
---

## Short answer
Run your script with `bash -x script.sh` or toggle tracing inside the script using `set -x` to enable and `set +x` to disable.
- **Linux and macOS:** `bash -x ./script.sh`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Run the script with xtrace enabled from the command line:
   ```bash
   bash -x ./script.sh
   ```
   > Prints each command after parameter expansion and quote removal (prefixed by `PS4`, usually `+ `) to standard error right before executing it.
2. Or scope tracing to a specific block inside the script with `set -x` and `set +x`:
   ```bash
   set -x
   cp -r src/ build/
   set +x
   ```
   > Traces only commands between `set -x` and `set +x`, then stops printing trace lines.
#### Variations
- Add line numbers and timestamps to trace lines by setting `PS4` in Bash: `export PS4='+ [${LINENO}] '`
- Combine tracing and fail-fast mode during debugging: `bash -eux ./script.sh`
#### Gotchas
- Windows `cmd.exe` has `echo on` / `echo off`, which shows batch lines rather than POSIX shell expansions; PowerShell has `Set-PSDebug -Trace 1`.

## How it works
Enabling `xtrace` (`-x`) instructs Bash to expand each command's words and arguments, format the `PS4` prompt prefix, write the expanded command to `stderr`, and then execute the command.

## Common mistakes
- **Linux and macOS:** Leaving `set -x` enabled on production scripts that handle tokens, passwords, or sensitive arguments, since expanded values appear in `stderr`/logs.
- **Linux and macOS:** Expecting `set -x` to show the exact unexpanded source text rather than expanded variable values and arguments.

## See also
- [bash](/command/bash)
- [set](/command/set)
- [My script keeps running after a command fails and makes a mess—how do I make it exit immediately on errors?](/how/how-make-bash-script-stop-on-error)
- [How do I give a shell variable a fallback default value when it is unset or empty?](/how/how-use-default-value-for-empty-variable)
