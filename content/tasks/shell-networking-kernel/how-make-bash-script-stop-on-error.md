---
slug: how-make-bash-script-stop-on-error
question: My script keeps running after a command fails and makes a mess—how do I make it exit immediately on errors?
alsoAsked:
- exit bash script on error set -e
- stop shell script if command fails
- set -euo pipefail explained
- script continues after failed command
- fail fast in bash script
category: shell-networking-kernel
difficulty: intermediate
platforms: [unix]
commands: [bash, set]
relatedTasks: [how-use-default-value-for-empty-variable, how-debug-bash-script-line-by-line, how-clean-up-temp-files-on-script-exit]
status: draft
---

## Short answer
Enable `set -euo pipefail` near the top of your Bash script so it exits on failed commands (`-e`), unset variables (`-u`), and failed pipeline stages (`-o pipefail`).
- **Linux and macOS:** `set -euo pipefail`

## Platforms

### Linux and macOS (bash, zsh)
#### Steps
1. Add `set -euo pipefail` at the top of your script after the shebang:
   ```bash
   #!/usr/bin/env bash
   set -euo pipefail
   ```
   > Configures the script to exit immediately with a non-zero status if a simple command fails, an unset variable is referenced, or any command in a pipeline fails.
2. Run the script and verify it stops at the first failing command:
   ```bash
   bash ./my-script.sh
   ```
   > Terminates execution at the failing line and returns a non-zero exit status instead of continuing subsequent commands.
#### Variations
- Use `set -e` alone when you only want non-zero command exits to stop the script without failing on unset variables or pipeline errors.
- Guard an expected non-zero command with `|| true` or an `if` condition when a failure is normal.
#### Gotchas
- Windows has no `set -e` / `pipefail` equivalent in `cmd.exe`; PowerShell uses `$ErrorActionPreference = "Stop"` for terminating errors on cmdlets.

## How it works
`set -e` (`errexit`) causes Bash to exit when a pipeline, list, or compound command returns a non-zero status (with specific exceptions in `if`, `while`, `&&`, `||`, and `!` contexts). `-u` (`nounset`) treats unset parameters as errors, and `-o pipefail` sets a pipeline's exit status to the rightmost non-zero command status rather than only the last command.

## Common mistakes
- **Linux and macOS:** Assuming `set -e` catches every possible failure—commands inside `if` conditions, `while` headers, or before `||` / `&&` do not trigger `errexit`.
- **Linux and macOS:** Enabling `-u` without providing defaults (`${VAR:-}`) for optional environment variables or arguments.

## See also
- [bash](/command/bash)
- [set](/command/set)
- [How do I give a shell variable a fallback default value when it is unset or empty?](/how/how-use-default-value-for-empty-variable)
- [How do I ensure a shell script automatically deletes its temporary files even if it crashes or I press Ctrl+C?](/how/how-clean-up-temp-files-on-script-exit)
